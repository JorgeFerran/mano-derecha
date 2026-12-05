import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { buildApp } from '../server/app.js';
import { createPriceService } from '../server/prices/service.js';

const config = { isProd: false, adminEmails: ['admin@example.com'], sessionHours: 12, rememberDays: 30, mailMode: 'console', publicUrl: '' };
let server, base, db;

// Proveedor falso: sin red en las pruebas.
const fakeFx = { id: 'fake-fx', priority: 3, source: 'Prueba', url: '', fetch: async () => [{ key: 'fx', value: 1.2345, asOf: '2026-12-05' }, { key: 'p_fr_dsl', value: 99, asOf: '2026-12-05' }] };
const broken = { id: 'broken', priority: 3, source: 'Rota', url: '', fetch: async () => { throw new Error('caída'); } };

before(async () => {
  db = openDb(':memory:');
  const prices = createPriceService(db, [fakeFx, broken], { log: {} });
  const app = buildApp({ db, config, prices });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => { server.close(); db.close(); });

/** Cliente mínimo con cookies. */
function client() {
  let cookie = '';
  return async (method, path, body, extra = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...extra },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.getSetCookie();
    for (const c of set) {
      const [kv] = c.split(';');
      cookie = /Max-Age=0/.test(c) ? '' : kv;
    }
    let data = null; try { data = await res.json(); } catch { /* vacío */ }
    return { status: res.status, data, setCookie: set };
  };
}

const PW = 'motor-rojo-2026';

test('registro, sesión, cierre y entrada', async () => {
  const c = client();
  let r = await c('POST', '/auth/register', { name: 'Ana', email: 'Ana@Example.com', password: PW });
  assert.equal(r.status, 201);
  assert.equal(r.data.user.email, 'ana@example.com');
  assert.match(r.setCookie[0], /HttpOnly/);
  assert.match(r.setCookie[0], /SameSite=Lax/);
  r = await c('GET', '/auth/me');
  assert.equal(r.data.user.name, 'Ana');
  r = await c('POST', '/auth/register', { name: 'Ana', email: 'ana@example.com', password: PW });
  assert.equal(r.status, 409, 'correo duplicado');
  r = await c('POST', '/auth/logout', {});
  r = await c('GET', '/auth/me');
  assert.equal(r.data.user, null);
  r = await c('POST', '/auth/login', { email: 'ana@example.com', password: 'mal-contraseña-1' });
  assert.equal(r.status, 401);
  r = await c('POST', '/auth/login', { email: 'ana@example.com', password: PW, remember: true });
  assert.equal(r.status, 200);
  assert.match(r.setCookie[0], /Max-Age=2592000/);
});

test('valida contraseñas y correos', async () => {
  const c = client();
  for (const [body, re] of [
    [{ name: 'Bo', email: 'no-es-correo', password: PW }, /correo/],
    [{ name: 'Bob', email: 'bob@example.com', password: 'corta1' }, /10 caracteres/],
    [{ name: 'Bob', email: 'bob@example.com', password: 'soloLetrasLargas' }, /números o símbolos/],
    [{ name: 'Roberto', email: 'roberto@example.com', password: 'roberto2026!!' }, /nombre/],
  ]) {
    const r = await c('POST', '/auth/register', body);
    assert.equal(r.status, 400);
    assert.match(r.data.error, re);
  }
});

test('bloquea tras 5 intentos fallidos', async () => {
  const c = client();
  await c('POST', '/auth/register', { name: 'Carla', email: 'carla@example.com', password: PW });
  const c2 = client();
  for (let i = 0; i < 5; i++) assert.equal((await c2('POST', '/auth/login', { email: 'carla@example.com', password: 'x' })).status, 401);
  const r = await c2('POST', '/auth/login', { email: 'carla@example.com', password: PW });
  assert.equal(r.status, 429);
});

test('recuperar contraseña con enlace de un solo uso', async () => {
  const c = client();
  await c('POST', '/auth/register', { name: 'Dani', email: 'dani@example.com', password: PW });
  const other = client();
  await other('POST', '/auth/login', { email: 'dani@example.com', password: PW });
  const anon = client();
  let r = await anon('POST', '/auth/forgot', { email: 'nadie@example.com' });
  assert.equal(r.status, 200);
  assert.equal(r.data.devLink, undefined, 'no revela si el correo existe');
  r = await anon('POST', '/auth/forgot', { email: 'dani@example.com' });
  const token = r.data.devLink.split('#reset=')[1];
  r = await anon('POST', '/auth/reset', { token, password: 'nueva-clave-99' });
  assert.equal(r.status, 200);
  r = await anon('POST', '/auth/reset', { token, password: 'otra-clave-100' });
  assert.equal(r.status, 400, 'el enlace ya se usó');
  assert.equal((await other('GET', '/auth/me')).data.user, null, 'cierra las demás sesiones');
  assert.equal((await anon('POST', '/auth/login', { email: 'dani@example.com', password: 'nueva-clave-99' })).status, 200);
});

test('cambiar contraseña y borrar cuenta', async () => {
  const c = client();
  await c('POST', '/auth/register', { name: 'Eva', email: 'eva@example.com', password: PW });
  let r = await c('POST', '/auth/password', { current: 'no-es', next: 'cambio-de-clave-1' });
  assert.equal(r.status, 400);
  r = await c('POST', '/auth/password', { current: PW, next: 'cambio-de-clave-1' });
  assert.equal(r.status, 200);
  await c('PUT', '/me/favorites/mx5', {});
  r = await c('DELETE', '/auth/account', { password: 'cambio-de-clave-1' });
  assert.equal(r.status, 200);
  assert.equal((await c('GET', '/auth/me')).data.user, null);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites').get().n, 0, 'borra en cascada');
});

test('favoritos, cálculos y checklist por usuario', async () => {
  const a = client(), b = client();
  await a('POST', '/auth/register', { name: 'Fede', email: 'fede@example.com', password: PW });
  await b('POST', '/auth/register', { name: 'Gema', email: 'gema@example.com', password: PW });
  assert.equal((await a('PUT', '/me/favorites/no-existe', {})).status, 404);
  await a('PUT', '/me/favorites/gt86', {});
  await a('PUT', '/me/favorites/gt86', {});
  assert.deepEqual((await a('GET', '/me/favorites')).data.favorites, ['gt86']);
  assert.deepEqual((await b('GET', '/me/favorites')).data.favorites, []);
  const calc = { title: 'GT86 Londres → Madrid', inputs: { modelId: 'gt86', country: 'uk' }, summary: { total: 15000, plan: 'Una noche' } };
  let r = await a('POST', '/me/calculations', calc);
  assert.equal(r.status, 201);
  const id = r.data.calculation.id;
  assert.equal((await a('GET', '/me/calculations')).data.calculations[0].summary.total, 15000);
  assert.equal((await b('DELETE', `/me/calculations/${id}`)).status, 404, 'no puede borrar lo de otro');
  assert.equal((await a('DELETE', `/me/calculations/${id}`)).status, 200);
  r = await a('PUT', '/me/checklist', { checks: { 'uk-before-0': true, 'basura': true, 'de-after-3': 'sí' } });
  assert.deepEqual(r.data.checks, { 'uk-before-0': true });
  assert.equal((await client()('GET', '/me/favorites')).status, 401);
});

test('CSRF: rechaza otro origen y formularios', async () => {
  const c = client();
  let r = await c('POST', '/auth/login', { email: 'a@b.co', password: 'x' }, { Origin: 'https://malo.example' });
  assert.equal(r.status, 403);
  const res = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'email=a@b.co&password=x' });
  assert.equal(res.status, 415);
});

test('precios: en vivo con límites y respaldo de referencia', async () => {
  const c = client();
  assert.equal((await c('POST', '/prices/refresh', {})).status, 401);
  await c('POST', '/auth/register', { name: 'Admin', email: 'admin@example.com', password: PW });
  const r = await c('POST', '/prices/refresh', {});
  assert.equal(r.status, 200);
  const items = Object.fromEntries(r.data.items.map((i) => [i.key, i]));
  assert.equal(items.fx.value, 1.2345);
  assert.equal(items.fx.live, true);
  assert.equal(items.p_fr_dsl.live, false, 'descarta 99 €/l por estar fuera de límites');
  assert.equal(items.tunnelBase.live, false);
  assert.ok(r.data.providers.some((p) => p.provider === 'broken' && !p.ok));
});

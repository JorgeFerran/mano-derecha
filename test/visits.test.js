import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { buildApp } from '../server/app.js';
import { sourceOf, deviceOf, visitStats } from '../server/visits.js';

const prices = { current: () => ({ items: [] }), refresh: async () => [] };
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140 Safari/537.36';
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1';
let db, srv;
const listen = (app) => new Promise((r) => { const s = app.listen(0, () => r(s)); });
const url = (p) => `http://127.0.0.1:${srv.address().port}${p}`;
const visit = (body, ua = UA, extra = {}) => fetch(url('/api/visit'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': ua, ...extra }, body: JSON.stringify(body) });

before(async () => {
  db = openDb(':memory:');
  srv = await listen(buildApp({ db, prices, config: { isProd: false, adminEmails: [], mailMode: 'console', legal: {} } }));
});
after(() => { srv.close(); db.close(); });

test('cuenta personas y páginas sin guardar la IP, e ignora robots y no rastrear', async () => {
  assert.equal((await visit({ page: 'viaje', first: true, ref: 'https://www.google.es/' })).status, 204);
  await visit({ page: 'coches' });
  await visit({ page: 'coches' });
  await visit({ page: 'viaje', first: true, ref: '' }, PHONE);
  await visit({ page: 'viaje', first: true }, 'Googlebot/2.1 (+http://www.google.com/bot.html)');
  await visit({ page: 'viaje', first: true }, UA, { DNT: '1' });
  await visit({ page: 'nada' });
  await new Promise((r) => setTimeout(r, 50));
  const s = visitStats(db);
  assert.equal(s.today.visitors, 2);
  assert.equal(s.today.views, 4);
  assert.deepEqual(s.pages.map((p) => [p.page, p.views]), [['viaje', 2], ['coches', 2]]);
  assert.deepEqual(s.sources.map((x) => x.source).sort(), ['Directo', 'Google']);
  assert.deepEqual(s.devices.map((x) => x.device).sort(), ['movil', 'ordenador']);
  assert.equal(s.daily.length, 30);
  assert.equal(s.daily[29].visitors, 2);
  const cols = db.prepare('SELECT * FROM visits').all().flatMap((r) => Object.values(r)).join(' ');
  assert.doesNotMatch(cols, /127\.0\.0\.1|::1|Chrome/);
});

test('origen de la visita y dispositivo', () => {
  assert.equal(sourceOf('https://manoderecha.es/#coches', 'manoderecha.es'), null);
  assert.equal(sourceOf('https://www.google.com/', 'x.es'), 'Google');
  assert.equal(sourceOf('https://forocoches.com/foro/1', 'x.es'), 'Forocoches');
  assert.equal(sourceOf('nada', 'x.es'), 'Directo');
  assert.equal(deviceOf(PHONE), 'movil');
  assert.equal(deviceOf(UA), 'ordenador');
});

test('las visitas aparecen en el panel solo para administradores', async () => {
  assert.equal((await fetch(url('/api/admin/stats'))).status, 401);
});

test('una cuenta ya creada pasa a administrador si su correo está en ADMIN_EMAILS', () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (email, name, password_hash) VALUES ('jefe@example.com', 'Jefe', 'x')").run();
  buildApp({ db: d, prices, config: { isProd: false, adminEmails: ['jefe@example.com'], mailMode: 'console', legal: {} } });
  assert.equal(d.prepare("SELECT role FROM users WHERE email = 'jefe@example.com'").get().role, 'admin');
  d.close();
});

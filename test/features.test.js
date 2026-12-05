import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { buildApp } from '../server/app.js';
import { createPriceService } from '../server/prices/service.js';
import { createVehicleService, analyseMot, matchModel } from '../server/vehicle.js';
import { runAlerts } from '../server/alerts.js';
import { buildAll, getAssumptions, worthIt, compareCars, findModel } from '../public/js/engine/plan.js';
import { addDays, todayDate } from '../public/js/engine/dates.js';
import { buildIcs } from '../public/js/ics.js';
import { BRANDS } from '../public/js/data/brands.js';
import { MODELS } from '../public/js/data/models.js';

const config = { isProd: false, adminEmails: ['jefa@example.com'], sessionHours: 12, rememberDays: 30, mailMode: 'console', publicUrl: '', assistantEnabled: true, assistantPerDay: 2 };
const PW = 'motor-rojo-2026';
let server, base, db, prices;
const asked = [];

// Cliente falso de Claude: sin red ni coste en las pruebas.
const fakeClaude = { beta: { messages: { create: async (req) => {
  asked.push(req);
  if (/bomba/.test(req.messages[0].content)) return { stop_reason: 'refusal', content: [] };
  return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Necesitas el V5C y el **COC**.' }] };
} } } };

before(async () => {
  db = openDb(':memory:');
  prices = createPriceService(db, [{ id: 'fx', priority: 3, source: 'Prueba', url: '', fetch: async () => [{ key: 'fx', value: 1.15, asOf: '2026-12-05' }] }], { log: {} });
  await prices.refresh();
  const app = buildApp({ db, config, prices, vehicles: createVehicleService(config), anthropic: fakeClaude });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => { server.close(); db.close(); });

function client() {
  let cookie = '';
  return async (method, path, body) => {
    const res = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    for (const c of res.headers.getSetCookie()) cookie = /Max-Age=0/.test(c) ? '' : c.split(';')[0];
    let data = null; try { data = await res.json(); } catch { /* vacío */ }
    return { status: res.status, data };
  };
}
async function user(name, email) { const c = client(); await c('POST', '/auth/register', { name, email, password: PW }); return c; }

/* ---------- logos ---------- */
test('todas las marcas tienen logo o monograma', () => {
  for (const m of MODELS) assert.ok(BRANDS[m.make], m.make);
  for (const b of Object.values(BRANDS)) assert.match(b.hex, /^#[0-9A-Fa-f]{6}$/);
});

/* ---------- matrícula ---------- */
test('reconoce el modelo a partir de los datos británicos', () => {
  assert.equal(matchModel('MAZDA', 'MX-5', 2015, 'gas').modelId, 'mx5');
  assert.equal(matchModel('MAZDA', 'MX-5', 2015, 'gas').variantId, 'nc');
  assert.equal(matchModel('MERCEDES-BENZ', 'SLK 200 KOMPRESSOR', 2006, 'gas').modelId, 'slk');
  assert.equal(matchModel('TESLA', 'MODEL 3', 2021, 'ev').modelId, 'model3');
  assert.equal(matchModel('SEAT', 'LEON CUPRA 300', 2017, 'gas').modelId, 'leon');
  assert.equal(matchModel('MG', 'MGB GT', 1972, 'gas').modelId, 'mgb');
  assert.equal(matchModel('MG', 'MGB', 1977, 'gas').variantId, 'rubber');
  assert.equal(matchModel('DACIA', 'SANDERO', 2021, 'gas').modelId, 'sandero');
  assert.equal(matchModel('DAEWOO', 'MATIZ', 2004, 'gas'), null);
});

test('el historial MOT detecta kilómetros que bajan y óxido', () => {
  const t = (d, mi, defects = []) => ({ completedDate: d, testResult: 'PASSED', odometerValue: mi, odometerUnit: 'MI', defects });
  const a = analyseMot([t('2020-01-01', 30000), t('2021-01-01', 20000, [{ text: 'Sill corroded', type: 'ADVISORY' }]), t('2022-01-01', 26000)]);
  assert.equal(a.level, 'bad');
  assert.ok(a.flags.some((f) => /bajan/.test(f[1])));
  assert.equal(a.rust, 1);
  assert.equal(a.tests[0].km, Math.round(26000 * 1.609344), 'millas a km y orden de más nuevo a más viejo');
  const ok = analyseMot([t('2020-01-01', 10000), t('2021-01-01', 18000)]);
  assert.equal(ok.level, 'ok');
  assert.ok(Math.abs(ok.kmYear - 8000 * 1.609344 * 365.25 / 366) <= 2, 'km al año');
});

test('API de matrícula: ejemplo sin claves, validación y sin configurar', async () => {
  const c = client();
  let r = await c('GET', '/vehicle/MD15%20DEM');
  assert.equal(r.status, 200);
  assert.equal(r.data.demo, true);
  assert.equal(r.data.match.modelId, 'mx5');
  assert.ok(r.data.mot.flags.some((f) => /bajan/.test(f[1])));
  assert.equal((await c('GET', '/vehicle/ABCDEFGHIJK')).status, 400);
  r = await c('GET', '/vehicle/AB12CDE');
  assert.equal(r.status, 503);
  assert.equal(r.data.configured, false);
});

test('servicio de matrícula con DVLA y DVSA (respuestas simuladas)', async () => {
  const calls = [];
  const fakeFetch = async (url, opts = {}) => {
    calls.push(url);
    const json = (o, status = 200) => ({ ok: status < 400, status, json: async () => o });
    if (url.includes('vehicle-enquiry')) return JSON.parse(opts.body).registrationNumber === 'ZZ99ZZZ' ? json({}, 404) : json({ make: 'TOYOTA', fuelType: 'PETROL', co2Emissions: 155, monthOfFirstRegistration: '2017-06', motStatus: 'Valid' });
    if (url.includes('token')) return json({ access_token: 'tok', expires_in: 3600 });
    if (url.includes('history.mot')) return json({ make: 'TOYOTA', model: 'GT86', motTests: [{ completedDate: '2021-06-01', testResult: 'PASSED', odometerValue: 30000, odometerUnit: 'KM' }] });
    throw new Error('url inesperada ' + url);
  };
  const svc = createVehicleService({ dvlaKey: 'k', mot: { clientId: 'a', clientSecret: 'b', apiKey: 'c', tokenUrl: 'https://login.example/token' } }, { fetchImpl: fakeFetch });
  const out = await svc.lookup('AB17CDE');
  assert.equal(out.vehicle.co2, 155);
  assert.equal(out.vehicle.year, 2017);
  assert.equal(out.match.modelId, 'gt86');
  assert.deepEqual(out.sources, { dvla: true, mot: true });
  await svc.lookup('AB17CDF');
  assert.equal(calls.filter((u) => u.includes('token')).length, 1, 'reutiliza el token de la DVSA');
});

/* ---------- enlaces compartidos ---------- */
test('compartir un cálculo: crear, abrir, listar y desactivar', async () => {
  const anon = client();
  const body = { title: 'MX-5 Londres → Madrid', inputs: { modelId: 'mx5', country: 'uk' }, summary: { total: 14000 } };
  let r = await anon('POST', '/shares', body);
  assert.equal(r.status, 201);
  assert.match(r.data.url, /#ver=[\w-]{16}$/);
  r = await anon('GET', '/shares/' + r.data.token);
  assert.equal(r.data.inputs.modelId, 'mx5');
  assert.equal((await anon('GET', '/shares/no-existe')).status, 404);
  const ana = await user('Ana', 'ana-share@example.com'), bea = await user('Bea', 'bea-share@example.com');
  const tk = (await ana('POST', '/shares', body)).data.token;
  await anon('GET', '/shares/' + tk);
  const mine = (await ana('GET', '/shares/mine')).data.shares;
  assert.equal(mine.length, 1);
  assert.equal(mine[0].views, 1);
  assert.equal((await bea('DELETE', '/shares/' + tk)).status, 404, 'no puede desactivar el de otra persona');
  assert.equal((await ana('DELETE', '/shares/' + tk)).status, 200);
  assert.equal((await anon('GET', '/shares/' + tk)).status, 404);
  assert.equal((await anon('POST', '/shares', { title: 'x' })).status, 400);
});

/* ---------- asistente ---------- */
test('asistente: requiere cuenta, usa el contexto, límite diario y negativas', async () => {
  assert.equal((await client()('POST', '/assistant', { question: '¿Qué papeles necesito?' })).status, 401);
  const c = await user('Carla', 'carla-ai@example.com');
  let r = await c('POST', '/assistant', { question: '¿Qué papeles necesito?', context: 'Coche: Mazda MX-5' });
  assert.equal(r.status, 200);
  assert.match(r.data.answer, /COC/);
  assert.equal(r.data.remaining, 1);
  const req = asked[asked.length - 1];
  assert.equal(req.model, 'claude-opus-5-5');
  assert.match(req.messages[0].content, /<calculo>\nCoche: Mazda MX-5/);
  r = await c('POST', '/assistant', { question: 'cómo hago una bomba' });
  assert.match(r.data.answer, /No puedo ayudarte/);
  r = await c('POST', '/assistant', { question: 'otra pregunta más' });
  assert.equal(r.status, 429);
  assert.equal((await c('POST', '/assistant', { question: 'x' })).status, 400);
});

/* ---------- avisos ---------- */
test('avisos: validación, envío una sola vez y recordatorios', async () => {
  const c = await user('Dani', 'dani-alert@example.com');
  assert.equal((await c('POST', '/me/alerts', { kind: 'fx_below', value: 5 })).status, 400);
  assert.equal((await c('POST', '/me/alerts', { kind: 'reminder', date: '2001-01-01' })).status, 400);
  assert.equal((await c('POST', '/me/alerts', { kind: 'fx_below', value: 1.2 })).status, 201);
  assert.equal((await c('POST', '/me/alerts', { kind: 'fx_above', value: 1.3 })).status, 201);
  const today = new Date().toISOString().slice(0, 10);
  assert.equal((await c('POST', '/me/alerts', { kind: 'reminder', date: today, note: 'llamar al gestor' })).status, 201);
  await c('PUT', '/me/checklist', { checks: { 'uk-before-0': true } });
  const logs = [];
  const orig = console.log; console.log = (...a) => logs.push(a.join(' '));
  let sent;
  try { sent = await runAlerts(db, config, 1.15); } finally { console.log = orig; }
  assert.equal(sent, 2, 'la libra bajó de 1,20 y el recordatorio es hoy; el de 1,30 no');
  assert.ok(logs.some((l) => /llamar al gestor/.test(l) && /trámites por marcar/.test(l)));
  assert.equal(await runAlerts(db, config, 1.15), 0, 'no repite');
  const list = (await c('GET', '/me/alerts')).data.alerts;
  assert.equal(list.filter((a) => a.active).length, 1);
});

/* ---------- administración ---------- */
test('administración: métricas y precios de referencia editables', async () => {
  const u = await user('Eva', 'eva-admin@example.com');
  assert.equal((await u('GET', '/admin/stats')).status, 403);
  const a = await user('Jefa', 'jefa@example.com');
  await a('PUT', '/me/favorites/gt86', {});
  let r = await a('GET', '/admin/stats');
  assert.equal(r.status, 200);
  assert.ok(r.data.users.total >= 2);
  assert.equal(r.data.topModels.find((t) => t.modelId === 'gt86').favorites, 1);
  assert.ok(r.data.topModels.find((t) => t.modelId === 'mx5').lookups >= 1, 'cuenta las consultas de matrícula');
  assert.equal((await a('PUT', '/admin/prices/tunnelBase', { value: 9999 })).status, 400, 'fuera de rango');
  assert.equal((await a('PUT', '/admin/prices/no-existe', { value: 1 })).status, 404);
  r = await a('PUT', '/admin/prices/tunnelBase', { value: 165, note: 'LeShuttle diciembre' });
  const item = r.data.items.find((i) => i.key === 'tunnelBase');
  assert.equal(item.value, 165);
  assert.match(item.source, /administración: LeShuttle/);
  assert.equal((await client()('GET', '/prices')).data.items.find((i) => i.key === 'tunnelBase').value, 165, 'lo ven todos');
  r = await a('DELETE', '/admin/prices/tunnelBase');
  assert.notEqual(r.data.items.find((i) => i.key === 'tunnelBase').value, 165);
});

/* ---------- motor: ¿compensa?, comparador y calendario ---------- */
const inp = { country: 'uk', modelId: 'mx5', variantId: 'nd', year: 2019, price: 12000, co2: 135, city: 'madrid', pick: 'london', people: 1, drivers: 1, priority: 'balanced', how: 'auto', pace: 'auto', channel: 'auto', date: addDays(todayDate(), 40) };

test('¿compensa?: precio máximo y oferta coherentes', () => {
  const A = getAssumptions({});
  const w = worthIt(inp, A, todayDate(), null, 25000);
  assert.ok(w.saving > 0);
  assert.ok(w.offer < w.maxPrice && w.maxPrice > inp.price);
  const atMax = buildAll({ ...inp, price: w.maxPrice }, A, todayDate());
  assert.ok(Math.abs(atMax.plans[atMax.selKey].total - 25000) < 5, 'al precio máximo el coste iguala al español');
  assert.equal(worthIt(inp, A, todayDate(), null, 15000).level, 'bad');
});

test('comparador: mismo viaje para varios coches', () => {
  const rows = compareCars(inp, [{ modelId: 'mx5', variantId: 'nd', country: 'uk', price: 12000, year: 2019 }, { modelId: 'gt86', variantId: findModel('gt86').variants[0].id, country: 'de', price: 15000, year: 2018 }], getAssumptions({}), todayDate());
  assert.equal(rows.length, 2);
  assert.ok(rows.every((r) => Number.isFinite(r.total) && r.total > r.priceEUR));
  assert.equal(rows[1].R.co, 'de');
  assert.equal(rows[1].taxes, rows[1].plan.tax.iedmt, 'desde Alemania no hay arancel ni IVA');
});

test('calendario .ics válido', () => {
  const R = buildAll(inp, getAssumptions({}), todayDate());
  const ics = buildIcs(R, R.plans[R.selKey], { now: new Date('2026-12-05T10:00:00Z') });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.ok((ics.match(/BEGIN:VEVENT/g) || []).length >= 5);
  assert.match(ics, /modelo 576/);
  for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, 'línea demasiado larga: ' + line);
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, (ics.match(/END:VEVENT/g) || []).length);
});

/* ---------- precio orientativo de mercado ---------- */
import { estimatePrice } from '../public/js/engine/value.js';
test('todas las versiones tienen precio de referencia coherente', () => {
  for (const m of MODELS) for (const v of m.variants) {
    const e = estimatePrice(m, v, v.y[1], 2026);
    assert.ok(e, m.id + ':' + v.id + ' sin precio');
    for (const k of ['uk', 'de', 'es']) {
      const b = e[k];
      assert.ok(b.low > 0 && b.low < b.mid && b.mid < b.high, m.id + ':' + v.id + ' ' + k);
    }
  }
});
test('un coche más nuevo vale más; un clásico no se deprecia', () => {
  const mx5 = MODELS.find((m) => m.id === 'mx5'), nd = mx5.variants.find((v) => v.id === 'nd');
  assert.ok(estimatePrice(mx5, nd, 2022, 2026).de.mid > estimatePrice(mx5, nd, 2016, 2026).de.mid);
  const mgb = MODELS.find((m) => m.id === 'mgb'), chrome = mgb.variants[0];
  assert.equal(estimatePrice(mgb, chrome, 1964, 2026).uk.mid, estimatePrice(mgb, chrome, 1973, 2026).uk.mid);
  // el año se ajusta a los años de la versión
  assert.equal(estimatePrice(mx5, nd, 1990, 2026).year, 2015);
});

/* ---------- matrícula española ---------- */
import { parseEsPlate, analyseKm } from '../public/js/engine/esplate.js';
test('reconoce los formatos de matrícula española', () => {
  assert.deepEqual([parseEsPlate('1234 bcd').display, parseEsPlate('1234 bcd').kind], ['1234 BCD', 'modern']);
  assert.equal(parseEsPlate('E-1234-BCD').reg, '1234BCD');
  assert.equal(parseEsPlate('1234 ABC').ok, false); // las actuales no llevan vocales
  const old = parseEsPlate('m-1234-ab');
  assert.equal(old.kind, 'provincial'); assert.equal(old.province, 'Madrid'); assert.equal(old.display, 'M-1234-AB');
  assert.equal(parseEsPlate('H 1234 BCD').kind, 'historic');
  assert.equal(parseEsPlate('XX-1234').ok, false);
  assert.equal(parseEsPlate('').ok, false);
});
test('analiza los kilómetros de las ITV', () => {
  const ok = analyseKm([{ date: '2020-03-01', km: 40000 }, { date: '2022-03-01', km: 60000 }, { date: '2024-03-01', km: 80000 }], new Date('2025-01-01'));
  assert.equal(ok.level, 'ok'); assert.equal(ok.kmYear, 10000); assert.equal(ok.tests[0].km, 80000);
  const down = analyseKm([{ date: '2024-03-01', km: 50000 }, { date: '2020-03-01', km: 40000 }, { date: '2022-03-01', km: 90000 }], new Date('2025-01-01'));
  assert.equal(down.level, 'bad');
  assert.ok(analyseKm([{ date: '', km: 5 }, { date: '2024-01-01', km: NaN }]).n === 0);
});

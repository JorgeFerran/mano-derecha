import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openDb } from '../server/db.js';
import { buildApp } from '../server/app.js';
import { backupDb } from '../server/backup.js';

const prices = { current: () => ({ items: [] }), refresh: async () => [] };
const legal = { owner: 'Titular <b>de prueba</b>', nif: '', email: 'hola@example.com', address: '' };
let db, dev, prod;
const listen = (app) => new Promise((r) => { const s = app.listen(0, () => r(s)); });
const url = (s, p) => `http://127.0.0.1:${s.address().port}${p}`;

before(async () => {
  db = openDb(':memory:');
  dev = await listen(buildApp({ db, prices, config: { isProd: false, adminEmails: [], mailMode: 'console', publicUrl: 'https://manoderecha.example', legal } }));
  prod = await listen(buildApp({ db, prices, config: { isProd: true, trustProxy: 1, adminEmails: [], mailMode: 'console', publicUrl: '', legal } }));
});
after(() => { dev.close(); prod.close(); db.close(); });

test('robots.txt y sitemap.xml apuntan al dominio público', async () => {
  const robots = await (await fetch(url(dev, '/robots.txt'))).text();
  assert.match(robots, /Disallow: \/api\//);
  assert.match(robots, /Sitemap: https:\/\/manoderecha\.example\/sitemap\.xml/);
  const sm = await fetch(url(dev, '/sitemap.xml'));
  assert.match(sm.headers.get('content-type'), /xml/);
  assert.match(await sm.text(), /<loc>https:\/\/manoderecha\.example\/legal\/privacidad<\/loc>/);
});

test('páginas legales con los datos del titular, escapados', async () => {
  for (const p of ['privacidad', 'aviso-legal', 'cookies']) {
    const r = await fetch(url(dev, '/legal/' + p));
    assert.equal(r.status, 200, p);
    const h = await r.text();
    if (p !== 'cookies') { assert.match(h, /Titular &lt;b&gt;de prueba&lt;\/b&gt;/); assert.match(h, /hola@example\.com/); }
  }
  assert.equal((await fetch(url(dev, '/legal/nada'))).status, 404);
});

test('en producción se fuerza HTTPS salvo el chequeo de salud', async () => {
  const r = await fetch(url(prod, '/legal/cookies'), { redirect: 'manual' });
  assert.equal(r.status, 308);
  assert.match(r.headers.get('location'), /^https:\/\//);
  const ok = await fetch(url(prod, '/legal/cookies'), { headers: { 'X-Forwarded-Proto': 'https' } });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('strict-transport-security'), /max-age/);
  assert.equal((await fetch(url(prod, '/api/health'))).status, 200);
});

test('copia de seguridad diaria que conserva solo las últimas', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'md-backup-'));
  try {
    for (const d of ['2026-11-01', '2026-11-02', '2026-11-03']) writeFileSync(path.join(dir, `mano-derecha-${d}.db`), 'x');
    const file = backupDb(db, dir, 2, new Date('2026-12-05T10:00:00Z'));
    const left = readdirSync(dir).sort();
    assert.deepEqual(left, ['mano-derecha-2026-11-03.db', 'mano-derecha-2026-12-05.db']);
    const copy = openDb(file); // la copia se abre y tiene las tablas
    assert.ok(copy.prepare("SELECT count(*) n FROM sqlite_master WHERE name = 'users'").get().n === 1);
    copy.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

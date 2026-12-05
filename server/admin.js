/** Panel de administración: métricas, estado de las fuentes y precios de referencia editables. */
import { Router } from 'express';
import { requireAdmin } from './auth.js';
import { ASSUMPTIONS } from '../public/js/data/assumptions.js';
import { MODELS } from '../public/js/data/models.js';
import { runAlerts } from './alerts.js';
import { visitStats } from './visits.js';

const REF = Object.fromEntries(ASSUMPTIONS.map((a) => [a.key, a]));
const NAME = Object.fromEntries(MODELS.map((m) => [m.id, m.make + ' ' + m.name]));

export function adminRouter(db, config, prices) {
  const one = (sql, ...a) => db.prepare(sql).get(...a);
  const all = (sql, ...a) => db.prepare(sql).all(...a);
  const r = Router();
  r.use(requireAdmin);

  r.get('/stats', (req, res) => {
    const top = {};
    const add = (id, k, n) => { if (!NAME[id]) return; top[id] ??= { modelId: id, name: NAME[id], favorites: 0, calculations: 0, lookups: 0, shares: 0 }; top[id][k] += n; };
    for (const x of all('SELECT model_id AS id, COUNT(*) AS n FROM favorites GROUP BY model_id')) add(x.id, 'favorites', x.n);
    for (const x of all(`SELECT json_extract(inputs, '$.modelId') AS id, COUNT(*) AS n FROM calculations GROUP BY id`)) add(x.id, 'calculations', x.n);
    for (const x of all(`SELECT detail AS id, COUNT(*) AS n FROM usage_log WHERE kind = 'vehicle' GROUP BY detail`)) add(x.id, 'lookups', x.n);
    for (const x of all(`SELECT detail AS id, COUNT(*) AS n FROM usage_log WHERE kind = 'share' GROUP BY detail`)) add(x.id, 'shares', x.n);
    const ranked = Object.values(top).map((t) => ({ ...t, score: t.favorites * 2 + t.calculations * 3 + t.lookups + t.shares * 2 })).sort((a, b) => b.score - a.score).slice(0, 10);
    const usage = (kind, days) => one(`SELECT COUNT(*) AS n FROM usage_log WHERE kind = ? AND at > datetime('now', ?)`, kind, `-${days} days`).n;
    res.json({
      users: {
        total: one('SELECT COUNT(*) AS n FROM users').n,
        last7: one(`SELECT COUNT(*) AS n FROM users WHERE created_at > datetime('now', '-7 days')`).n,
        last30: one(`SELECT COUNT(*) AS n FROM users WHERE created_at > datetime('now', '-30 days')`).n,
        active7: one(`SELECT COUNT(*) AS n FROM users WHERE last_login_at > datetime('now', '-7 days')`).n,
      },
      sessions: one(`SELECT COUNT(*) AS n FROM sessions WHERE expires_at > datetime('now')`).n,
      calculations: one('SELECT COUNT(*) AS n FROM calculations').n,
      favorites: one('SELECT COUNT(*) AS n FROM favorites').n,
      shares: one(`SELECT COUNT(*) AS n, COALESCE(SUM(views), 0) AS views FROM shares WHERE expires_at > datetime('now')`),
      alerts: one('SELECT COUNT(*) AS n FROM alerts WHERE active = 1').n,
      lookups30: usage('vehicle', 30),
      assistant30: usage('assistant', 30),
      visits: visitStats(db),
      topModels: ranked,
      recentUsers: all('SELECT name, email, role, created_at AS createdAt, last_login_at AS lastLoginAt FROM users ORDER BY id DESC LIMIT 10'),
    });
  });

  r.get('/prices', (req, res) => {
    const refs = Object.fromEntries(all('SELECT key, value, note, updated_at FROM price_refs').map((x) => [x.key, x]));
    res.json({ items: ASSUMPTIONS.map((a) => ({ key: a.key, label: a.label, group: a.group, code: a.value, source: a.source, asOf: a.asOf, override: refs[a.key] ? { value: refs[a.key].value, note: refs[a.key].note, updatedAt: refs[a.key].updated_at } : null })) });
  });

  r.put('/prices/:key', (req, res) => {
    const a = REF[req.params.key];
    if (!a) return res.status(404).json({ error: 'Ese precio no existe.' });
    const v = Number(req.body?.value);
    // Margen amplio pero que evita errores de teclado (p. ej. 1500 en vez de 150).
    const lo = a.value === 0 ? 0 : a.value * 0.2, hi = a.value === 0 ? 1000 : a.value * 5;
    if (!Number.isFinite(v) || v < lo || v > hi) return res.status(400).json({ error: `Pon un valor entre ${+lo.toFixed(3)} y ${+hi.toFixed(3)}.` });
    const note = String(req.body?.note || '').trim().slice(0, 200) || null;
    db.prepare(`INSERT INTO price_refs (key, value, note, updated_by) VALUES (?, ?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, note = excluded.note, updated_by = excluded.updated_by, updated_at = datetime('now')`).run(a.key, v, note, req.user.id);
    res.json({ ok: true, ...prices.current() });
  });

  r.delete('/prices/:key', (req, res) => {
    db.prepare('DELETE FROM price_refs WHERE key = ?').run(req.params.key);
    res.json({ ok: true, ...prices.current() });
  });

  r.post('/alerts/run', async (req, res) => {
    const fx = prices.current().items.find((i) => i.key === 'fx')?.value;
    res.json({ sent: await runAlerts(db, config, fx) });
  });
  return r;
}

/** Enlaces de solo lectura para compartir un cálculo (caducan a los 90 días). */
import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { rateLimiter } from './security.js';
import { requireUser } from './auth.js';

const MAX_JSON = 8000;
const DAYS = 90;
const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };

export function sharesRouter(db, config) {
  const q = {
    add: db.prepare(`INSERT INTO shares (token, user_id, title, inputs, summary, expires_at) VALUES (?, ?, ?, ?, ?, datetime('now', ?))`),
    get: db.prepare(`SELECT token, title, inputs, summary, created_at, expires_at FROM shares WHERE token = ? AND expires_at > datetime('now')`),
    view: db.prepare('UPDATE shares SET views = views + 1 WHERE token = ?'),
    mine: db.prepare(`SELECT token, title, summary, views, created_at, expires_at FROM shares WHERE user_id = ? AND expires_at > datetime('now') ORDER BY created_at DESC LIMIT 50`),
    del: db.prepare('DELETE FROM shares WHERE token = ? AND user_id = ?'),
    log: db.prepare(`INSERT INTO usage_log (kind, user_id, detail) VALUES ('share', ?, ?)`),
  };
  const limiter = rateLimiter(db, { windowMs: 3600e3, max: 30 });
  const r = Router();

  r.post('/', (req, res) => {
    const { title, inputs, summary } = req.body || {};
    const t = String(title || '').trim().slice(0, 120);
    if (!t || !inputs || typeof inputs !== 'object' || !summary || typeof summary !== 'object') return res.status(400).json({ error: 'Faltan datos del cálculo.' });
    const ij = JSON.stringify(inputs), sj = JSON.stringify(summary);
    if (ij.length > MAX_JSON || sj.length > MAX_JSON) return res.status(413).json({ error: 'El cálculo es demasiado grande.' });
    const key = 'share:' + (req.user ? 'u' + req.user.id : req.ip);
    const wait = limiter.check(key);
    if (wait) { res.set('Retry-After', String(wait)); return res.status(429).json({ error: 'Has creado muchos enlaces seguidos. Espera un poco.' }); }
    limiter.hit(key);
    const token = randomBytes(12).toString('base64url');
    q.add.run(token, req.user?.id ?? null, t, ij, sj, `+${DAYS} days`);
    q.log.run(req.user?.id ?? null, inputs.modelId ? String(inputs.modelId).slice(0, 40) : null);
    const base = config.publicUrl || `${req.protocol}://${req.get('host')}`;
    res.status(201).json({ token, url: `${base}/#ver=${token}`, days: DAYS });
  });

  r.get('/mine', requireUser, (req, res) => {
    res.json({ shares: q.mine.all(req.user.id).map((s) => ({ token: s.token, title: s.title, summary: parse(s.summary), views: s.views, createdAt: s.created_at, expiresAt: s.expires_at })) });
  });

  r.get('/:token', (req, res) => {
    const s = q.get.get(String(req.params.token).slice(0, 40));
    if (!s) return res.status(404).json({ error: 'Este enlace no existe o ha caducado.' });
    q.view.run(s.token);
    res.json({ title: s.title, inputs: parse(s.inputs), summary: parse(s.summary), createdAt: s.created_at, expiresAt: s.expires_at });
  });

  r.delete('/:token', requireUser, (req, res) => {
    const n = q.del.run(String(req.params.token), req.user.id).changes;
    if (!n) return res.status(404).json({ error: 'No encontramos ese enlace.' });
    res.json({ ok: true });
  });
  return r;
}

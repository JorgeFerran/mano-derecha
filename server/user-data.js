import { Router } from 'express';
import { requireUser } from './auth.js';
import { MODELS } from '../public/js/data/models.js';

const MODEL_IDS = new Set(MODELS.map((m) => m.id));
const MAX_CALCS = 100;
const MAX_JSON = 8000;

const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };

/** Datos guardados de cada usuario: favoritos, historial de cálculos y progreso de trámites. */
export function userDataRouter(db) {
  const q = {
    favs: db.prepare('SELECT model_id, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC'),
    addFav: db.prepare('INSERT OR IGNORE INTO favorites (user_id, model_id) VALUES (?, ?)'),
    delFav: db.prepare('DELETE FROM favorites WHERE user_id = ? AND model_id = ?'),
    calcs: db.prepare('SELECT id, title, inputs, summary, created_at FROM calculations WHERE user_id = ? ORDER BY id DESC LIMIT ?'),
    calc: db.prepare('SELECT id, title, inputs, summary, created_at FROM calculations WHERE user_id = ? AND id = ?'),
    countCalcs: db.prepare('SELECT COUNT(*) AS n FROM calculations WHERE user_id = ?'),
    addCalc: db.prepare('INSERT INTO calculations (user_id, title, inputs, summary) VALUES (?, ?, ?, ?) RETURNING id, created_at'),
    delCalc: db.prepare('DELETE FROM calculations WHERE user_id = ? AND id = ?'),
    checklist: db.prepare('SELECT data, updated_at FROM checklists WHERE user_id = ?'),
    saveChecklist: db.prepare(`INSERT INTO checklists (user_id, data) VALUES (?, ?)
      ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = datetime('now')`),
  };
  const r = Router();
  r.use(requireUser);

  /* favoritos */
  r.get('/favorites', (req, res) => {
    res.json({ favorites: q.favs.all(req.user.id).map((f) => f.model_id) });
  });
  r.put('/favorites/:modelId', (req, res) => {
    if (!MODEL_IDS.has(req.params.modelId)) return res.status(404).json({ error: 'Ese modelo no existe.' });
    q.addFav.run(req.user.id, req.params.modelId);
    res.json({ ok: true });
  });
  r.delete('/favorites/:modelId', (req, res) => {
    q.delFav.run(req.user.id, req.params.modelId);
    res.json({ ok: true });
  });

  /* historial de importaciones calculadas */
  const rowOut = (c) => ({ id: c.id, title: c.title, inputs: parse(c.inputs), summary: parse(c.summary), createdAt: c.created_at });
  r.get('/calculations', (req, res) => {
    res.json({ calculations: q.calcs.all(req.user.id, MAX_CALCS).map(rowOut) });
  });
  r.get('/calculations/:id', (req, res) => {
    const c = q.calc.get(req.user.id, Number(req.params.id));
    if (!c) return res.status(404).json({ error: 'No encontrado.' });
    res.json({ calculation: rowOut(c) });
  });
  r.post('/calculations', (req, res) => {
    const { title, inputs, summary } = req.body || {};
    const t = typeof title === 'string' ? title.trim().slice(0, 120) : '';
    if (!t) return res.status(400).json({ error: 'Falta el título.' });
    if (!inputs || typeof inputs !== 'object' || !summary || typeof summary !== 'object')
      return res.status(400).json({ error: 'Faltan los datos del cálculo.' });
    if (!MODEL_IDS.has(inputs.modelId)) return res.status(400).json({ error: 'Modelo desconocido.' });
    const si = JSON.stringify(inputs), ss = JSON.stringify(summary);
    if (si.length > MAX_JSON || ss.length > MAX_JSON) return res.status(413).json({ error: 'Cálculo demasiado grande.' });
    if (q.countCalcs.get(req.user.id).n >= MAX_CALCS)
      return res.status(409).json({ error: `Tienes ${MAX_CALCS} cálculos guardados. Borra alguno para guardar más.` });
    const row = q.addCalc.get(req.user.id, t, si, ss);
    res.status(201).json({ calculation: { id: row.id, title: t, inputs, summary, createdAt: row.created_at } });
  });
  r.delete('/calculations/:id', (req, res) => {
    const info = q.delCalc.run(req.user.id, Number(req.params.id));
    if (!info.changes) return res.status(404).json({ error: 'No encontrado.' });
    res.json({ ok: true });
  });

  /* progreso de la guía de trámites */
  r.get('/checklist', (req, res) => {
    const row = q.checklist.get(req.user.id);
    res.json({ checks: row ? parse(row.data) || {} : {}, updatedAt: row?.updated_at || null });
  });
  r.put('/checklist', (req, res) => {
    const checks = req.body?.checks;
    if (!checks || typeof checks !== 'object' || Array.isArray(checks)) return res.status(400).json({ error: 'Formato no válido.' });
    const clean = {};
    for (const [k, v] of Object.entries(checks)) {
      if (/^(uk|de)-(before|during|trip|after)-\d{1,2}$/.test(k) && v === true) clean[k] = true;
    }
    q.saveChecklist.run(req.user.id, JSON.stringify(clean));
    res.json({ checks: clean });
  });

  return r;
}

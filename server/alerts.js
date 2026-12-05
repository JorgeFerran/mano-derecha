/**
 * Avisos por correo:
 *  - fx_above / fx_below: cuando la libra supera o baja de un valor en euros.
 *  - reminder: un día concreto, recordatorio con los trámites que faltan.
 * Cada aviso se envía una vez y queda desactivado.
 */
import { Router } from 'express';
import { requireUser } from './auth.js';
import { sendMail } from './mailer.js';
import { GUIDE } from '../public/js/data/guide.js';

const MAX_ALERTS = 10;
const KINDS = ['fx_above', 'fx_below', 'reminder'];
const isoDay = (d = new Date()) => d.toISOString().slice(0, 10);

export function alertsRouter(db) {
  const q = {
    list: db.prepare('SELECT id, kind, value, date, note, active, sent_at, created_at FROM alerts WHERE user_id = ? ORDER BY active DESC, id DESC'),
    count: db.prepare('SELECT COUNT(*) AS n FROM alerts WHERE user_id = ? AND active = 1'),
    add: db.prepare('INSERT INTO alerts (user_id, kind, value, date, note) VALUES (?, ?, ?, ?, ?) RETURNING id'),
    del: db.prepare('DELETE FROM alerts WHERE user_id = ? AND id = ?'),
  };
  const out = (a) => ({ id: a.id, kind: a.kind, value: a.value, date: a.date, note: a.note, active: !!a.active, sentAt: a.sent_at, createdAt: a.created_at });
  const r = Router();
  r.use(requireUser);
  r.get('/', (req, res) => res.json({ alerts: q.list.all(req.user.id).map(out) }));
  r.post('/', (req, res) => {
    const { kind, value, date, note } = req.body || {};
    if (!KINDS.includes(kind)) return res.status(400).json({ error: 'Tipo de aviso no válido.' });
    if (q.count.get(req.user.id).n >= MAX_ALERTS) return res.status(400).json({ error: `Puedes tener como mucho ${MAX_ALERTS} avisos activos.` });
    let v = null, d = null;
    if (kind === 'reminder') {
      d = String(date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(new Date(d)) || d < isoDay()) return res.status(400).json({ error: 'Elige una fecha de hoy en adelante.' });
    } else {
      v = Number(value);
      if (!Number.isFinite(v) || v < 0.9 || v > 1.6) return res.status(400).json({ error: 'Pon un cambio entre 0,90 y 1,60 € por libra.' });
    }
    const n = String(note || '').trim().slice(0, 200) || null;
    const { id } = q.add.get(req.user.id, kind, v, d, n);
    res.status(201).json({ alert: out(q.list.all(req.user.id).find((a) => a.id === id)) });
  });
  r.delete('/:id', (req, res) => {
    if (!q.del.run(req.user.id, Number(req.params.id)).changes) return res.status(404).json({ error: 'No encontramos ese aviso.' });
    res.json({ ok: true });
  });
  return r;
}

/** Cuenta los trámites que faltan en la checklist de un usuario. */
function pendingTasks(db, userId) {
  const row = db.prepare('SELECT data FROM checklists WHERE user_id = ?').get(userId);
  let checks = {};
  try { checks = row ? JSON.parse(row.data) : {}; } catch { checks = {}; }
  const out = [];
  for (const co of ['uk', 'de']) {
    const g = GUIDE[co];
    if (!g) continue;
    const done = Object.keys(checks).filter((k) => k.startsWith(co + '-')).length;
    if (!done) continue; // solo el país en el que ha empezado a marcar
    for (const [phase, items] of Object.entries(g)) {
      (items || []).forEach((it, i) => { if (!checks[`${co}-${phase}-${i}`]) out.push(Array.isArray(it) ? it[0] : String(it)); });
    }
  }
  return out.filter(Boolean);
}

/** Revisa los avisos pendientes y envía los que tocan. Devuelve cuántos ha enviado. */
export async function runAlerts(db, config, fx, { now = new Date() } = {}) {
  const due = db.prepare(`SELECT a.*, u.email, u.name FROM alerts a JOIN users u ON u.id = a.user_id WHERE a.active = 1`).all();
  const done = db.prepare(`UPDATE alerts SET active = 0, sent_at = datetime('now') WHERE id = ?`);
  const base = config.publicUrl || `http://localhost:${config.port || 3000}`;
  let sent = 0;
  for (const a of due) {
    let subject = null, text = null;
    if (a.kind === 'fx_above' && Number.isFinite(fx) && fx >= a.value) {
      subject = `La libra está a ${fx.toFixed(4).replace('.', ',')} €`;
      text = `Hola, ${a.name}:\n\nLa libra ha superado el valor que pediste (${String(a.value).replace('.', ',')} €). Ahora 1 £ = ${fx.toFixed(4).replace('.', ',')} €.\nCon la libra más cara, un coche de Reino Unido te sale más caro en euros.\n\nRevisa tu cálculo: ${base}/#viaje`;
    } else if (a.kind === 'fx_below' && Number.isFinite(fx) && fx <= a.value) {
      subject = `La libra ha bajado a ${fx.toFixed(4).replace('.', ',')} €`;
      text = `Hola, ${a.name}:\n\nLa libra ha bajado del valor que pediste (${String(a.value).replace('.', ',')} €). Ahora 1 £ = ${fx.toFixed(4).replace('.', ',')} €.\nBuen momento para pagar un coche en libras.\n\nRevisa tu cálculo: ${base}/#viaje`;
    } else if (a.kind === 'reminder' && a.date <= isoDay(now)) {
      const tasks = pendingTasks(db, a.user_id);
      subject = 'Recordatorio de Mano Derecha' + (a.note ? `: ${a.note}` : '');
      text = `Hola, ${a.name}:\n\n${a.note ? a.note + '\n\n' : ''}` +
        (tasks.length ? `Te quedan ${tasks.length} trámites por marcar en tu guía. Los primeros:\n- ${tasks.slice(0, 6).join('\n- ')}\n` : 'Recuerda revisar tu guía de trámites.\n') +
        `\nAbre tu guía: ${base}/#tramites`;
    }
    if (!subject) continue;
    try {
      await sendMail(config, { to: a.email, subject, text });
      done.run(a.id);
      sent++;
    } catch (e) {
      console.error('[avisos]', e.message);
    }
  }
  return sent;
}

/**
 * Contador de visitas sin cookies ni datos personales.
 * Cada visitante se identifica con un resumen (hash) de IP + navegador + una clave aleatoria
 * que cambia cada día y solo vive en memoria: no se guarda la IP, no se puede seguir a nadie
 * de un día a otro y, al cambiar la clave, el resumen ya no se puede rehacer.
 */
import { Router } from 'express';
import { createHash, randomBytes } from 'node:crypto';

export const PAGES = ['viaje', 'coches', 'tramites', 'ayuda', 'cuenta', 'compartido'];
const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|lighthouse|curl|wget|python|node-fetch|axios|go-http|java\/|uptime|pingdom|railway/i;
const day = (d = new Date()) => d.toISOString().slice(0, 10);

/** De dónde llega la visita: dominio externo, «directo» o null si es la propia web. */
export function sourceOf(ref, ownHost) {
  if (!ref) return 'Directo';
  let h;
  try { h = new URL(ref).hostname.replace(/^www\./, '').toLowerCase(); } catch { return 'Directo'; }
  if (!h || h === String(ownHost || '').replace(/^www\./, '').split(':')[0].toLowerCase()) return null;
  if (/(^|\.)google\./.test(h)) return 'Google';
  if (/(^|\.)bing\.com$/.test(h)) return 'Bing';
  if (/duckduckgo\.com$/.test(h)) return 'DuckDuckGo';
  if (/(^|\.)(facebook|fb)\.com$|(^|\.)l\.facebook\.com$/.test(h)) return 'Facebook';
  if (/instagram\.com$/.test(h)) return 'Instagram';
  if (/(^|\.)(t\.co|twitter\.com|x\.com)$/.test(h)) return 'X / Twitter';
  if (/whatsapp\.(com|net)$/.test(h)) return 'WhatsApp';
  if (/reddit\.com$/.test(h)) return 'Reddit';
  if (/forocoches\.com$/.test(h)) return 'Forocoches';
  return h.slice(0, 60);
}

export const deviceOf = (ua) => /mobile|android|iphone|ipod/i.test(ua) ? 'movil' : /ipad|tablet/i.test(ua) ? 'tablet' : 'ordenador';

export function visitsRouter(db, { now = () => new Date() } = {}) {
  const salts = new Map();
  const saltFor = (d) => {
    if (!salts.has(d)) { salts.clear(); salts.set(d, randomBytes(16).toString('hex')); }
    return salts.get(d);
  };
  const q = {
    view: db.prepare(`INSERT INTO visits (day, visitor, page, device) VALUES (?, ?, ?, ?)
      ON CONFLICT(day, visitor, page) DO UPDATE SET n = MIN(n + 1, 500)`),
    source: db.prepare(`INSERT INTO visit_sources (day, source) VALUES (?, ?)
      ON CONFLICT(day, source) DO UPDATE SET n = n + 1`),
    purge: db.prepare(`DELETE FROM visits WHERE day < ?`),
    purgeSrc: db.prepare(`DELETE FROM visit_sources WHERE day < ?`),
  };

  const r = Router();
  r.post('/', (req, res) => {
    res.status(204).end();
    const ua = String(req.get('user-agent') || '');
    if (!ua || BOT.test(ua) || req.get('dnt') === '1' || req.get('sec-gpc') === '1') return;
    const page = PAGES.includes(req.body?.page) ? req.body.page : null;
    if (!page) return;
    const t = now(), d = day(t);
    const visitor = createHash('sha256').update(saltFor(d) + '|' + req.ip + '|' + ua).digest('hex').slice(0, 20);
    q.view.run(d, visitor, page, deviceOf(ua));
    if (req.body?.first) {
      const src = sourceOf(String(req.body.ref || '').slice(0, 300), req.get('host'));
      if (src) q.source.run(d, src);
    }
    if (Math.random() < 0.01) {
      const old = day(new Date(t.getTime() - 400 * 864e5));
      q.purge.run(old); q.purgeSrc.run(old);
    }
  });
  return r;
}

/** Resumen para el panel de administración. */
export function visitStats(db, today = new Date()) {
  const since = (n) => day(new Date(today.getTime() - (n - 1) * 864e5));
  const one = (sql, ...a) => db.prepare(sql).get(...a);
  const all = (sql, ...a) => db.prepare(sql).all(...a);
  const range = (n) => {
    const x = one(`SELECT COALESCE(SUM(n), 0) AS views, COUNT(DISTINCT day || visitor) AS visitors FROM visits WHERE day >= ?`, since(n));
    return { views: x.views, visitors: x.visitors };
  };
  const rows = Object.fromEntries(all(`SELECT day, SUM(n) AS views, COUNT(DISTINCT visitor) AS visitors FROM visits WHERE day >= ? GROUP BY day`, since(30)).map((x) => [x.day, x]));
  const daily = [];
  for (let i = 29; i >= 0; i--) {
    const d = day(new Date(today.getTime() - i * 864e5));
    daily.push({ day: d, views: rows[d]?.views || 0, visitors: rows[d]?.visitors || 0 });
  }
  return {
    today: range(1), d7: range(7), d30: range(30), daily,
    pages: all(`SELECT page, SUM(n) AS views, COUNT(DISTINCT day || visitor) AS visitors FROM visits WHERE day >= ? GROUP BY page ORDER BY views DESC`, since(30)),
    sources: all(`SELECT source, SUM(n) AS n FROM visit_sources WHERE day >= ? GROUP BY source ORDER BY n DESC LIMIT 8`, since(30)),
    devices: all(`SELECT device, COUNT(*) AS n FROM (SELECT DISTINCT day, visitor, device FROM visits WHERE day >= ?) GROUP BY device ORDER BY n DESC`, since(30)),
  };
}

import { ASSUMPTIONS, FIXED, REVIEWED } from '../../public/js/data/assumptions.js';
import { BOUNDS } from './providers.js';

const MAX_AGE_DAYS = 10; // un dato en vivo más viejo que esto deja paso al de referencia

/**
 * Guarda los precios que traen los proveedores y combina el mejor dato
 * disponible para cada supuesto (prioridad más alta y no caducado).
 */
export function createPriceService(db, providers, { log = console } = {}) {
  const q = {
    upsert: db.prepare(`INSERT INTO price_snapshots (key, provider, priority, value, source, source_url, as_of, detail, fetched_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(key, provider) DO UPDATE SET priority = excluded.priority, value = excluded.value, source = excluded.source,
        source_url = excluded.source_url, as_of = excluded.as_of, detail = excluded.detail, fetched_at = excluded.fetched_at`),
    fresh: db.prepare(`SELECT * FROM price_snapshots WHERE fetched_at > datetime('now', ?) ORDER BY priority DESC, fetched_at DESC`),
    log: db.prepare('INSERT INTO price_log (provider, ok, message) VALUES (?, ?, ?)'),
    lastLogs: db.prepare(`SELECT provider, ok, message, at FROM price_log WHERE id IN (SELECT MAX(id) FROM price_log GROUP BY provider)`),
    lastRun: db.prepare('SELECT MAX(at) AS at FROM price_log'),
    refs: db.prepare('SELECT key, value, note, updated_at FROM price_refs'),
  };
  let running = null;

  async function runProvider(p) {
    try {
      const rows = await p.fetch();
      let saved = 0;
      for (const r of rows) {
        const b = BOUNDS[r.key];
        if (!Number.isFinite(r.value) || (b && (r.value < b[0] || r.value > b[1]))) continue;
        q.upsert.run(r.key, p.id, p.priority, Math.round(r.value * 10000) / 10000, p.source, p.url, r.asOf, r.detail || null);
        saved++;
      }
      q.log.run(p.id, 1, `${saved} valores`);
      return { id: p.id, ok: true, saved };
    } catch (e) {
      q.log.run(p.id, 0, String(e.message || e).slice(0, 200));
      return { id: p.id, ok: false, error: String(e.message || e) };
    }
  }

  /** Consulta todas las fuentes a la vez. Si ya hay una actualización en curso, espera a esa. */
  async function refresh() {
    running ??= Promise.all(providers.map(runProvider)).finally(() => { running = null; });
    const results = await running;
    const ok = results.filter((r) => r.ok).length;
    log.info?.(`[precios] ${ok}/${results.length} fuentes correctas`);
    return results;
  }

  /** Supuestos actuales: el valor en vivo cuando lo hay; si no, el de referencia revisado a mano. */
  function current() {
    const best = {};
    for (const row of q.fresh.all(`-${MAX_AGE_DAYS} days`)) if (!best[row.key]) best[row.key] = row;
    // Referencias corregidas desde el panel de administración (sustituyen a las del código).
    const refs = Object.fromEntries(q.refs.all().map((r) => [r.key, r]));
    const items = ASSUMPTIONS.map((a) => {
      const live = best[a.key], ref = refs[a.key];
      const reference = ref ? ref.value : a.value;
      if (live) return { key: a.key, label: a.label, group: a.group, value: live.value, reference, live: true,
        source: live.source, url: live.source_url, asOf: live.as_of, fetchedAt: live.fetched_at, detail: live.detail };
      if (ref) return { key: a.key, label: a.label, group: a.group, value: ref.value, reference, live: false, admin: true,
        source: 'Revisado por administración' + (ref.note ? ': ' + ref.note : ''), url: a.url, asOf: ref.updated_at.slice(0, 10) };
      return { key: a.key, label: a.label, group: a.group, value: a.value, reference, live: false, source: a.source, url: a.url, asOf: a.asOf };
    });
    return { reviewed: REVIEWED, lastRefresh: q.lastRun.get().at, fixed: FIXED, items, providers: q.lastLogs.all() };
  }

  return { refresh, current };
}

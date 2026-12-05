/**
 * Consulta de un coche británico por matrícula:
 *  - DVLA Vehicle Enquiry Service: marca, color, combustible, CO₂, primera matriculación, impuesto y MOT.
 *    Clave gratuita: https://register-for-ves.driver-vehicle-licensing.api.gov.uk/
 *  - DVSA MOT History API: historial de ITV británica (MOT) con kilómetros, fallos y avisos.
 *    Acceso gratuito previa solicitud: https://documentation.history.mot.api.gov.uk/
 * Sin claves solo funciona la matrícula de ejemplo (DEMO_REG).
 */
import { Router } from 'express';
import { MODELS } from '../public/js/data/models.js';
import { rateLimiter } from './security.js';

export const DEMO_REG = 'MD15DEM';
const MI = 1.609344;
const CACHE_HOURS = 24;

export function normReg(s) {
  const r = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-Z0-9]{2,8}$/.test(r) ? r : null;
}
const fd = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Busca en nuestras fichas el modelo y la versión que mejor encajan con lo que dice la DVLA/DVSA. */
export function matchModel(make, model, year, fuel) {
  const mk = norm(make), md = norm(model);
  if (!mk) return null;
  const GENERIC = new Set(['serie', 'clase', 'mk3', 'ii', 's2', 'na']);
  let best = null;
  for (const m of MODELS) {
    const ours = norm(m.make);
    if (!(ours.includes(mk) || mk.includes(ours) || m.make.split('/').some((p) => norm(p) && mk.includes(norm(p))))) continue;
    const tokens = m.name.split(/[\s/()]+/).map(norm).filter((t) => t.length >= 2 && !GENERIC.has(t));
    const score = tokens.filter((t) => md.includes(t)).length;
    if (score > 0 && (!best || score > best.score)) best = { m, score };
  }
  if (!best) return null;
  const vs = best.m.variants;
  const v = vs.find((x) => year >= x.y[0] && year <= x.y[1] && (fuel !== 'ev' || x.fuel === 'ev')) || vs.find((x) => fuel === 'ev' && x.fuel === 'ev') || vs[vs.length - 1];
  return { modelId: best.m.id, variantId: v.id, label: best.m.make + ' ' + best.m.name + ' · ' + v.label };
}

const FUEL = { PETROL: 'gas', DIESEL: 'dsl', ELECTRICITY: 'ev', ELECTRIC: 'ev', 'HYBRID ELECTRIC': 'gas', 'PETROL/ELECTRIC': 'gas' };
const fuelKey = (s) => FUEL[String(s || '').toUpperCase()] || (/ELECTRIC/i.test(s) && !/PETROL|DIESEL|HYBRID/i.test(s) ? 'ev' : /DIESEL/i.test(s) ? 'dsl' : 'gas');

/** Analiza el historial de MOT: kilómetros, posibles manipulaciones, óxido y fallos. */
export function analyseMot(tests = []) {
  const list = tests
    .filter((t) => t.completedDate)
    .map((t) => {
      const raw = Number(t.odometerValue);
      const km = Number.isFinite(raw) && t.odometerResultType !== 'NO_ODOMETER' ? Math.round(String(t.odometerUnit).toUpperCase().startsWith('MI') ? raw * MI : raw) : null;
      const defects = (t.defects || []).map((d) => ({ text: d.text, type: String(d.type || '').toUpperCase(), dangerous: !!d.dangerous }));
      return { date: String(t.completedDate).slice(0, 10), result: String(t.testResult || '').toUpperCase(), km, expiry: t.expiryDate || null, defects };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const flags = [];
  let prev = null;
  for (const t of list) {
    if (t.km == null) continue;
    if (prev && t.km + 500 < prev.km) flags.push(['bad', 'Los kilómetros bajan', `El ${fd(t.date)} marcaba ${t.km.toLocaleString('es-ES')} km, menos que los ${prev.km.toLocaleString('es-ES')} km del ${fd(prev.date)}. Puede ser un cuentakilómetros cambiado o manipulado: pide explicación y papeles.`]);
    prev = t;
  }
  for (let i = 1; i < list.length; i++) {
    const gap = (new Date(list[i].date) - new Date(list[i - 1].date)) / 86400e3;
    if (gap > 430) flags.push(['mid', 'Hueco sin ITV', `Entre el ${fd(list[i - 1].date)} y el ${fd(list[i].date)} pasaron ${Math.round(gap / 30)} meses sin MOT. ¿Estuvo parado o circuló sin ITV?`]);
  }
  const all = list.flatMap((t) => t.defects);
  const rust = all.filter((d) => /corro|rust/i.test(d.text)).length;
  const dangerous = all.filter((d) => d.dangerous || d.type === 'DANGEROUS').length;
  const fails = list.filter((t) => t.result === 'FAILED').length;
  if (rust) flags.push([rust >= 3 ? 'bad' : 'mid', 'Óxido en el historial', `${rust} ${rust === 1 ? 'mención' : 'menciones'} de corrosión en las ITV. Revisa bajos y largueros con el coche elevado.`]);
  if (dangerous) flags.push(['bad', 'Defectos peligrosos', `${dangerous} defecto(s) marcados como peligrosos en algún MOT. Comprueba que se repararon.`]);
  const withKm = list.filter((t) => t.km != null);
  let kmYear = null;
  if (withKm.length >= 2) {
    const a = withKm[0], b = withKm[withKm.length - 1];
    const years = (new Date(b.date) - new Date(a.date)) / (365.25 * 86400e3);
    if (years > 0.5) kmYear = Math.round((b.km - a.km) / years);
  }
  const last = list[list.length - 1] || null;
  const level = flags.some((f) => f[0] === 'bad') ? 'bad' : flags.length ? 'mid' : 'ok';
  return { tests: list.slice().reverse(), flags, level, fails, rust, dangerous, kmYear, lastKm: withKm.length ? withKm[withKm.length - 1].km : null, lastExpiry: last?.expiry || null };
}

/** Coche de ejemplo para probar la función sin claves (datos inventados). */
function demoData() {
  const t = (date, result, mi, expiry, defects = []) => ({ completedDate: date, testResult: result, odometerValue: mi, odometerUnit: 'MI', odometerResultType: 'READ', expiryDate: expiry, defects });
  return {
    dvla: { registrationNumber: DEMO_REG, make: 'MAZDA', colour: 'RED', fuelType: 'PETROL', co2Emissions: 167, engineCapacity: 1999, yearOfManufacture: 2015, monthOfFirstRegistration: '2015-03', taxStatus: 'Taxed', motStatus: 'Valid', motExpiryDate: '2027-03-10', euroStatus: 'EURO 5', markedForExport: false },
    mot: { registration: DEMO_REG, make: 'MAZDA', model: 'MX-5', primaryColour: 'Red', fuelType: 'Petrol', firstUsedDate: '2015-03-12', motTests: [
      t('2018-03-02', 'PASSED', 21480, '2019-03-11'),
      t('2019-03-05', 'PASSED', 28910, '2020-03-11', [{ text: 'Nearside Front Tyre worn close to legal limit', type: 'ADVISORY' }]),
      t('2020-03-09', 'FAILED', 35020, null, [{ text: 'Offside Rear Brake disc worn, pitted or scored, but not seriously weakened', type: 'MAJOR' }]),
      t('2020-03-10', 'PASSED', 35022, '2021-03-11'),
      t('2021-03-08', 'PASSED', 39770, '2022-03-11', [{ text: 'Sub-frame corroded but not seriously weakened', type: 'ADVISORY' }]),
      t('2022-03-04', 'PASSED', 31200, '2023-03-11', [{ text: 'Nearside Sill corroded but not seriously weakened', type: 'ADVISORY' }]),
      t('2023-03-07', 'PASSED', 36950, '2024-03-11'),
      t('2024-03-01', 'PASSED', 42310, '2025-03-11', [{ text: 'Underside of vehicle corroded', type: 'ADVISORY' }]),
      t('2025-03-03', 'PASSED', 47880, '2026-03-11'),
      t('2026-03-02', 'PASSED', 52640, '2027-03-10'),
    ] },
  };
}

export function createVehicleService(config, { fetchImpl = fetch } = {}) {
  const mot0 = config.mot || {};
  let motToken = null;

  async function dvla(reg) {
    if (!config.dvlaKey) return null;
    const res = await fetchImpl('https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles', {
      method: 'POST',
      headers: { 'x-api-key': config.dvlaKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ registrationNumber: reg }),
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 404) return { notFound: true };
    if (!res.ok) throw new Error(`DVLA respondió ${res.status}`);
    return res.json();
  }

  async function motAuth() {
    if (motToken && motToken.exp > Date.now() + 60e3) return motToken.value;
    const m = mot0;
    const res = await fetchImpl(m.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'client_credentials', client_id: m.clientId, client_secret: m.clientSecret, scope: m.scope }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Token DVSA: ${res.status}`);
    const j = await res.json();
    motToken = { value: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3000) * 1000 };
    return motToken.value;
  }

  async function mot(reg) {
    const m = mot0;
    if (!m.clientId || !m.clientSecret || !m.apiKey || !m.tokenUrl) return null;
    const res = await fetchImpl(`https://history.mot.api.gov.uk/v1/trade/vehicles/registration/${encodeURIComponent(reg)}`, {
      headers: { Authorization: `Bearer ${await motAuth()}`, 'X-API-Key': m.apiKey, Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 404) return { notFound: true };
    if (!res.ok) throw new Error(`DVSA respondió ${res.status}`);
    return res.json();
  }

  const configured = () => !!(config.dvlaKey || (mot0.clientId && mot0.apiKey));

  /** Une lo que devuelvan las dos fuentes en un formato único. */
  async function lookup(reg) {
    const demo = reg === DEMO_REG;
    let d, m;
    const errors = [];
    if (demo) ({ dvla: d, mot: m } = demoData());
    else {
      const [a, b] = await Promise.allSettled([dvla(reg), mot(reg)]);
      d = a.status === 'fulfilled' ? a.value : (errors.push(a.reason.message), null);
      m = b.status === 'fulfilled' ? b.value : (errors.push(b.reason.message), null);
    }
    const dOk = d && !d.notFound, mOk = m && !m.notFound;
    if (!dOk && !mOk) {
      if ((d?.notFound || m?.notFound) && !errors.length) return { notFound: true };
      if (errors.length) throw new Error(errors.join(' · '));
      return { notFound: true };
    }
    const fuelRaw = (dOk && d.fuelType) || (mOk && m.fuelType) || '';
    const firstReg = (dOk && d.monthOfFirstRegistration) || (mOk && (m.firstUsedDate || m.registrationDate)) || null;
    const year = firstReg ? Number(String(firstReg).slice(0, 4)) : (dOk ? d.yearOfManufacture : null);
    const make = (dOk && d.make) || (mOk && m.make) || '';
    const model = (mOk && m.model) || '';
    const fuel = fuelKey(fuelRaw);
    const vehicle = {
      reg, make, model, colour: (dOk && d.colour) || (mOk && m.primaryColour) || '', fuel, fuelRaw,
      co2: dOk && Number.isFinite(d.co2Emissions) ? d.co2Emissions : null,
      engineCc: (dOk && d.engineCapacity) || (mOk && Number(m.engineSize)) || null,
      firstReg, year, euroStatus: (dOk && d.euroStatus) || null,
      taxStatus: (dOk && d.taxStatus) || null, motStatus: (dOk && d.motStatus) || null, motExpiry: (dOk && d.motExpiryDate) || null,
      markedForExport: dOk ? !!d.markedForExport : null, recall: mOk ? !!m.hasOutstandingRecall : null,
    };
    return {
      demo, vehicle,
      sources: { dvla: !!dOk, mot: !!mOk },
      mot: mOk ? analyseMot(m.motTests) : null,
      match: matchModel(make, model, year, fuel),
      errors,
    };
  }
  return { lookup, configured };
}

export function vehicleRouter(db, service) {
  const q = {
    get: db.prepare(`SELECT data FROM vehicle_cache WHERE reg = ? AND fetched_at > datetime('now', ?)`),
    put: db.prepare(`INSERT INTO vehicle_cache (reg, data) VALUES (?, ?) ON CONFLICT(reg) DO UPDATE SET data = excluded.data, fetched_at = datetime('now')`),
    log: db.prepare(`INSERT INTO usage_log (kind, user_id, detail) VALUES ('vehicle', ?, ?)`),
  };
  const limiter = rateLimiter(db, { windowMs: 3600e3, max: 30 });
  const r = Router();
  r.get('/:reg', async (req, res) => {
    const reg = normReg(req.params.reg);
    if (!reg) return res.status(400).json({ error: 'Escribe una matrícula británica válida, por ejemplo AB12 CDE.' });
    if (reg !== DEMO_REG && !service.configured()) {
      return res.status(503).json({ error: 'La consulta de matrículas no está activada en este servidor (faltan las claves de DVLA y DVSA). Prueba con la matrícula de ejemplo MD15 DEM.', configured: false });
    }
    const key = 'vehicle:' + (req.user ? 'u' + req.user.id : req.ip);
    const wait = limiter.check(key);
    if (wait) { res.set('Retry-After', String(wait)); return res.status(429).json({ error: 'Has hecho muchas consultas seguidas. Espera un poco.' }); }
    const cached = reg === DEMO_REG ? null : q.get.get(reg, `-${CACHE_HOURS} hours`);
    if (cached) return res.json({ ...JSON.parse(cached.data), cached: true });
    limiter.hit(key);
    try {
      const out = await service.lookup(reg);
      if (out.notFound) return res.status(404).json({ error: 'No encontramos esa matrícula en la DVLA ni en el historial de MOT.' });
      if (!out.demo) q.put.run(reg, JSON.stringify(out));
      q.log.run(req.user?.id ?? null, out.match?.modelId || out.vehicle.make);
      res.json(out);
    } catch (e) {
      console.error('[matrícula]', e.message);
      res.status(502).json({ error: 'Los servicios británicos no responden ahora mismo. Inténtalo más tarde.' });
    }
  });
  return r;
}

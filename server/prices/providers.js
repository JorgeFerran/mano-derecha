/**
 * Fuentes de precios en vivo. Cada proveedor devuelve una lista de
 * { key, value, asOf, detail } y se declara con su prioridad:
 *   3 = dato oficial o de estaciones en tiempo real, 2 = boletín semanal.
 * Si una fuente falla, el servicio usa la siguiente o el valor de referencia.
 */
const UA = 'ManoDerecha/2.0 (+calculadora de importación de coches)';

export async function getJson(url, { timeout = 20000, headers = {} } = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${new URL(url).host}`);
  return res.json();
}
async function getText(url, { timeout = 20000 } = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${new URL(url).host}`);
  return res.text();
}
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const today = () => new Date().toISOString().slice(0, 10);

/** Cambio libra → euro (referencia del BCE, días laborables). */
export const fx = {
  id: 'fx-frankfurter', priority: 3,
  source: 'BCE vía Frankfurter', url: 'https://www.frankfurter.app/',
  async fetch() {
    const j = await getJson('https://api.frankfurter.dev/v1/latest?base=GBP&symbols=EUR');
    return [{ key: 'fx', value: j.rates.EUR, asOf: j.date }];
  },
};

/** Francia: flujo oficial instantáneo, media de todas las estaciones. */
export const fuelFR = {
  id: 'fuel-fr-gouv', priority: 3,
  source: 'Gobierno francés, prix-carburants', url: 'https://data.economie.gouv.fr/explore/dataset/prix-des-carburants-en-france-flux-instantane-v2/',
  async fetch() {
    const q = 'select=avg(gazole_prix)%20as%20dsl,avg(sp95_prix)%20as%20sp95,count(*)%20as%20n&limit=1';
    const j = await getJson(`https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records?${q}`);
    const r = j.results[0];
    const detail = `Media de ${j.total_count} estaciones`;
    return [{ key: 'p_fr_gas', value: r.sp95, asOf: today(), detail }, { key: 'p_fr_dsl', value: r.dsl, asOf: today(), detail }];
  },
};

/** España: API del Ministerio (Geoportal de gasolineras), media nacional. */
export const fuelES = {
  id: 'fuel-es-minetur', priority: 3,
  source: 'Ministerio para la Transición Ecológica, Geoportal de gasolineras', url: 'https://geoportalgasolineras.es/',
  async fetch() {
    const j = await getJson('https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/', { timeout: 60000 });
    const num = (s) => parseFloat(String(s || '').replace(',', '.'));
    const g = [], d = [];
    for (const e of j.ListaEESSPrecio || []) {
      const a = num(e['Precio Gasolina 95 E5']), b = num(e['Precio Gasoleo A']);
      if (a > 0.5) g.push(a);
      if (b > 0.5) d.push(b);
    }
    if (g.length < 1000) throw new Error('Respuesta incompleta del Ministerio');
    const [dd, mm, yy] = String(j.Fecha || '').split(' ')[0].split('/');
    const asOf = yy ? `${yy}-${mm}-${dd}` : today();
    const detail = `Media de ${g.length} estaciones`;
    return [{ key: 'p_es_gas', value: avg(g), asOf, detail }, { key: 'p_es_dsl', value: avg(d), asOf, detail }];
  },
};

/**
 * Reino Unido: feeds abiertos de precios de los minoristas (formato CMA).
 * Se usan los que respondan; cada feed lista estaciones con E10 y B7 en peniques.
 */
const UK_FEEDS = [
  ['Asda', 'https://storelocator.asda.com/fuel_prices_data.json'],
  ['Sainsbury’s', 'https://api.sainsburys.co.uk/v1/exports/latest/fuel_prices_data.json'],
  ['Morrisons', 'https://www.morrisons.com/fuel-prices/fuel.json'],
  ['Esso', 'https://fuelprices.esso.co.uk/latestdata.json'],
];
export const fuelUK = {
  id: 'fuel-uk-feeds', priority: 3,
  source: 'Datos abiertos de precios de gasolineras británicas', url: 'https://www.gov.uk/guidance/access-fuel-price-data',
  async fetch() {
    const e10 = [], b7 = [], used = [];
    const results = await Promise.allSettled(UK_FEEDS.map(([, u]) => getJson(u, { timeout: 15000 })));
    results.forEach((r, i) => {
      if (r.status !== 'fulfilled' || !Array.isArray(r.value?.stations)) return;
      let n = 0;
      for (const s of r.value.stations) {
        const p = s.prices || {};
        // Algunos feeds publican en libras y otros en peniques.
        const norm = (x) => (x > 20 ? x / 100 : x);
        if (p.E10 > 0) { e10.push(norm(p.E10)); n++; }
        if (p.B7 > 0) b7.push(norm(p.B7));
      }
      if (n) used.push(`${UK_FEEDS[i][0]} (${n})`);
    });
    if (e10.length < 100 || b7.length < 100) throw new Error('Ningún feed británico respondió');
    const detail = 'Gasolineras de: ' + used.join(', ');
    return [{ key: 'p_uk_gas', value: avg(e10), asOf: today(), detail }, { key: 'p_uk_dsl', value: avg(b7), asOf: today(), detail }];
  },
};

/** Alemania en tiempo real con Tankerkönig (necesita clave gratuita: TANKERKOENIG_API_KEY). */
const DE_CITIES = [[48.14, 11.58], [52.52, 13.40], [53.55, 9.99], [50.11, 8.68], [50.94, 6.96], [48.78, 9.18]];
export function fuelDE(apiKey) {
  return {
    id: 'fuel-de-tankerkoenig', priority: 3,
    source: 'Tankerkönig (MTS-K, Bundeskartellamt)', url: 'https://creativecommons.tankerkoenig.de/',
    async fetch() {
      if (!apiKey) throw new Error('Sin TANKERKOENIG_API_KEY');
      const e5 = [], dsl = [];
      for (const [lat, lng] of DE_CITIES) {
        const j = await getJson(`https://creativecommons.tankerkoenig.de/json/list.php?lat=${lat}&lng=${lng}&rad=10&sort=dist&type=all&apikey=${apiKey}`);
        for (const s of j.stations || []) {
          if (s.isOpen && s.e5 > 0.5) e5.push(s.e5);
          if (s.isOpen && s.diesel > 0.5) dsl.push(s.diesel);
        }
      }
      if (e5.length < 20) throw new Error('Pocas estaciones abiertas');
      const detail = `Media de ${e5.length} estaciones en 6 ciudades`;
      return [{ key: 'p_de_gas', value: avg(e5), asOf: today(), detail }, { key: 'p_de_dsl', value: avg(dsl), asOf: today(), detail }];
    },
  };
}

/** Boletín Petrolero semanal de la UE (vía prix-carburant.eu): respaldo para Alemania, Francia y España. */
export const fuelEU = {
  id: 'fuel-eu-bulletin', priority: 2,
  source: 'Boletín Petrolero de la UE vía prix-carburant.eu', url: 'https://prix-carburant.eu/es/precios-carburante-europa/',
  async fetch() {
    const html = await getText('https://prix-carburant.eu/es/precios-carburante-europa/');
    const m = html.match(/rawDatasets\s*=\s*(\[[\s\S]*?\]);/);
    if (!m) throw new Error('No encuentro los datos en la página');
    const sets = JSON.parse(m[1]);
    const last = (cc, fuel) => {
      const s = sets.find((x) => x.country_code === cc && x.fuel === fuel);
      const v = s && s.data.filter((x) => x != null);
      return v && v.length ? v[v.length - 1] : null;
    };
    // El boletín lleva fecha del lunes y se publica unos días después: el lunes de hace al menos 3 días.
    const d0 = new Date(Date.now() - 3 * 86400e3);
    d0.setUTCDate(d0.getUTCDate() - ((d0.getUTCDay() + 6) % 7));
    const asOf = d0.toISOString().slice(0, 10), detail = 'Boletín semanal (precio medio con impuestos)';
    const out = [];
    for (const cc of ['de', 'fr', 'es']) {
      const g = last(cc, 'SP95'), d = last(cc, 'Gazole');
      if (g) out.push({ key: `p_${cc}_gas`, value: g, asOf, detail });
      if (d) out.push({ key: `p_${cc}_dsl`, value: d, asOf, detail });
    }
    if (!out.length) throw new Error('Datos vacíos');
    return out;
  },
};

/** Límites razonables: descartan respuestas corruptas antes de guardarlas. */
export const BOUNDS = {
  fx: [0.9, 1.6],
  p_uk_gas: [0.9, 3], p_uk_dsl: [0.9, 3],
  p_fr_gas: [1, 3.5], p_fr_dsl: [1, 3.5], p_de_gas: [1, 3.5], p_de_dsl: [1, 3.5], p_es_gas: [0.8, 3], p_es_dsl: [0.8, 3],
};

export function allProviders(config) {
  return [fx, fuelFR, fuelES, fuelUK, fuelDE(config.tankerkoenigKey), fuelEU];
}

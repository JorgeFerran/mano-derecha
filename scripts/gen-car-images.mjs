/**
 * Busca una foto con licencia libre de cada modelo en Wikipedia / Wikimedia Commons
 * y genera public/js/data/car-images.js con la URL, el autor y la licencia.
 *
 *   node scripts/gen-car-images.mjs            # todos los modelos
 *   node scripts/gen-car-images.mjs mgb mx5    # solo algunos (se mezclan con lo ya generado)
 *
 * Para un modelo concreto se puede fijar el artículo en TITLES (título exacto de en.wikipedia).
 * Solo se aceptan licencias libres (CC0, dominio público, CC BY y CC BY-SA).
 */
import { writeFileSync, existsSync } from 'node:fs';
import { MODELS } from '../public/js/data/models.js';

const OUT = new URL('../public/js/data/car-images.js', import.meta.url);
const UA = { 'User-Agent': 'ManoDerecha/2.0 (car import planner; image credits generator)' };

/** Artículo exacto cuando la búsqueda no acierta. */
export const TITLES = {
  mgb: 'MG MGB', midget: 'MG Midget', mgf: 'MG F / MG TF', mgzs: 'MG ZS EV', mg4: 'MG4 EV', mghs: 'MG HS',
  minicl: 'Mini', mini: 'Mini Hatch', etype: 'Jaguar E-Type', xjs: 'Jaguar XJS', tr6: 'Triumph TR6', spitfire: 'Triumph Spitfire',
  beetle: 'Volkswagen Beetle', escort: 'Ford Escort RS2000', volvo240: 'Volvo 200 Series', alfaspider: 'Alfa Romeo Spider',
  mx5: 'Mazda MX-5', golf: 'Volkswagen Golf Mk7', golf7: 'Volkswagen Golf Mk7', golfr: 'Volkswagen Golf Mk7', p911: 'Porsche 997',
  p991: 'Porsche 991', boxster: 'Porsche Boxster/Cayman (987)', cayman981: 'Porsche Boxster/Cayman (981)', m3: 'BMW M3', z4: 'BMW Z4 (E89)',
  bmw3: 'BMW 3 Series (F30)', bmw1: 'BMW 1 Series (F20)', bmw5: 'BMW 5 Series (G30)', bmwx3: 'BMW X3', bmwx5: 'BMW X5 (G05)', bmwi3: 'BMW i3',
  bmwm2: 'BMW M2', z3: 'BMW Z3', tt: 'Audi TT', a4: 'Audi A4 (B8)', a3: 'Audi A3', rs3: 'Audi RS 3', a6: 'Audi A6', q3: 'Audi Q3', q5: 'Audi Q5',
  cclass: 'Mercedes-Benz C-Class (W204)', slk: 'Mercedes-Benz SLK-Class', aclass: 'Mercedes-Benz A-Class', eclass: 'Mercedes-Benz E-Class (W213)',
  glc: 'Mercedes-Benz GLC-Class', gclass: 'Mercedes-Benz G-Class', slr230: 'Mercedes-Benz SL-Class (R230)', sprinter: 'Mercedes-Benz Sprinter',
  defender: 'Land Rover Defender', def2020: 'Land Rover Defender (L663)', discovery: 'Land Rover Discovery', rrs: 'Range Rover Sport',
  evoque: 'Range Rover Evoque', discosport: 'Land Rover Discovery Sport', rrl405: 'Range Rover (L405)',
  ftype: 'Jaguar F-Type', jagxf: 'Jaguar XF', jagxe: 'Jaguar XE', fpace: 'Jaguar F-Pace', lotus: 'Lotus Elise', exige: 'Lotus Exige',
  qashqai: 'Nissan Qashqai', z370: 'Nissan 370Z', gtr: 'Nissan GT-R', juke: 'Nissan Juke', navara: 'Nissan Navara', leaf: 'Nissan Leaf',
  focus: 'Ford Focus (third generation)', focusrs: 'Ford Focus RS', fiestast: 'Ford Fiesta ST', fiesta: 'Ford Fiesta (seventh generation)',
  mustang: 'Ford Mustang (sixth generation)', kuga: 'Ford Kuga', puma: 'Ford Puma (crossover)', ranger: 'Ford Ranger', transitc: 'Ford Transit Custom',
  civic: 'Honda Civic Type R', civicfk8: 'Honda Civic Type R', s2000: 'Honda S2000', jazz: 'Honda Fit', crv: 'Honda CR-V',
  gt86: 'Toyota 86', supra: 'Toyota GR Supra', mr2: 'Toyota MR2', celica: 'Toyota Celica', rav4: 'Toyota RAV4', chr: 'Toyota C-HR',
  aygo: 'Toyota Aygo', lc: 'Toyota Land Cruiser Prado', hilux: 'Toyota Hilux', prius: 'Toyota Prius', corolla: 'Toyota Corolla (E210)', yaris: 'Toyota Yaris (XP210)',
  sti: 'Subaru Impreza WRX STI', brz: 'Subaru BRZ', forester: 'Subaru Forester', evo: 'Mitsubishi Lancer Evolution', outlander: 'Mitsubishi Outlander',
  l200: 'Mitsubishi Triton', rx8: 'Mazda RX-8', rx7: 'Mazda RX-7', mazda3: 'Mazda3', cx5: 'Mazda CX-5',
  polo: 'Volkswagen Polo GTI', passat: 'Volkswagen Passat (B8)', tiguan: 'Volkswagen Tiguan', transporter: 'Volkswagen Transporter (T6)',
  upgti: 'Volkswagen Up', id3: 'Volkswagen ID.3', scirocco: 'Volkswagen Scirocco', octavia: 'Škoda Octavia', superb: 'Škoda Superb',
  kodiaq: 'Škoda Kodiaq', enyaq: 'Škoda Enyaq', fabia: 'Škoda Fabia', leon: 'SEAT León', formentor: 'Cupra Formentor', born: 'Cupra Born',
  ibiza: 'SEAT Ibiza', ateca: 'SEAT Ateca', i30n: 'Hyundai i30 N', tucson: 'Hyundai Tucson', kona: 'Hyundai Kona', ioniq5: 'Hyundai Ioniq 5',
  sportage: 'Kia Sportage', niro: 'Kia Niro', ev6: 'Kia EV6', ceed: "Kia Cee'd", picanto: 'Kia Picanto', model3: 'Tesla Model 3',
  modely: 'Tesla Model Y', models: 'Tesla Model S', polestar2: 'Polestar 2', xc90: 'Volvo XC90', xc60: 'Volvo XC60', v40: 'Volvo V40',
  clio: 'Renault Clio', zoe: 'Renault Zoe', meganers: 'Renault Mégane R.S.', captur: 'Renault Captur', alpinea110: 'Alpine A110 (2017)',
  p208: 'Peugeot 208', p308: 'Peugeot 308', p3008: 'Peugeot 3008', berlingo: 'Citroën Berlingo', c3: 'Citroën C3', corsa: 'Opel Corsa',
  astra: 'Opel Astra', mokka: 'Opel Mokka', duster: 'Dacia Duster', sandero: 'Dacia Sandero', f500: 'Fiat 500 (2007)', abarth595: 'Abarth 595',
  panda: 'Fiat Panda', giulia: 'Alfa Romeo Giulia (952)', stelvio: 'Alfa Romeo Stelvio', alfa4c: 'Alfa Romeo 4C', wrangler: 'Jeep Wrangler',
  renegade: 'Jeep Renegade', smart: 'Smart Fortwo', countryman: 'Mini Countryman', minise: 'Mini Electric', ghibli: 'Maserati Ghibli',
  f430: 'Ferrari 458', vantage: 'Aston Martin V8 Vantage (2005)', contgt: 'Bentley Continental GT', morgan: 'Morgan Plus 4', caterham: 'Caterham Seven',
  cayenne: 'Porsche Cayenne', macan: 'Porsche Macan', taycan: 'Porsche Taycan',
};

/** Búsqueda en Commons para la generación exacta del modelo (manda sobre TITLES). */
export const SEARCH = {
  golf: 'Volkswagen Golf GTI Mk7', golfr: 'Volkswagen Golf R Mk7', mini: 'Mini Cooper S R56', qashqai: 'Nissan Qashqai J11',
  civic: 'Honda Civic Type R FN2', civicfk8: 'Honda Civic Type R FK8', sti: 'Subaru Impreza WRX STI hatchback 2010', m3: 'BMW M3 E46 coupe',
  tt: 'Audi TT 8J coupe', a4: 'Audi A4 B8 Avant', slk: 'Mercedes-Benz SLK R171', discovery: 'Land Rover Discovery 4', rrs: 'Range Rover Sport L320',
  lc: 'Toyota Land Cruiser J150', prius: 'Toyota Prius XW50', fiestast: 'Ford Fiesta ST Mk7', polo: 'Volkswagen Polo GTI AW', octavia: 'Skoda Octavia vRS III',
  leon: 'SEAT Leon Cupra 5F', i30n: 'Hyundai i30 N', leaf: 'Nissan Leaf ZE1', mgzs: 'MG ZS EV 2020', mghs: 'MG HS 2021', cayenne: 'Porsche Cayenne 92A',
  bmwx3: 'BMW X3 G01', bmwi3: 'BMW i3 I01', bmwm2: 'BMW M2 F87', a3: 'Audi A3 8V Sportback', rs3: 'Audi RS3 8V', q5: 'Audi Q5 FY', a6: 'Audi A6 C8',
  tiguan: 'Volkswagen Tiguan II', upgti: 'Volkswagen up! GTI', focusrs: 'Ford Focus RS Mk3', brz: 'Subaru BRZ', outlander: 'Mitsubishi Outlander PHEV',
  superb: 'Skoda Superb III', kodiaq: 'Skoda Kodiaq 2017', kona: 'Hyundai Kona Electric 2019', abarth595: 'Abarth 595', c3: 'Citroen C3 III',
  astra: 'Opel Astra K', swift: 'Suzuki Swift Sport ZC33S', lexusrx: 'Lexus RX 450h AL20', crv: 'Honda CR-V 2015', mr2: 'Toyota MR2 Roadster W30',
  celica: 'Toyota Celica T230', escort: 'Ford Escort RS2000 Mk2', v40: 'Volvo V40 2013', meganers: 'Renault Megane RS Trophy', ghibli: 'Maserati Ghibli M157',
  giulia: 'Alfa Romeo Giulia Quadrifoglio',
};

const FREE =/^(CC0|Public domain|PD|CC BY(-SA)? \d(\.\d)?( [a-z]{2,})?|CC BY(-SA)?)$/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
async function api(host, params) {
  const u = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params });
  // Wikimedia limita a los clientes sin contacto: vamos despacio y, si responde 429, esperamos lo que pida.
  for (let i = 0; i < 6; i++) {
    await sleep(2500);
    try {
      const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(40000) });
      if (r.ok) return r.json();
      if (r.status === 429) { const wait = (Number(r.headers.get('retry-after')) || 60) * 1000; console.log('Wikimedia pide esperar', wait / 1000, 's'); await sleep(wait); }
    } catch { /* se reintenta */ }
  }
  throw new Error('Wikipedia no responde: ' + u);
}

/** Imagen principal libre de un artículo (o del primer resultado de búsqueda). */
async function pageImage(m) {
  const title = TITLES[m.id];
  const q = title ? { titles: title, redirects: '1' } : { generator: 'search', gsrsearch: m.make.split(' / ')[0] + ' ' + m.name.split(/[/(]/)[0], gsrlimit: '1' };
  const j = await api('en.wikipedia.org', { action: 'query', prop: 'pageimages', piprop: 'name', pilicense: 'free', ...q });
  const p = (j.query?.pages || []).find((x) => x.pageimage);
  return p ? { file: p.pageimage, page: p.title } : null;
}

async function fileInfo(files) {
  const j = await api('commons.wikimedia.org', { action: 'query', titles: files.map((f) => 'File:' + f).join('|'), prop: 'imageinfo', iiprop: 'url|extmetadata', iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl', iiurlwidth: '960' });
  const out = {};
  for (const p of j.query?.pages || []) {
    const ii = p.imageinfo?.[0]; if (!ii) continue;
    const md = ii.extmetadata || {};
    out[p.title.replace(/^File:/, '').replace(/ /g, '_')] = {
      src: (ii.thumburl || ii.url).replace(/\?utm_.*$/, '').replace('https://thumb.wikimedia.org/', 'https://upload.wikimedia.org/'), w: ii.thumbwidth, h: ii.thumbheight, href: ii.descriptionurl,
      author: strip(md.Artist?.value).slice(0, 120) || 'Autor desconocido', license: strip(md.LicenseShortName?.value), licenseUrl: md.LicenseUrl?.value || '',
    };
  }
  return out;
}

const only = process.argv.slice(2);
let prev = {};
if (only.length && existsSync(OUT)) prev = (await import(OUT.href + '?' + Date.now())).CAR_IMAGES;
const found = {}, miss = [];
const todo = MODELS.filter((m) => !only.length || only.includes(m.id));
// Los que tienen título fijo se piden de 40 en 40; el resto, uno a uno con búsqueda.
const titled = todo.filter((m) => TITLES[m.id]);
for (let i = 0; i < titled.length; i += 40) {
  const chunk = titled.slice(i, i + 40);
  const j = await api('en.wikipedia.org', { action: 'query', prop: 'pageimages', piprop: 'name', pilicense: 'free', pilimit: '50', redirects: '1', titles: [...new Set(chunk.map((m) => TITLES[m.id]))].join('|') });
  const alias = {};
  for (const n of [...(j.query?.normalized || []), ...(j.query?.redirects || [])]) alias[n.from] = n.to;
  const byTitle = Object.fromEntries((j.query?.pages || []).map((p) => [p.title, p]));
  for (const m of chunk) {
    let t = TITLES[m.id]; for (let k = 0; k < 3 && alias[t]; k++) t = alias[t];
    const p = byTitle[t];
    if (p?.pageimage) found[m.id] = { file: p.pageimage, page: p.title }; else miss.push(m.id + (p?.missing ? ' (no existe ' + TITLES[m.id] + ')' : ''));
  }
  console.log('títulos', Math.min(i + 40, titled.length), '/', titled.length);
  await sleep(300);
}
for (const m of todo.filter((x) => !TITLES[x.id] && !SEARCH[x.id])) {
  try { const r = await pageImage(m); if (r) found[m.id] = r; else miss.push(m.id); } catch (e) { miss.push(m.id + ' (' + e.message + ')'); }
  await sleep(150);
}
// Generación concreta: la foto de Wikipedia suele ser la del modelo actual, así que se busca en Commons.
const GOOD = /front|vorne|frontansicht|_f_|_–_f|three|quarter|left|right|izquierd|derech/i, BAD = /interior|innen|engine|motor[^a-z]|rear|heck|cockpit|dashboard|wheel|badge|logo|detail|\.(svg|gif|tif)$/i;
for (const m of todo.filter((x) => SEARCH[x.id])) {
  try {
    const j = await api('commons.wikimedia.org', { action: 'query', list: 'search', srnamespace: '6', srlimit: '8', srsearch: SEARCH[m.id] + ' filetype:bitmap' });
    const hits = (j.query?.search || []).map((x) => x.title.replace(/^File:/, '')).filter((t) => !BAD.test(t));
    const pick = hits.find((t) => GOOD.test(t)) || hits[0];
    if (pick) found[m.id] = { file: pick.replace(/ /g, '_'), page: 'Wikimedia Commons' }; else miss.push(m.id + ' (sin resultados en Commons)');
  } catch (e) { miss.push(m.id + ' (' + e.message + ')'); }
}
const files = [...new Set(Object.values(found).map((x) => x.file))];
const info = {};
for (let i = 0; i < files.length; i += 40) { Object.assign(info, await fileInfo(files.slice(i, i + 40))); console.log("fotos", Math.min(i + 40, files.length), "/", files.length); await sleep(250); }

const res = { ...prev };
for (const [id, f] of Object.entries(found)) {
  const i = info[f.file.replace(/ /g, '_')];
  if (!i || !i.src) { miss.push(id + ' (sin datos del archivo)'); continue; }
  if (!FREE.test(i.license)) { miss.push(id + ' (licencia ' + i.license + ')'); continue; }
  res[id] = { ...i, page: f.page };
}
const body = `/**
 * Fotos de referencia de cada modelo (Wikimedia Commons, licencias libres).
 * Generado con scripts/gen-car-images.mjs: no editar a mano.
 * Cada foto se muestra con su autor y licencia, como piden las licencias Creative Commons.
 */
export const CAR_IMAGES = ${JSON.stringify(res, null, 1)};
`;
writeFileSync(OUT, body);
console.log(Object.keys(res).length, 'fotos;', miss.length, 'sin foto:', miss.join(', '));

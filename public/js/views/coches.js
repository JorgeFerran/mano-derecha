/** Pestaña Coches: matrícula británica, fichas con logos, favoritos y comparador. */
import { state, readInp, CMP_MAX, curEstimate, curPrice } from '../state.js';
import { esc, $, ic, eur, brandLogo, fmtDate, carPhoto, carThumb } from '../util.js';
import { MODELS, CATS, ORIGIN_NAME } from '../data/models.js';
import { MARKETS, MARKET_GROUPS, searchText } from '../data/markets.js';
import { analyseKm } from '../engine/esplate.js';
import { CHECK_UK, CHECK_DE } from '../data/guide.js';
import { SPAIN } from '../data/places.js';
import { findModel, findVariant, energyType, getAssumptions, compareCars } from '../engine/plan.js';
import { thisYear, todayDate, fmtDay } from '../engine/dates.js';

const FUEL_NAME = { gas: 'Gasolina', dsl: 'Diésel', ev: 'Eléctrico' };
export const MAKES = [...new Set(MODELS.map((m) => m.make))].sort((a, b) => a.localeCompare(b, 'es'));

/* ---------- consulta de matrícula ---------- */
function kmChart(tests) {
  const pts = tests.filter((t) => t.km != null).slice().reverse();
  if (pts.length < 2) return '';
  const W = 600, H = 150, P = 28;
  const t0 = new Date(pts[0].date).getTime(), t1 = new Date(pts[pts.length - 1].date).getTime();
  const kMax = Math.max(...pts.map((p) => p.km)) * 1.08;
  const x = (d) => P + (new Date(d).getTime() - t0) / Math.max(1, t1 - t0) * (W - 2 * P);
  const y = (k) => H - P - k / kMax * (H - 2 * P);
  let path = '', marks = '';
  pts.forEach((p, i) => {
    path += (i ? 'L' : 'M') + x(p.date).toFixed(1) + ' ' + y(p.km).toFixed(1);
    const down = i > 0 && p.km + 500 < pts[i - 1].km;
    marks += '<circle cx="' + x(p.date).toFixed(1) + '" cy="' + y(p.km).toFixed(1) + '" r="' + (down ? 7 : 4) + '" class="' + (down ? 'kmbad' : (p.result === 'FAILED' ? 'kmfail' : 'kmok')) + '"><title>' + esc(fmtDate(p.date) + ': ' + p.km.toLocaleString('es-ES') + ' km' + (down ? ' (baja)' : '')) + '</title></circle>';
  });
  const years = [...new Set(pts.map((p) => p.date.slice(0, 4)))];
  const labels = years.map((yy) => '<text x="' + x(yy + '-01-01').toFixed(1) + '" y="' + (H - 8) + '" class="kmlbl">' + yy + '</text>').filter((_, i) => years.length < 9 || i % 2 === 0).join('');
  return '<svg class="kmchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Kilómetros en cada MOT"><line x1="' + P + '" x2="' + (W - P) + '" y1="' + (H - P) + '" y2="' + (H - P) + '" class="kmaxis"/>' +
    '<text x="' + P + '" y="14" class="kmlbl">' + Math.round(kMax / 1.08).toLocaleString('es-ES') + ' km</text><path d="' + path + '" class="kmline"/>' + marks + labels + '</svg>';
}

const RES = { PASSED: ['ok', 'Aprobado'], FAILED: ['bad', 'Suspendido'] };
const DEF = { ADVISORY: 'Aviso', MINOR: 'Leve', MAJOR: 'Grave', DANGEROUS: 'Peligroso', FAIL: 'Fallo', PRS: 'Reparado en el acto', 'USER ENTERED': 'Anotado' };

function vehicleReport(d) {
  const v = d.vehicle, mot = d.mot;
  let h = '<div class="vrep">';
  h += '<div class="row" style="justify-content:space-between"><div class="row">' + (d.match ? brandLogo(findModel(d.match.modelId).make, 44) : '') + '<span class="ukplate">' + esc(v.reg.length === 7 ? v.reg.slice(0, 4) + ' ' + v.reg.slice(4) : v.reg) + '</span><div><b class="d" style="font-size:1.6rem">' + esc((v.make + ' ' + (v.model || '')).trim()) + '</b><div class="muted small">' + esc([v.colour, v.fuelRaw, v.year].filter(Boolean).join(' · ')) + '</div></div></div>' +
    (d.demo ? '<span class="badge mine">Ejemplo con datos inventados</span>' : '<span class="badge live">Datos oficiales ' + [d.sources.dvla && 'DVLA', d.sources.mot && 'DVSA'].filter(Boolean).join(' + ') + '</span>') + '</div>';
  const spec = (k, val) => '<div class="spec"><div class="k">' + k + '</div><div class="v">' + val + '</div></div>';
  h += '<div class="specs">' +
    spec('CO₂', v.co2 != null ? '<span class="num">' + v.co2 + ' g/km</span>' : '<span class="muted">sin dato</span>') +
    spec('Motor', v.engineCc ? '<span class="num">' + v.engineCc + ' cc</span>' : '—') +
    spec('1.ª matrícula', esc(v.firstReg ? fmtDate(v.firstReg.length === 7 ? v.firstReg + '-01' : v.firstReg) : '—')) +
    spec('Norma', esc(v.euroStatus || '—')) +
    spec('MOT', v.motStatus ? esc(v.motStatus === 'Valid' ? 'En vigor' : v.motStatus === 'Not valid' ? 'Caducado' : v.motStatus) + (v.motExpiry ? ' hasta ' + esc(fmtDate(v.motExpiry)) : '') : (mot?.lastExpiry ? 'Hasta ' + esc(fmtDate(mot.lastExpiry)) : '—')) +
    spec('Impuesto UK', esc(v.taxStatus === 'Taxed' ? 'Pagado' : v.taxStatus === 'SORN' ? 'De baja (SORN)' : v.taxStatus === 'Untaxed' ? 'Sin pagar' : (v.taxStatus || '—'))) +
    (v.recall != null ? spec('Llamadas a revisión', v.recall ? '<b style="color:var(--bad)">Pendiente</b>' : 'Ninguna pendiente') : '') +
    (mot?.lastKm != null ? spec('Último km', '<span class="num">' + mot.lastKm.toLocaleString('es-ES') + '</span>') : '') + '</div>';
  if (v.markedForExport) h += '<div class="warn mid"><b>Marcado para exportar</b><span>La DVLA ya lo tiene como exportado. Pide al vendedor que te explique por qué.</span></div>';
  if (d.match) {
    h += '<div class="good row" style="justify-content:space-between"><span>Lo reconocemos como <b>' + esc(d.match.label) + '</b>' + (v.co2 != null ? ' con ' + v.co2 + ' g/km de CO₂' : '') + '.</span>' +
      '<button type="button" class="btn ghost" data-go="vuse"><span>Usar estos datos en el cálculo ' + ic('arrow', 16) + '</span></button></div>';
  } else h += '<p class="muted small">Este modelo no está en nuestras fichas, pero puedes usar su CO₂ y su año en “Ajustes” del cálculo.</p>';
  if (mot) {
    const lv = { ok: ['warn ok', 'Historial sin señales raras'], mid: ['warn mid', 'Revisa estos puntos'], bad: ['warn bad', 'Ojo con este coche'] }[mot.level];
    h += '<h3 class="d" style="font-size:1.4rem;margin-top:6px">Historial de ITV británica (MOT)</h3>';
    h += '<div class="tele"><div><div class="k">MOT pasados</div><div class="v">' + mot.tests.length + '</div><div class="s">' + mot.fails + ' suspendidos</div></div><div><div class="k">Km al año</div><div class="v">' + (mot.kmYear != null ? mot.kmYear.toLocaleString('es-ES') : '—') + '</div></div><div><div class="k">Avisos de óxido</div><div class="v">' + mot.rust + '</div></div><div><div class="k">Peligrosos</div><div class="v">' + mot.dangerous + '</div></div></div>';
    if (!mot.flags.length) h += '<div class="' + lv[0] + '"><b>' + lv[1] + '</b><span>Los kilómetros suben de forma coherente y no hay avisos graves. Aun así, haz la inspección.</span></div>';
    else h += '<div class="warns">' + mot.flags.map((f) => '<div class="warn ' + f[0] + '"><b>' + esc(f[1]) + '</b><span>' + esc(f[2]) + '</span></div>').join('') + '</div>';
    h += '<div class="card">' + kmChart(mot.tests) + '<p class="hint">Kilómetros que marcaba en cada MOT. Un punto rojo grande indica que bajaron respecto al anterior.</p></div>';
    h += '<details class="fold"><summary>Ver los ' + mot.tests.length + ' MOT<span class="sm">fallos y avisos en inglés, tal como los publica la DVSA</span></summary><div class="in"><div class="tw"><table class="dat"><thead><tr><th>Fecha</th><th>Resultado</th><th class="r">Km</th><th>Defectos y avisos</th></tr></thead><tbody>' +
      mot.tests.map((t) => { const r = RES[t.result] || ['', t.result]; return '<tr><td>' + esc(fmtDate(t.date)) + '</td><td><span class="cat ' + (r[0] === 'ok' ? 'ele' : 'ox') + '">' + esc(r[1]) + '</span></td><td class="r">' + (t.km != null ? t.km.toLocaleString('es-ES') : '—') + '</td><td class="small">' +
        (t.defects.length ? t.defects.map((x) => '<b>' + esc(DEF[x.type] || x.type) + ':</b> ' + esc(x.text)).join('<br>') : '<span class="muted">Nada</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></div></details>';
  } else if (!d.demo) h += '<p class="muted small">Sin historial de MOT (no configurado o el coche tiene menos de 3 años).</p>';
  return h + '</div>';
}

function plateTabs() {
  const t = (k, label) => '<button type="button" class="chip" data-go="plate-' + k + '" aria-pressed="' + (state.plateCo === k) + '">' + label + '</button>';
  return '<div class="row" role="group" aria-label="País de la matrícula">' + t('uk', 'Matrícula británica') + t('es', 'Matrícula española') + '</div>';
}

function plateCard() {
  if (state.plateCo === 'es') return esPlateCard();
  return '<div class="card">' + plateTabs() + '<div class="row" style="justify-content:space-between"><div><h2 class="d" style="font-size:1.8rem">' + ic('search', 22) + ' Comprueba un coche británico</h2><p class="muted small">Con la matrícula sacamos los datos oficiales (CO₂, año, MOT) y el historial de kilómetros para detectar manipulaciones.</p></div></div>' +
    '<form data-form="vehicle" class="row" novalidate><div class="field" style="flex:1;min-width:180px"><label for="vreg">Matrícula británica</label><input id="vreg" name="reg" class="ukplate-in" autocomplete="off" spellcheck="false" maxlength="10" placeholder="AB12 CDE" value="' + esc(state.vReg) + '"></div>' +
    '<button type="submit" class="btn" style="align-self:end"' + (state.vBusy ? ' disabled' : '') + '><span>' + (state.vBusy ? 'Consultando…' : 'Consultar') + '</span></button></form>' +
    '<p class="hint">¿Solo quieres verlo? Prueba con <button type="button" class="lnkbtn" data-go="vdemo">MD15 DEM</button> (coche de ejemplo).</p>' +
    (state.vErr ? '<div class="warn bad" role="alert"><b>No se pudo</b><span>' + esc(state.vErr) + '</span></div>' : '') +
    (state.vData ? vehicleReport(state.vData) : '') + '</div>';
}

/* ---------- comparador ---------- */
function comparator() {
  const list = state.cmp;
  let h = '<div class="sec" id="cmp"><h3 class="d">' + ic('scale', 22) + ' Comparador (' + list.length + ' de ' + CMP_MAX + ')</h3>';
  if (!list.length) return h + '<div class="empty">Añade hasta ' + CMP_MAX + ' coches con “Añadir al comparador” en su ficha y verás el coste total de cada uno con tu mismo viaje.</div></div>';
  const base = readInp(), A = getAssumptions(state.ov, state.base);
  let rows;
  try { rows = compareCars(base, list, A, todayDate()); } catch { rows = []; }
  const best = rows.length ? rows.reduce((a, b) => (b.total < a.total ? b : a)) : null;
  h += '<p class="muted small">Con tu viaje: hasta ' + esc(SPAIN[state.city]?.name || '') + ' · recogida ' + esc(fmtDay(base.date)) + '. Cambia ciudad y fecha en la pestaña Viaje.</p>';
  h += '<div class="cmpgrid">' + rows.map((r, i) => {
    const e = r.entry, cur = e.country === 'uk' ? '£' : '€';
    return '<div class="cmpcol' + (r === best && rows.length > 1 ? ' win' : '') + '">' +
      '<div class="row" style="gap:10px">' + brandLogo(r.m.make, 40) + '<div><b class="d" style="font-size:1.3rem">' + esc(r.m.name) + '</b><div class="muted small">' + esc(r.m.make + ' · ' + r.v.label.split(' (')[0]) + '</div></div></div>' +
      '<div class="cmpin"><label>Compra en<select data-cmp="' + i + '" data-k="country"><option value="uk"' + (e.country === 'uk' ? ' selected' : '') + '>Reino Unido</option><option value="de"' + (e.country === 'de' ? ' selected' : '') + '>Alemania</option></select></label>' +
      '<label>Precio (' + cur + ')<input type="number" step="any" data-cmp="' + i + '" data-k="price" value="' + e.price + '"></label><label>Año<input type="number" step="1" data-cmp="' + i + '" data-k="year" value="' + e.year + '"></label></div>' +
      '<div class="cmptot"><span class="muted small">Coste final</span><span class="tt num">' + eur(r.total) + '</span>' + (r === best && rows.length > 1 ? '<span class="badge live">El más barato</span>' : (best ? '<span class="small muted">+' + eur(r.total - best.total) + '</span>' : '')) + '</div>' +
      '<table class="dat small"><tbody><tr><td>Coche</td><td class="r">' + eur(r.priceEUR) + '</td></tr><tr><td>Impuestos</td><td class="r">' + eur(r.taxes) + '</td></tr><tr><td>Matriculación</td><td class="r">' + (r.rate * 100).toFixed(2).replace('.', ',') + ' %</td></tr><tr><td>Viaje (' + esc(r.plan.name) + ')</td><td class="r">' + eur(r.travel) + '</td></tr><tr><td>Tasas</td><td class="r">' + eur(r.fees) + '</td></tr></tbody></table>' +
      (r.warns.length ? '<div class="warn bad small"><b>Ojo</b><span>' + esc(r.warns.join(' · ')) + '</span></div>' : '') +
      '<div class="row"><button type="button" class="lnkbtn" data-cmp-use="' + i + '">Ver su viaje</button><button type="button" class="lnkbtn" data-cmp-del="' + i + '">Quitar</button></div></div>';
  }).join('') + '</div></div>';
  return h;
}

export function renderCoches() {
  const q = state.q.trim().toLowerCase();
  const fav = new Set(state.favorites);
  const list = MODELS.filter((m) => (!q || (m.make + ' ' + m.name).toLowerCase().includes(q)) && (!state.onlyFavs || fav.has(m.id)) && (!state.brand || m.make === state.brand));
  const m = findModel(state.modelId), v = findVariant(m, state.variantId), rl = ['', 'Bajo', 'Medio', 'Alto'][m.rust];
  const chk = state.country === 'uk' ? CHECK_UK : CHECK_DE;
  const isFav = fav.has(m.id), inCmp = state.cmp.some((c) => c.modelId === m.id && c.variantId === v.id);
  let h = '<div><h1 class="title d">Elige tu <em>coche</em></h1><p class="lead">' + MODELS.length + ' modelos de ' + MAKES.length + ' marcas con ficha rápida, comprobación por matrícula y comparador.</p></div>';
  h += plateCard();
  h += '<div class="brands" role="group" aria-label="Filtrar por marca"><button type="button" class="brand" data-brand="" aria-pressed="' + !state.brand + '"><span class="blogo mono" style="width:30px;height:30px">' + MODELS.length + '</span>Todas</button>' +
    MAKES.map((mk) => '<button type="button" class="brand" data-brand="' + esc(mk) + '" aria-pressed="' + (state.brand === mk) + '">' + brandLogo(mk, 30) + esc(mk) + ' <small>' + MODELS.filter((x) => x.make === mk).length + '</small></button>').join('') + '</div>';
  h += '<div class="row"><div class="searchrow" style="flex:1"><label class="hint" for="q">Buscar</label><input type="search" id="q" placeholder="Marca o modelo: Mazda, Golf, Tesla…" value="' + esc(state.q) + '"></div>' +
    (state.user ? '<button type="button" class="chip" data-go="onlyfavs" aria-pressed="' + state.onlyFavs + '">' + ic('star', 14, state.onlyFavs) + ' Solo favoritos (' + state.favorites.length + ')</button>' : '') + '</div>';
  h += '<div class="models">' + (list.length ? list.map((x) => '<button type="button" class="mcard" data-model="' + x.id + '" aria-pressed="' + (x.id === state.modelId) + '">' + carThumb(x) + '<span class="make">' + esc(x.make) + (fav.has(x.id) ? ' <span class="favdot" aria-label="Favorito">★</span>' : '') + '</span><span class="name">' + esc(x.name) + '</span><span class="small muted num">' + esc(x.span) + '</span></button>').join('') :
    '<div class="empty" style="grid-column:1/-1">' + (state.onlyFavs ? 'Aún no tienes favoritos. Marca la estrella en la ficha de un coche.' : 'No tenemos “' + esc(state.q) + '” todavía.') + '</div>') + '</div>';
  const favBtn = state.user ? '<button type="button" class="btn ghost" data-go="fav" aria-pressed="' + isFav + '"><span>' + ic('star', 18, isFav) + (isFav ? ' En favoritos' : ' Añadir a favoritos') + '</span></button>' :
    '<button type="button" class="lnkbtn" data-tab="cuenta">Inicia sesión para guardar favoritos</button>';
  const cmpBtn = '<button type="button" class="btn ghost" data-go="cmpadd"' + (inCmp || state.cmp.length >= CMP_MAX ? ' disabled' : '') + '><span>' + ic('scale', 18) + (inCmp ? ' En el comparador' : state.cmp.length >= CMP_MAX ? ' Comparador lleno' : ' Añadir al comparador') + '</span></button>';
  h += '<div class="card detail">' + carPhoto(m, 'big') + '<div class="dhead"><div class="brandhead">' + brandLogo(m.make, 72) + '<div><p class="muted small d" style="font-style:italic">' + esc(m.make) + '</p><h2 class="d" style="font-size:2.4rem">' + esc(m.name) + '</h2><p class="muted" style="margin-top:6px;max-width:60ch">' + esc(m.blurb) + '</p></div></div>' +
    '<div style="display:grid;gap:10px;justify-items:start"><div class="gauge r' + m.rust + '"><span class="small"><b>Riesgo de óxido: ' + rl + '</b></span><span class="seg">' + [1, 2, 3].map((i) => '<i class="' + (i <= m.rust ? 'on' : '') + '"></i>').join('') + '</span></div>' + favBtn + cmpBtn + '</div></div>' +
    '<div class="row" role="group" aria-label="Versión">' + m.variants.map((x) => '<button type="button" class="chip" data-variant="' + x.id + '" aria-pressed="' + (x.id === v.id) + '">' + esc(x.label) + '</button>').join('') + '</div>' +
    '<div class="specs"><div class="spec"><div class="k">Años</div><div class="v num">' + v.y[0] + '–' + (v.y[1] >= thisYear() ? 'hoy' : v.y[1]) + '</div></div><div class="spec"><div class="k">Motor</div><div class="v">' + esc(v.engine) + '</div></div><div class="spec"><div class="k">Energía</div><div class="v">' + FUEL_NAME[energyType(v)] + '</div></div><div class="spec"><div class="k">Potencia</div><div class="v num">' + esc(v.hp) + '</div></div><div class="spec"><div class="k">CO₂ ' + (v.co2approx ? 'aprox.' : '') + '</div><div class="v num">' + v.co2 + ' g/km</div></div><div class="spec"><div class="k">Norma</div><div class="v">' + esc(v.euro) + '</div></div><div class="spec"><div class="k">Origen</div><div class="v">' + (ORIGIN_NAME[m.origin] || m.origin) + '</div></div></div>' +
    '<div class="cols"><div><h3 class="d" style="font-size:1.4rem;margin-bottom:8px">Puntos a revisar</h3><ul class="issues">' + v.issues.map((it) => '<li><span class="cat ' + it[0] + '">' + CATS[it[0]] + '</span><span>' + esc(it[1]) + '</span></li>').join('') + '</ul>' +
    '<p class="unverified" style="margin-top:12px">Orientativo: recopilado de fallos conocidos del modelo. Para un coche concreto, consulta su matrícula arriba.</p></div>' +
    '<div><h3 class="d" style="font-size:1.4rem;margin-bottom:8px">Antes de comprar en ' + (state.country === 'uk' ? 'UK' : 'Alemania') + '</h3><ul class="check">' + chk.map((c) => '<li><span>' + esc(c) + '</span></li>').join('') + '</ul></div></div>' +
    marketPrice(m) + buyLinks(m) + '<div><button type="button" class="btn" data-go="usecar"><span>Calcular el viaje con este coche ' + ic('arrow', 18) + '</span></button></div></div>';
  h += marketsSection();
  h += comparator();
  $('v-coches').innerHTML = h;
  if (state.qFocus) { const qi = $('q'); if (qi) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); } state.qFocus = false; }
}

/* ---------- dónde comprar ---------- */
const ext = (href, txt, cls = 'chip') => '<a class="' + cls + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + txt + '</a>';

/** Enlaces para buscar el modelo elegido en los portales del país elegido y en España. */
function buyLinks(m) {
  const q = searchText(m), g = state.country === 'uk' ? 'uk' : 'de';
  const pick = (grp) => MARKETS.filter((x) => x[0] === grp);
  const classic = m.variants.some((v) => v.y[0] <= new Date().getFullYear() - 25);
  const row = (list) => list.map((x) => ext(x[5](q), esc(x[1]) + ' ↗')).join('');
  return '<div class="buy"><h3 class="d" style="font-size:1.4rem;margin-bottom:8px">' + ic('search', 20) + ' Buscar “' + esc(q) + '”</h3>' +
    '<p class="small muted">En ' + (g === 'uk' ? 'Reino Unido' : 'Alemania') + (classic ? ' y especialistas en clásicos' : '') + ':</p><div class="row">' + row(pick(g).concat(classic ? pick('cl') : [])) + '</div>' +
    '<p class="small muted" style="margin-top:8px">Precio en España para comparar:</p><div class="row">' + row(pick('es')) + '</div>' +
    '<p class="hint">Se abren en otra pestaña. Algunas webs se buscan con Google porque no tienen buscador enlazable.</p></div>';
}

function marketsSection() {
  return '<div class="sec"><h3 class="d">Dónde comprar</h3><p class="muted">Las mejores webs para encontrar coche de importación. Cambia el país arriba en el cálculo para ver primero las de Reino Unido o Alemania.</p>' +
    MARKET_GROUPS.map((gr) => '<details class="fold"' + ((gr.id === 'uk' && state.country === 'uk') || (gr.id === 'de' && state.country !== 'uk') ? ' open' : '') + '><summary>' + esc(gr.title) + '<span class="sm">' + MARKETS.filter((x) => x[0] === gr.id).length + ' webs</span></summary><div class="in"><p class="small muted">' + esc(gr.sub) + '</p><div class="mkts">' +
      MARKETS.filter((x) => x[0] === gr.id).map((x) => '<div class="mkt"><b>' + ext(x[2], esc(x[1]) + ' ↗', 'mlink') + '</b><span class="small">' + esc(x[3]) + '</span><span class="small muted">' + esc(x[4]) + '</span></div>').join('') + '</div></div></details>').join('') + '</div>';
}

/** Precio medio de mercado del coche y año elegidos en los tres países. */
function marketPrice(m) {
  const e = curEstimate(); if (!e) return '';
  const A = getAssumptions(), gbp = (n) => n.toLocaleString('es-ES') + ' £';
  const tile = (k, title, b, fmt, sub) => '<div class="ptile' + (k === state.country ? ' me' : '') + '"><div class="k">' + title + '</div><div class="v num">' + fmt(b.mid) + '</div><div class="s">' + fmt(b.low) + ' – ' + fmt(b.high) + (sub ? '<br>' + sub : '') + '</div></div>';
  const ukEur = '≈ ' + eur(e.uk.mid * A.fx);
  const used = state.priceAuto ? '<p class="small">El cálculo del viaje usa ya este precio medio. Cuando tengas un anuncio, pon su precio en el asistente.</p>'
    : '<p class="small">Tu cálculo usa tu precio (' + (state.country === 'uk' ? gbp(curPrice()) : eur(curPrice())) + '). <button type="button" class="lnkbtn" data-go="useref">Usar el precio medio</button></p>';
  return '<div class="buy"><h3 class="d" style="font-size:1.4rem;margin-bottom:4px">' + ic('scale', 20) + ' Precio medio de mercado · ' + e.year + '</h3>' +
    '<p class="small muted">Lo que suele pedirse por un ' + esc(m.make + ' ' + m.name) + ' de ese año en buen estado y con kilómetros normales. Cambia el año en el asistente para recalcularlo.</p>' +
    '<div class="ptiles">' + tile('uk', 'Reino Unido', e.uk, gbp, ukEur) + tile('de', 'Alemania', e.de, eur) + tile('es', 'España', e.es, eur, 'para comparar') + '</div>' + used +
    '<p class="hint">' + (e.classic ? 'Clásico: el estado lo es todo; uno restaurado puede valer el doble que uno para restaurar. ' : '') + 'Estimación orientativa propia, revisada el ' + fmtDate(e.reviewed) + ', no son anuncios en vivo: confírmalo con los enlaces de abajo.</p></div>';
}

/* ---------- matrícula española ---------- */
const DGT_INFORME = 'https://sede.dgt.gob.es/es/vehiculos/informacion-de-vehiculos/informe-de-un-vehiculo/';
const DGT_AYUDA = 'https://sede.dgt.gob.es/es/vehiculos/informacion-de-vehiculos/informe-de-un-vehiculo/ayuda-para-interpretar-el-informe-del-vehiculo/index.html';

function esPlateCard() {
  const p = state.esPlate;
  let h = '<div class="card">' + plateTabs() + '<div><h2 class="d" style="font-size:1.8rem">' + ic('search', 22) + ' Comprueba un coche español</h2>' +
    '<p class="muted small">Para comparar con un coche en venta en España. La DGT no tiene una consulta gratuita con los kilómetros: salen en su <b>Informe completo</b> (de pago, unos 9 €). Te guiamos para pedirlo y analizamos sus kilómetros aquí.</p></div>' +
    '<form data-form="esplate" class="row" novalidate><div class="field" style="flex:1;min-width:180px"><label for="esreg">Matrícula española</label><input id="esreg" name="reg" class="esplate-in" autocomplete="off" spellcheck="false" maxlength="12" placeholder="1234 BCD" value="' + esc(state.esReg) + '"></div>' +
    '<button type="submit" class="btn" style="align-self:end"><span>Comprobar</span></button></form>';
  if (p && !p.ok) h += '<div class="warn bad" role="alert"><b>Revisa la matrícula</b><span>' + esc(p.error) + '</span></div>';
  if (p && p.ok) {
    h += '<div class="vrep"><div class="row"><span class="esplate"><i>E</i>' + esc(p.display) + '</span><div><b class="d" style="font-size:1.4rem">' + esc(p.kind === 'modern' ? 'Matrícula nacional' : p.kind === 'historic' ? 'Vehículo histórico' : 'Matrícula provincial · ' + p.province) + '</b><div class="muted small">' + esc(p.note) + '</div></div></div>' +
      '<ol class="steps">' +
      '<li><b>Pide el Informe completo de la DGT</b> con esta matrícula. Trae el historial de ITV con los kilómetros, los titulares que ha tenido, si tiene cargas o embargos y si está dado de baja. Necesitas Cl@ve, certificado digital o DNI electrónico.' +
      '<div class="row" style="margin-top:6px"><a class="btn ghost" href="' + DGT_INFORME + '" target="_blank" rel="noopener noreferrer"><span>Ir a la sede de la DGT ↗</span></a><button type="button" class="chip" data-go="escopy">Copiar matrícula</button>' + (state.esCopied ? '<span class="small muted" role="status">Copiada</span>' : '') + '</div>' +
      '<span class="hint">El informe reducido es gratis pero no trae kilómetros. <a href="' + DGT_AYUDA + '" target="_blank" rel="noopener noreferrer">Cómo leer el informe ↗</a></span></li>' +
      '<li><b>Copia aquí los kilómetros de cada ITV</b> (apartado de inspecciones del informe) y te decimos si cuadran.</li></ol>' + esKmBox() + '</div>';
  }
  return h + '</div>';
}

function esKmBox() {
  const rows = state.esKm;
  let h = '<div class="card"><div class="eskm">' + rows.map((r, i) => '<div class="row eskmrow"><label>Fecha de la ITV<input type="date" data-eskm="' + i + '" data-k="date" value="' + esc(r.date || '') + '"></label>' +
    '<label>Kilómetros<input type="number" min="0" step="1" inputmode="numeric" data-eskm="' + i + '" data-k="km" value="' + (Number.isFinite(r.km) ? r.km : '') + '"></label>' +
    '<button type="button" class="lnkbtn" data-eskm-del="' + i + '" aria-label="Quitar la lectura ' + (i + 1) + '">Quitar</button></div>').join('') + '</div>' +
    '<div class="row"><button type="button" class="btn ghost" data-go="eskmadd"><span>+ Añadir ITV</span></button>' + (rows.length ? '' : '<span class="small muted">Añade al menos dos para ver la evolución.</span>') + '</div>';
  const a = analyseKm(rows);
  if (a.n >= 2) {
    const lv = { ok: ['warn ok', 'Los kilómetros cuadran'], mid: ['warn mid', 'Revisa estos puntos'], bad: ['warn bad', 'Ojo con este coche'] }[a.level];
    h += '<div class="tele"><div><div class="k">ITV con km</div><div class="v">' + a.n + '</div></div><div><div class="k">Km al año</div><div class="v">' + (a.kmYear != null ? a.kmYear.toLocaleString('es-ES') : '—') + '</div></div><div><div class="k">Último km</div><div class="v num">' + a.lastKm.toLocaleString('es-ES') + '</div></div></div>';
    h += a.flags.length ? '<div class="warns">' + a.flags.map((f) => '<div class="warn ' + f[0] + '"><b>' + esc(f[1]) + '</b><span>' + esc(f[2]) + '</span></div>').join('') + '</div>'
      : '<div class="' + lv[0] + '"><b>' + lv[1] + '</b><span>Suben de forma coherente. Compara el último dato con lo que marca hoy el cuadro.</span></div>';
    h += kmChart(a.tests) + '<p class="hint">Kilómetros de cada ITV. Un punto rojo grande indica que bajaron respecto a la anterior.</p>';
  }
  return h + '</div>';
}

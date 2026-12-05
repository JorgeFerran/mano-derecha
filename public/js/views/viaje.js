/** Pestaña Viaje: asistente de preguntas y resultado. */
import { state, activeSteps, pickList, curPrice, readInp, curEstimate } from '../state.js';
import { esc, $, eur, eur2, n1, ic, EVICON, fmtDate, fmtDateTime, brandLogo, carPhoto } from '../util.js';
import { MODELS } from '../data/models.js';
import { SPAIN, CNAME, FUEL_LINK } from '../data/places.js';
import { ASSUMPTIONS } from '../data/assumptions.js';
import { buildAll, getAssumptions, findModel, findVariant, UNIT, worthIt } from '../engine/plan.js';
import { addDays, parseDate, isoDate, diffDays, fmtDay, fmtClock, fmtDur, todayDate } from '../engine/dates.js';
import { r10 } from '../engine/geo.js';
import { mapSVG } from './map.js';

export function compute() {
  const inp = readInp(), A = getAssumptions(state.ov, state.base);
  if (!(inp.price > 0) || !(inp.year > 0) || !Number.isFinite(inp.co2)) return { err: 'Falta el precio, el año o el CO₂.' };
  if (!state.date || diffDays(todayDate(), inp.date) < 1) return { err: 'Elige una fecha a partir de mañana.' };
  return { R: buildAll(inp, A, todayDate()), inp, A };
}
export function currentPlan(R) { return R.plans[state.sel && R.plans[state.sel] ? state.sel : R.selKey]; }

export function summaryText(R, pl, inp) {
  const { m, v } = R, t = pl.tax, L = [];
  L.push('Resumen de importación (estimación, a confirmar con gestor)');
  L.push('Coche: ' + m.make + ' ' + m.name + ' ' + v.label + ', año ' + inp.year + ', ' + inp.co2 + ' g/km CO₂, ' + v.engine);
  L.push('Compra en: ' + (R.co === 'uk' ? 'Reino Unido' : 'Alemania') + ' (' + R.orig.name + '), precio ' + (R.co === 'uk' ? Math.round(inp.price) + ' £ (' + eur(R.priceEUR) + ')' : eur(R.priceEUR)));
  L.push('Destino: ' + R.es.name + ' · recogida ' + fmtDay(R.d0) + ' · ' + R.p + (R.p === 1 ? ' persona' : ' personas'));
  L.push('Plan: ' + pl.name + (pl.km ? ' · ' + Math.round(pl.km / 10) * 10 + ' km' : '') + (pl.arrive ? ' · llegada ' + fmtDay(pl.arrive.date) + ' ' + fmtClock(pl.arrive.clock).t : ''));
  L.push('');
  L.push('Coste final estimado: ' + eur(pl.total));
  L.push('- Coche: ' + eur(t.priceEUR));
  L.push('- Viaje y transporte: ' + eur(pl.travel));
  if (R.co === 'uk') L.push('- Arancel: ' + eur(t.duty) + ' · IVA importación: ' + eur(t.iva));
  L.push('- Impuesto de matriculación (' + (t.rate * 100).toFixed(2).replace('.', ',') + ' %): ' + eur(t.iedmt));
  if (t.itp > 0) L.push('- Posible ITP: ' + eur(t.itp));
  L.push('- Tasas y trámites: ' + eur(t.feesTotal));
  return L.join('\n');
}

/* ---------- resultado ---------- */
function bookingLink(town, d, nights, p) {
  return 'https://www.booking.com/searchresults.es.html?ss=' + encodeURIComponent(town) + '&checkin=' + isoDate(d) + '&checkout=' + isoDate(addDays(d, nights || 1)) + '&group_adults=' + p + '&no_rooms=1';
}
function timeLabel(e) {
  if (e.clock == null) return '';
  const a = fmtClock(e.clock);
  if (e.clockEnd != null) return '<div class="clk">' + a.t + '<small>→ ' + fmtClock(e.clockEnd).t + '</small></div>';
  return '<div class="clk">' + a.t + (a.plus > 0 ? '<small>+' + a.plus + ' día</small>' : '') + '</div>';
}
function renderTimeline(R, pl) {
  const groups = []; let cur = null;
  pl.ev.forEach((e) => {
    const key = e.day == null ? 'x' : String(e.day);
    if (!cur || cur.key !== key) { cur = { key, day: e.day, ev: [] }; groups.push(cur); }
    cur.ev.push(e);
  });
  return groups.map((g) => {
    let head;
    if (g.day == null) head = '<span class="d">Sin viajar</span>';
    else {
      const dt = addDays(R.d0, g.day), dl = g.day === 0 ? 'Día previo' : 'Día ' + g.day;
      const dd = pl.dayDrive && pl.dayDrive[g.day] ? '<span class="dm">Al volante: ' + fmtDur(pl.dayDrive[g.day]) + '</span>' : '';
      head = '<span class="d">' + dl + '</span><span class="muted">' + esc(fmtDay(dt)) + '</span>' + dd;
    }
    return '<div class="day"><div class="dh">' + head + '</div><ol class="tl">' + g.ev.map((e) => {
      let extra = '';
      if (e.type === 'hotel' || e.hotelStay) { const town = e.town2 || e.town; if (town && e.nightDay != null) extra = '<br><a href="' + bookingLink(town, addDays(R.d0, e.nightDay), 1, R.p) + '" target="_blank" rel="noopener">Buscar hotel en ' + esc(town) + '</a>'; }
      const kmt = (e.km != null && e.type !== 'start') ? '<span class="kmtag">km ' + Math.round(e.km) + '</span>' : '';
      const icon = e.type === 'fuel' && R.type === 'ev' ? 'bolt' : (EVICON[e.type] || 'pin');
      return '<li class="t-' + e.type + '"><span class="node">' + ic(icon, 20) + '</span>' + (e.clock != null ? timeLabel(e) : '<div></div>') +
        '<div class="evb"><b>' + esc(e.title) + '</b><p>' + esc(e.text) + extra + '</p>' + kmt + '</div></li>';
    }).join('') + '</ol></div>';
  }).join('');
}
function arrLabel(pl) { return pl.arrive ? fmtDay(pl.arrive.date) + ' · ' + fmtClock(pl.arrive.clock).t : 'Sin viajar'; }
function costBar(pl) {
  const t = pl.tax, tot = pl.total;
  const parts = [['s1', 'Coche', t.priceEUR], ['s2', 'Viaje y transporte', pl.travel], ['s3', 'Impuestos', t.duty + t.iva + t.iedmt + t.itp], ['s4', 'Tasas y trámites', t.feesTotal]];
  return '<div class="stack" role="img" aria-label="Reparto del coste">' + parts.map((x) => '<i class="' + x[0] + '" style="width:' + (x[2] / tot * 100).toFixed(2) + '%"></i>').join('') + '</div>' +
    '<div class="leg2">' + parts.map((x) => '<div><span><i class="' + x[0] + '"></i>' + x[1] + '</span><b class="num">' + eur(x[2]) + '</b></div>').join('') + '</div>';
}
function renderChips() {
  const m = findModel(state.modelId), v = findVariant(m, state.variantId);
  const crew = { solo: 'Solo', duo1: '2 personas, 1 conductor', duo2: '2 personas, turnos' }[state.crew];
  const prio = { cheap: 'Lo más barato', balanced: 'Equilibrado', comfort: 'Comodidad' }[state.priority];
  const how = { auto: 'La app decide', drive: 'Conduciendo', ferry: 'Ferry directo', carrier: 'Transportista' }[state.how];
  const list = [['Compra', state.country === 'uk' ? 'Reino Unido' : 'Alemania', 'country'], ['Coche', m.make + ' ' + m.name + ' · ' + v.label.split(' (')[0], 'car'], ['Vives en', SPAIN[state.city]?.name || '', 'city'],
    ['Recoges', fmtDay(parseDate(state.date)), 'date'], ['Viajan', crew, 'crew'], ['Prioridad', prio, 'prio'], ['Cómo', how, 'how']];
  if (activeSteps().some((s) => s.id === 'pace')) list.push(['Ritmo', { auto: 'La app decide', oneday: 'De un tirón', onenight: 'Una noche', relaxed: 'Tranquilo' }[state.pace], 'pace']);
  if (activeSteps().some((s) => s.id === 'chan')) list.push(['Canal', { auto: 'La app decide', tunnel: 'Túnel', ferry: 'Ferry' }[state.channel], 'chan']);
  return '<div class="chips">' + list.map((x) => '<button type="button" class="chip" data-edit="' + x[2] + '"><small>' + x[0] + '</small>' + (x[2] === 'car' ? brandLogo(m.make, 22) : '') + esc(x[1]) + '</button>').join('') + '</div>';
}

function saveBox() {
  if (!state.user) return '<p class="muted small"><button type="button" class="lnkbtn" data-tab="cuenta">Inicia sesión o crea una cuenta</button> para guardar este cálculo y tus coches favoritos.</p>';
  return '<div class="row"><button type="button" class="btn ghost" data-go="save"' + (state.busy ? ' disabled' : '') + '><span>' + ic('save', 18) + ' Guardar en mi cuenta</span></button>' +
    (state.saveMsg ? '<span class="small" role="status">' + esc(state.saveMsg) + '</span>' : '') + '</div>';
}

function exportBox() {
  const share = state.shareUrl ? '<div class="good row noprint" role="status" style="justify-content:space-between"><span>Enlace de solo lectura (90 días): <a href="' + esc(state.shareUrl) + '" target="_blank" rel="noopener">' + esc(state.shareUrl) + '</a></span><button type="button" class="lnkbtn" data-go="copyshare">Copiar enlace</button></div>' :
    (state.shareMsg ? '<div class="warn bad noprint"><b>No se pudo</b><span>' + esc(state.shareMsg) + '</span></div>' : '');
  return '<div class="row noprint exportrow">' +
    '<button type="button" class="btn ghost" data-go="copy"><span>Copiar resumen para mi gestor</span></button>' +
    '<button type="button" class="btn ghost" data-go="print"><span>' + ic('print', 18) + ' PDF</span></button>' +
    '<button type="button" class="btn ghost" data-go="share"' + (state.busy ? ' disabled' : '') + '><span>' + ic('share', 18) + ' Compartir enlace</span></button>' +
    '<button type="button" class="btn ghost" data-go="ics"><span>' + ic('cal', 18) + ' Al calendario</span></button></div>' + share;
}

/** ¿Compensa? Compara con el precio de uno igual en España. */
function worthBox(R, pl, inp, A) {
  const cmp = Number.isFinite(state.compare) && state.compare > 0 ? state.compare : null;
  let h = '<div class="sec"><h3 class="d">' + ic('scale', 22) + ' ¿Compensa importarlo?</h3><div class="card worth">' +
    '<div class="row"><div class="field" style="flex:1;min-width:220px"><label for="x-compare">¿Cuánto cuesta uno igual en España? (€)' + (state.compareAuto && cmp ? ' <span class="tagb">estimado</span>' : '') + '</label><input type="number" id="x-compare" step="any" inputmode="decimal" placeholder="Ej.: ' + Math.round(pl.total * 1.15 / 100) * 100 + '" value="' + (cmp ?? '') + '"><span class="hint">Busca el mismo modelo, año y kilómetros parecidos en portales españoles y pon un precio típico.</span></div></div>';
  if (!cmp) return h + '<p class="muted small">Pon el precio y te digo cuánto ahorras, hasta qué precio compensa y cuánto ofrecer al vendedor.</p></div></div>';
  const w = worthIt(inp, A, todayDate(), pl.key, cmp), cur = (n) => (w.currency === 'GBP' ? Math.round(n).toLocaleString('es-ES') + ' £' : eur(n));
  const verdict = { good: ['warn ok', 'Sí compensa'], mid: ['warn mid', 'Compensa por poco'], bad: ['warn bad', 'No compensa'] }[w.level];
  const pctTxt = Math.abs(Math.round(w.pct * 100)) + ' %';
  const msg = w.saving >= 0 ? 'Te ahorras unos ' + eur(w.saving) + ' (' + pctTxt + ') frente a comprarlo en España.' : 'Te sale unos ' + eur(-w.saving) + ' más caro que comprarlo en España.';
  const extra = w.level === 'mid' ? ' Con menos de ' + eur(w.margin) + ' de margen, cualquier imprevisto (reparación, homologación) se come el ahorro.' : '';
  // barra: tu coste frente al precio español
  const max = Math.max(cmp, w.total) * 1.05, pctA = w.total / max * 100, pctB = cmp / max * 100;
  h += '<div class="' + verdict[0] + '"><b>' + verdict[1] + '</b><span>' + esc(msg + extra) + '</span></div>' +
    '<div class="wbar" role="img" aria-label="Importarlo frente a comprarlo en España"><div><span>Importarlo</span><i class="' + (w.saving >= 0 ? 'a' : 'b') + '" style="width:' + pctA.toFixed(1) + '%"></i><b class="num">' + eur(w.total) + '</b></div><div><span>En España</span><i class="c" style="width:' + pctB.toFixed(1) + '%"></i><b class="num">' + eur(cmp) + '</b></div></div>' +
    '<div class="tele"><div><div class="k">Precio pedido</div><div class="v">' + cur(inp.price) + '</div></div><div><div class="k">Compensa hasta</div><div class="v">' + cur(w.maxPrice) + '</div><div class="s">A partir de ahí, mejor comprar en España</div></div>' +
    '<div><div class="k">Ofrece como mucho</div><div class="v">' + cur(w.offer) + '</div><div class="s">Deja ' + eur(w.margin) + ' de margen para imprevistos</div></div></div>' +
    (inp.price > w.offer && w.offer > 0 ? '<p class="small">Para negociar: pedir una rebaja de ' + cur(inp.price - w.offer) + ' te deja con el margen recomendado.</p>' : '') +
    '<p class="hint">Calculado con el plan “' + esc(pl.name) + '”. ' + (state.compareAuto ? 'El precio español es una estimación del precio medio de mercado: compáralo con anuncios reales y cámbialo.' : 'El precio español es el que pones tú: compáralo con anuncios reales.') + (!state.compareAuto ? ' <button type="button" class="lnkbtn" data-go="useref">Volver al precio medio</button>' : '') + '</p>';
  return h + '</div></div>';
}

function sourcesTable() {
  const meta = {};
  (state.prices?.items || []).forEach((i) => { meta[i.key] = i; });
  const groups = [];
  ASSUMPTIONS.forEach((a) => { if (!groups.includes(a.group)) groups.push(a.group); });
  return groups.map((g) => '<b>' + esc(g) + '</b><div class="agrid">' + ASSUMPTIONS.filter((a) => a.group === g).map((a) => {
    const mt = meta[a.key] || a, val = state.ov[a.key] != null ? state.ov[a.key] : (state.base[a.key] ?? a.value);
    const badge = state.ov[a.key] != null ? '<span class="badge mine">Tu dato</span>' : (mt.live ? '<span class="badge live">En vivo</span>' : '<span class="badge">Referencia</span>');
    const src = mt.source ? (mt.url ? '<a href="' + esc(mt.url) + '" target="_blank" rel="noopener">' + esc(mt.source) + '</a>' : esc(mt.source)) : '';
    return '<div class="field"><label for="a-' + a.key + '">' + esc(a.label) + ' ' + badge + '</label><input type="number" id="a-' + a.key + '" data-ak="' + a.key + '" step="any" value="' + val + '">' +
      '<span class="hint">' + src + (mt.asOf ? ' · ' + esc(fmtDate(mt.asOf)) : '') + (mt.detail ? ' · ' + esc(mt.detail) : '') + '</span></div>';
  }).join('') + '</div>').join('');
}

function renderResult() {
  const c = compute();
  if (c.err) return '<div class="warn bad"><b>Revisa los datos</b><span>' + esc(c.err) + '</span></div><div><button type="button" class="btn" data-go="back"><span>Cambiar respuestas</span></button></div>';
  const { R, inp } = c, co = R.co, es = R.es, orig = R.orig;
  const pl = currentPlan(R);
  const cheapest = R.order.slice().sort((a, b) => R.plans[a].total - R.plans[b].total)[0];
  let h = state.shared ? '<div class="warn mid noprint"><b>Cálculo compartido</b><span>Estás viendo “' + esc(state.shared.title) + '”, creado el ' + esc(fmtDateTime(state.shared.createdAt)) + '. Si cambias algo, pasa a ser tu propio cálculo. <button type="button" class="lnkbtn" data-go="unshare">Empezar uno nuevo</button></span></div>' : '';
  h += renderChips();
  h += exportBox();
  h += saveBox();
  const routeLine = orig.name + ' → ' + es.name + (pl.km ? ' · ' + Math.round(pl.km / 10) * 10 + ' km' : '');
  const chanTxt = pl.channel ? (pl.channel.kind === 'tunnel' ? ' · túnel del Canal' : ' · ferry del Canal') : '';
  h += '<div class="board"><div class="l"><div class="boardcar">' + brandLogo(R.m.make, 36) + '<b>' + esc(R.m.make + ' ' + R.m.name + ' · ' + R.v.label.split(' (')[0]) + '</b></div><span class="tagb">' + (pl.key === R.selKey ? 'Tu plan' : 'Plan elegido') + '</span><h2 class="pname d">' + esc(pl.name) + '</h2><p class="muted">' + esc(routeLine + chanTxt) + '</p><p>' + esc(pl.tagline) + '.</p></div>' +
    '<div class="r"><span class="muted small">Coste final estimado</span><div class="big">' + eur(pl.total) + '</div><span class="muted small">Coche incluido · viaje ' + eur(pl.travel) + '</span></div></div>';
  const door = pl.doorH != null ? '<div class="s">' + fmtDur(pl.doorH) + ' en total con paradas</div>' : '';
  h += '<div class="tele"><div><div class="k">Distancia</div><div class="v">' + (pl.km ? Math.round(pl.km / 10) * 10 + ' km' : '—') + '</div></div>' +
    '<div><div class="k">Al volante</div><div class="v">' + (pl.driveH ? fmtDur(pl.driveH) : '0 h') + '</div>' + door + '</div>' +
    '<div><div class="k">Noches</div><div class="v">' + (pl.kind === 'carrier' ? '0' : (pl.kind === 'ferry' ? pl.nights + ' + 2 a bordo' : pl.nights + 1)) + '</div><div class="s">' + (pl.kind === 'road' ? (pl.nights === 0 ? 'solo la previa a recoger' : 'incluye la previa') : '') + '</div></div>' +
    '<div><div class="k">Llegas</div><div class="v">' + esc(arrLabel(pl)) + '</div></div></div>';
  h += worthBox(R, pl, inp, c.A);
  h += '<div class="sec"><h3 class="d">Otras formas de hacerlo</h3><div class="plans">' + R.order.map((k) => {
    const p = R.plans[k], sub = p.arrive ? 'Llegas ' + fmtDay(p.arrive.date) + ' ' + fmtClock(p.arrive.clock).t : 'Sin viajar';
    return '<button type="button" class="plan' + (k === cheapest ? ' cheapest' : '') + '" aria-pressed="' + (p === pl) + '" data-sel="' + k + '"><b>' + esc(p.name) + '</b><span class="tt num">' + eur(p.total) + '</span><span class="sm">' + esc(p.tagline) + '</span><span class="sm">' + esc(sub) + '</span></button>';
  }).join('') + '</div></div>';
  const warns = pl.warn.concat(R.warns), important = warns.filter((w) => w[0] !== 'info');
  const wr = (w) => '<div class="warn ' + w[0] + '"><b>' + esc(w[1]) + '</b><span>' + esc(w[2]) + '</span></div>';
  if (important.length) h += '<div class="warns">' + important.map(wr).join('') + '</div>';
  const isEv = R.type === 'ev';
  h += '<div class="sec"><h3 class="d">Tu ruta</h3><div class="mapbox">' + mapSVG(R, pl) + '<div class="legend"><span><i class="lg-fuel"></i>' + (isEv ? 'Carga' : 'Repostaje') + '</span><span><i class="lg-rest"></i>Descanso</span><span><i class="lg-hotel"></i>Hotel</span><span><i class="lg-cross"></i>Cruce</span><span>Mapa esquemático, sin escala</span></div></div></div>';
  h += '<div class="sec"><h3 class="d">Paso a paso</h3>' + renderTimeline(R, pl) + '</div>';
  h += '<div class="sec"><h3 class="d">Cuánto cuesta</h3><div class="card">' + costBar(pl) + '</div></div>';
  if (co === 'uk' && pl.kind === 'road') {
    const { tun, fer } = R.chan, chosen = pl.channel.kind;
    const why = chosen === 'ferry' ? 'Con tu prioridad compensa el ferry: ahorras unos ' + eur(tun.cost - fer.cost) + ' a cambio de unos ' + R.chan.diff.minutes + ' min más.' :
      'Con tu prioridad compensa el túnel: el ferry ahorra solo unos ' + eur(tun.cost - fer.cost) + ' y te quita unos ' + R.chan.diff.minutes + ' min.';
    const opt = (o, win, keyc) => '<div class="opt' + (win ? ' win' : '') + '"><b class="d" style="font-size:1.4rem">' + o.name + '</b><div class="tt num">' + eur(o.cost) + '</div><span class="muted small">Tiempo total: ' + fmtDur(o.h) + ' (' + (o.kind === 'tunnel' ? '35 min de tren' : 'unos 90 min de barco') + ')</span><span class="small">' +
      (o.kind === 'tunnel' ? 'Hasta 4 salidas por hora, no se cancela por mal tiempo y no sales del coche.' : 'Unos 30 barcos al día; suele ser más barato reservando con antelación y puedes estirar las piernas.') + '</span><button type="button" class="lnkbtn" data-chan="' + keyc + '">' + (state.channel === keyc ? 'Elegido por ti' : 'Usar este') + '</button></div>';
    h += '<div class="sec"><h3 class="d">Túnel o ferry</h3><div class="card"><p>' + esc(why) + '</p><div class="twocol">' + opt(tun, chosen === 'tunnel', 'tunnel') + opt(fer, chosen === 'ferry', 'ferry') + '</div>' +
      '<p class="hint">Precios de ida para un coche (LeShuttle Standard desde 116 £; DFDS desde 99 £), ajustados por temporada. Cámbialos en “Ajustes”.</p>' +
      '<div class="links"><a class="lnk" href="https://www.leshuttle.com/" target="_blank" rel="noopener">Ver precios en LeShuttle</a><a class="lnk" href="https://www.directferries.com/dover_calais_ferry.htm" target="_blank" rel="noopener">Ver ferries Dover–Calais</a></div></div></div>';
  }
  h += '<div class="sec">';
  if (pl.fuel) {
    const f = pl.fuel, U = UNIT[R.type], ft = { gas: 'gasolina', dsl: 'diésel', ev: 'eléctrico' }[R.type];
    h += '<details class="fold"><summary>' + (isEv ? 'Electricidad: dónde cargar' : 'Gasolina: dónde repostar') + '<span class="sm">' + eur(f.total) + (f.saving >= 1 ? ' · ahorras ' + eur(f.saving) : '') + '</span></summary><div class="in">' +
      '<p class="muted small">Coche ' + ft + ', consumo ' + n1(R.cons) + ' ' + (isEv ? 'kWh' : 'l') + '/100 km, ' + U.tank + ' de ' + Math.round(R.tank) + ' ' + U.u + (isEv ? ' útiles en carga rápida' : '') + '. ' + (isEv ? 'Precios medios de carga rápida sin suscripción.' : 'Medias nacionales; en autopista cuesta más.') + '</p>' +
      '<div class="tw"><table class="dat"><thead><tr><th>Tramo</th><th class="r">Km</th><th class="r">' + U.per + '</th><th class="r">' + U.verb + '</th><th class="r">Coste</th><th>Qué hacer</th></tr></thead><tbody>' +
      f.rows.map((x, i) => {
        const nx = f.rows[i + 1];
        const act = x.last ? (isEv ? 'Carga lo justo para llegar.' : 'Reposta lo justo para llegar.') :
          x.fill ? (isEv ? 'Carga bien' : 'Llena') + ' antes de salir de ' + CNAME[x.key] + ': en ' + CNAME[nx.key] + ' es más caro.' :
            (isEv ? 'Carga' : 'Reposta') + ' lo justo para llegar a ' + CNAME[nx.key] + ': allí es más barato.';
        const stops = x.stops + (x.startBuy > 0 ? 1 : 0);
        return '<tr><td><b>' + CNAME[x.key] + '</b></td><td class="r">' + r10(x.km) + '</td><td class="r">' + eur2(x.price) + '</td><td class="r">' + Math.round(x.bought) + ' ' + U.u + (stops > 0 ? ' (' + stops + (stops === 1 ? ' parada' : ' paradas') + ')' : '') + '</td><td class="r">' + eur(x.cost) + '</td><td>' + esc(act) + '</td></tr>';
      }).join('') +
      '<tr class="tot"><td colspan="3">Total</td><td class="r">' + Math.round(f.totalL) + ' ' + U.u + '</td><td class="r">' + eur(f.total) + '</td><td></td></tr></tbody></table></div>' +
      (f.saving >= 1 ? '<div class="good">Con este plan ahorras unos ' + eur(f.saving) + ' frente a ' + (isEv ? 'cargar' : 'repostar') + ' solo cuando se enciende la reserva.</div>' : '') +
      (isEv ? '' : '<div class="links">' + f.rows.map((x) => { const l = FUEL_LINK[x.key]; return '<a class="lnk" href="' + l[0] + '" target="_blank" rel="noopener">' + esc(l[1]) + '</a>'; }).join('') + '</div>') + '</div></details>';
  }
  if (pl.kind !== 'carrier') {
    const F = R.flights, d0s = isoDate(R.d0), yy = d0s.slice(2, 4) + d0s.slice(5, 7) + d0s.slice(8, 10);
    const gf = 'https://www.google.com/travel/flights?q=' + encodeURIComponent('Flights from ' + es.iata + ' to ' + orig.iata + ' on ' + d0s + ' one way');
    const sk = 'https://www.skyscanner.es/transporte/vuelos/' + es.sky.toLowerCase() + '/' + orig.sky.toLowerCase() + '/' + yy + '/?adultsv2=' + R.p;
    h += '<details class="fold"><summary>Vuelos ' + es.iata + ' → ' + orig.iata + '<span class="sm">≈ ' + eur(R.flightPP * R.p) + ' tu fecha</span></summary><div class="in">' +
      '<p class="muted small">Estimación según mes, festivos, día de la semana y antelación. No son precios reales: ábrelos en el buscador con tu fecha.</p>' +
      '<div class="tw"><table class="dat"><thead><tr><th>Día</th><th class="r">Estimado (' + R.p + (R.p === 1 ? ' persona' : ' personas') + ')</th><th></th></tr></thead><tbody>' +
      F.rows.map((x) => '<tr' + (x.me ? ' class="me"' : '') + '><td>' + esc(fmtDay(x.date)) + (x.me ? ' (tu fecha)' : '') + '</td><td class="r">' + eur(x.price) + '</td><td>' + (x === F.best && !x.me ? 'más barato' : '') + '</td></tr>').join('') + '</tbody></table></div>' +
      (F.best && F.me && F.me.price - F.best.price >= 5 ? '<div class="good">Recogiendo el coche el ' + esc(fmtDay(F.best.date)) + ' el vuelo saldría unos ' + eur(F.me.price - F.best.price) + ' más barato.</div>' : '') +
      '<div class="links"><a class="lnk" href="' + gf + '" target="_blank" rel="noopener">Google Flights</a><a class="lnk" href="' + sk + '" target="_blank" rel="noopener">Skyscanner</a></div></div></details>';
  }
  const t = pl.tax, rows = [['Precio del coche', t.priceEUR], ['Viaje y transporte', pl.travel]];
  if (co === 'uk') rows.push(['Arancel' + (inp.originProof ? ' (0 %)' : ' (10 %)'), t.duty], ['IVA de importación (21 %)', t.iva]);
  rows.push(['Impuesto de matriculación (' + (t.rate * 100).toFixed(2).replace('.', ',') + ' %)', t.iedmt]);
  if (t.itp > 0) rows.push(['Posible ITP (6 %)', t.itp]);
  rows.push(['Tasas y trámites', t.feesTotal]);
  const tb = (a) => '<table class="dat"><tbody>' + a.map((x) => '<tr><td>' + esc(x[0]) + '</td><td class="r">' + eur(x[1]) + '</td></tr>').join('') + '</tbody></table>';
  h += '<details class="fold"><summary>Desglose completo<span class="sm">' + eur(pl.total) + '</span></summary><div class="in">' + tb(rows.concat([['Total', pl.total]])) + '<b>Viaje</b>' + tb(pl.lines) + '<b>Tasas y trámites</b>' + tb(t.fees) + '</div></details>';
  const pct = Math.round(R.ukExtra * 1000) / 10;
  h += '<details class="fold"><summary>¿Reino Unido o Alemania?</summary><div class="in"><p>Un coche de Reino Unido paga arancel e IVA de importación: sobre el mismo precio, <b>' + String(pct).replace('.', ',') + ' % más</b>' + (inp.originProof ? ' (con prueba de origen)' : '') + '. Alemania, al estar en la UE, no los paga.</p>' +
    '<p>Con tu coche en ' + eur(R.priceEUR) + ', el equivalente alemán tendría que costar más de ' + eur(R.priceEUR * (1 + R.ukExtra)) + ' para que mereciera la pena el británico, sin contar el viaje.</p></div></details>';
  const live = (state.prices?.items || []).filter((i) => i.live).length;
  h += '<details class="fold" id="adv"' + (state.adv ? ' open' : '') + '><summary>Ajustes, precios y fuentes<span class="sm">' + (live ? live + ' precios en vivo' : 'precios de referencia') + '</span></summary><div class="in">' +
    '<div class="agrid">' +
    '<div class="field"><label for="x-pick">Dónde está el coche</label><select id="x-pick">' + Object.keys(pickList()).map((k) => '<option value="' + k + '"' + (k === inp.pick ? ' selected' : '') + '>' + esc(pickList()[k].name) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label for="x-year">Año de matriculación</label><input type="number" id="x-year" step="any" value="' + state.year + '"></div>' +
    '<div class="field"><label for="x-co2">CO₂ (g/km)</label><input type="number" id="x-co2" step="any" value="' + inp.co2 + '"><span class="hint">Mira el V5C o el COC. Decide el impuesto de matriculación.</span></div>' + '</div>' +
    (co === 'uk' ? '<div class="checkrow"><input type="checkbox" id="x-origin"' + (state.originProof ? ' checked' : '') + '><label for="x-origin">Tengo prueba de origen UK/UE (arancel 0 %).</label></div>' :
      '<div class="checkrow"><input type="checkbox" id="x-private"' + (state.privateSeller ? ' checked' : '') + '><label for="x-private">Lo compro a un particular (posible ITP, estimado 6 %).</label></div><div class="checkrow"><input type="checkbox" id="x-nococ"' + (state.noCoc ? ' checked' : '') + '><label for="x-nococ">El coche no tiene COC (homologación individual).</label></div>') +
    '<div class="row" style="justify-content:space-between"><b>Supuestos de cálculo</b>' + (Object.keys(state.ov).length ? '<button type="button" class="lnkbtn" data-go="resetov">Volver a los precios actuales</button>' : '') + '</div>' +
    '<p class="muted small">“En vivo” se consulta en fuentes públicas varias veces al día; “Referencia” se revisó a mano' + (state.prices ? ' el ' + esc(fmtDate(state.prices.reviewed)) : '') + '. Cámbialos si tienes un dato real.</p>' +
    sourcesTable() + '</div></details>';
  h += '</div>';
  h += '<p class="muted small">Orientativo. Antes de pagar el coche, confirma impuestos, homologación y aduana con un gestor o un agente de aduanas. <button type="button" class="lnkbtn" data-tab="tramites">Ver trámites</button></p>';
  return h;
}

/* ---------- asistente ---------- */
function tiles(name, opts, cur, big) {
  return '<div class="tiles' + (big ? ' big' : '') + '" role="group">' + opts.map((o) =>
    '<button type="button" class="tile' + (o.rec ? ' rec' : '') + '" data-set="' + name + '" data-val="' + o.v + '" aria-pressed="' + (cur === o.v) + '"><b>' + esc(o.t) + '</b><span>' + esc(o.d || '') + '</span></button>').join('') + '</div>';
}
function stepBody(id) {
  const m = findModel(state.modelId), v = findVariant(m, state.variantId), uk = state.country === 'uk';
  if (id === 'country') return ['¿Dónde vas a comprar el coche?', '', tiles('country', [{ v: 'uk', t: 'Reino Unido', d: 'Volante a la derecha. Más barato, pero con arancel del 10 % e IVA.' }, { v: 'de', t: 'Alemania', d: 'Dentro de la UE: sin aduana ni IVA. Solo impuesto de matriculación.' }], state.country, true)];
  if (id === 'car') {
    const makes = [...new Set(MODELS.map((x) => x.make))].sort((a, b) => a.localeCompare(b, 'es'));
    const shown = state.wBrand ? makes.filter((mk) => mk === state.wBrand) : makes;
    return ['¿Qué coche?', '<div class="brands" role="group" aria-label="Marca">' + makes.map((mk) => '<button type="button" class="brand" data-wbrand="' + esc(mk) + '" aria-pressed="' + (m.make === mk) + '" title="' + esc(mk) + '">' + brandLogo(mk, 30) + '<span class="bname">' + esc(mk) + '</span></button>').join('') + '</div>' +
      '<div class="fgrid"><div class="field"><label for="w-model">Modelo</label><select id="w-model">' +
      shown.map((mk) => '<optgroup label="' + esc(mk) + '">' + MODELS.filter((x) => x.make === mk).map((x) => '<option value="' + x.id + '"' + (x.id === m.id ? ' selected' : '') + '>' + esc(x.make + ' ' + x.name) + '</option>').join('') + '</optgroup>').join('') + '</select></div>' +
      '<div class="field"><label for="w-variant">Versión</label><select id="w-variant">' + m.variants.map((x) => '<option value="' + x.id + '"' + (x.id === v.id ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="w-year">Año</label><input type="number" id="w-year" step="any" inputmode="numeric" value="' + state.year + '"></div>' +
      '<div class="field"><label for="w-price">Precio (' + (uk ? '£' : '€') + ')</label><input type="number" id="w-price" step="any" inputmode="decimal" value="' + curPrice() + '"><span class="hint" id="w-refhint">' + refHint() + '</span></div></div>' +
      carPhoto(m, 'mid') + '<p class="muted small">¿Dudas con el modelo? <button type="button" class="lnkbtn" data-tab="coches">Mira las fichas de coches</button>' + (uk ? ' · ¿Tienes la matrícula? <button type="button" class="lnkbtn" data-tab="coches">Rellénalo con datos oficiales</button>' : '') + (state.wBrand ? ' · <button type="button" class="lnkbtn" data-wbrand="">Ver todas las marcas</button>' : '') + '</p>', ''];
  }
  if (id === 'city') return ['¿Dónde vives?', '<div class="fgrid"><div class="field"><label for="w-city">Tu ciudad</label><select id="w-city">' + Object.keys(SPAIN).sort((a, b) => SPAIN[a].name.localeCompare(SPAIN[b].name, 'es')).map((k) => '<option value="' + k + '"' + (k === state.city ? ' selected' : '') + '>' + esc(SPAIN[k].name) + '</option>').join('') + '</select></div></div><p class="muted">Con esto calculo la ruta, los kilómetros, los vuelos y las gasolineras.</p>', ''];
  if (id === 'date') { const min = isoDate(addDays(todayDate(), 1)); return ['¿Qué día recoges el coche?', '<div class="fgrid"><div class="field"><label for="w-date">Día de recogida</label><input type="date" id="w-date" min="' + min + '" value="' + state.date + '"></div></div><p class="muted">Vuelas ese día, recoges y revisas el coche, y sales al día siguiente.</p>', '']; }
  if (id === 'crew') return ['¿Quién viaja?', '', tiles('crew', [{ v: 'solo', t: 'Voy solo', d: 'Un vuelo y un conductor.' }, { v: 'duo1', t: 'Somos 2', d: 'Dos vuelos, conduzco solo yo.' }, { v: 'duo2', t: 'Somos 2 y nos turnamos', d: 'Permite tiradas largas con relevos.' }], state.crew)];
  if (id === 'prio') return ['¿Qué te importa más?', '', tiles('priority', [{ v: 'cheap', t: 'Gastar lo mínimo', d: 'Hoteles sencillos, la opción más barata aunque sea más dura.' }, { v: 'balanced', t: 'Equilibrio', d: 'Buen precio sin matarte conduciendo.', rec: true }, { v: 'comfort', t: 'Comodidad', d: 'Etapas cortas, mejor hotel y cabina.' }], state.priority)];
  if (id === 'how') {
    const o = [{ v: 'auto', t: 'Que decida la app', d: 'Compara y elige según tu prioridad.', rec: true }, { v: 'drive', t: 'Conduciendo', d: 'Vuelas, recoges el coche y vuelves conduciendo.' }];
    if (uk) o.push({ v: 'ferry', t: 'Ferry directo', d: 'Portsmouth → Bilbao o Santander: 2 noches a bordo, sin conducir por Francia.' });
    o.push({ v: 'carrier', t: 'Que me lo lleven', d: 'Un transportista lo trae a tu puerta. Tú no viajas.' });
    return ['¿Cómo traes el coche?', '', tiles('how', o, state.how)];
  }
  if (id === 'pace') return ['¿Qué ritmo prefieres?', '', tiles('pace', [{ v: 'auto', t: 'Que decida la app', d: 'Según tu prioridad y los kilómetros.', rec: true }, { v: 'oneday', t: 'De un tirón', d: 'Conduces todo el día, sin hotel en ruta. Lo mejor es ir 2 conductores.' }, { v: 'onenight', t: 'Una noche de hotel', d: 'Dos jornadas largas. Lo más habitual.' }, { v: 'relaxed', t: 'Tranquilo', d: 'Etapas de 6–7 h: más noches, menos cansancio.' }], state.pace)];
  if (id === 'chan') return ['¿Cómo cruzas el Canal?', '', tiles('channel', [{ v: 'auto', t: 'Que decida la app', d: 'Compara precio y tiempo según tu prioridad.', rec: true }, { v: 'tunnel', t: 'Túnel', d: '35 minutos en tren, hasta 4 salidas por hora.' }, { v: 'ferry', t: 'Ferry', d: 'Unos 90 minutos. Suele ser más barato.' }], state.channel)];
  return ['', '', ''];
}
function renderWizard() {
  const a = activeSteps(), i = Math.min(state.step, a.length - 1), st = a[i], body = stepBody(st.id), isTiles = body[2] !== '';
  const lap = '<div class="lap" aria-hidden="true">' + a.map((s, k) => '<i class="' + (k < i ? 'on' : (k === i ? 'cur' : '')) + '"></i>').join('') + '</div>';
  return '<div><div class="lapinfo"><span>Vuelta ' + (i + 1) + ' de ' + a.length + '</span><span>' + esc(st.label) + '</span></div>' + lap + '</div>' +
    '<div class="q"><h2 class="d">' + esc(body[0]) + '</h2>' + body[1] + body[2] + (state.msg ? '<div class="warn bad"><b>Revisa</b><span>' + esc(state.msg) + '</span></div>' : '') +
    '<div class="wnav"><span>' + (i > 0 ? '<button type="button" class="btn ghost" data-go="prev"><span>Atrás</span></button>' : '') + '</span><span class="row">' +
    ((i >= 3 || state.editing) ? '<button type="button" class="btn ghost" data-go="now"><span>Ver resultado ya</span></button>' : '') +
    (i < a.length - 1 ? (isTiles ? '' : '<button type="button" class="btn" data-go="next"><span>Siguiente ' + ic('arrow', 18) + '</span></button>') : '<button type="button" class="btn yellow" data-go="finish"><span>Calcular mi viaje ' + ic('flag', 18) + '</span></button>') + '</span></div></div>';
}

export function renderViaje() {
  let h;
  if (state.done) h = '<div class="row" style="justify-content:space-between"><h1 class="title d">Tu <em>viaje</em></h1><button type="button" class="btn ghost" data-go="back"><span>Cambiar respuestas</span></button></div>' + renderResult();
  else h = '<div><h1 class="title d">Dime dónde vives y <em>preparo tu viaje</em></h1><p class="lead">Unas preguntas rápidas y te calculo la ruta, las paradas, los horarios y el coste total con precios actualizados.</p></div>' + renderWizard();
  $('v-viaje').innerHTML = h;
}

/** Pista bajo el precio del asistente: precio medio de mercado para el coche y año elegidos. */
export function refHint() {
  const e = curEstimate(); if (!e) return 'Pon el precio del anuncio.';
  const uk = state.country === 'uk', b = uk ? e.uk : e.de, f = (n) => uk ? n.toLocaleString('es-ES') + ' £' : eur(n);
  return (state.priceAuto ? 'Precio medio de mercado para un ' + e.year + ' (' + f(b.low) + '–' + f(b.high) + '). Si tienes un anuncio, pon su precio.'
    : 'Precio medio de mercado: ' + f(b.mid) + ' (' + f(b.low) + '–' + f(b.high) + '). <button type="button" class="lnkbtn" data-go="useref">Usar el precio medio</button>');
}

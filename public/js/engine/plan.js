/**
 * Motor de cálculo: costes, combustible, impuestos y planes de viaje.
 * Es puro (no toca el DOM), así que se usa igual en el navegador y en las pruebas de Node.
 */
import { MODELS } from '../data/models.js';
import { SPAIN, UKC, DEC, FOLK, BORDER_NAME, CNAME, TIPS, EV_TIPS } from '../data/places.js';
import { FIXED, IEDMT_REGIONS_UP, defaultAssumptions } from '../data/assumptions.js';
import { addDays, diffDays, seasonFactor, flightEst, nextSailing, fmtClock, fmtDur, thisYear } from './dates.js';
import { hav, r10, drivingRoute, portRoute, mkClock, frPoints } from './geo.js';
import { SPEED } from '../data/places.js';

export function iedmtRate(co2) { if (co2 <= 120) return 0; if (co2 <= 159) return 0.0475; if (co2 <= 199) return 0.0975; return 0.1475; }
export function sum(lines) { let t = 0; for (const l of lines) t += l[1]; return t; }

export function getAssumptions(ov, base) {
  const A = { ...defaultAssumptions(), ...(base || {}) };
  if (ov) for (const k in ov) if (Number.isFinite(ov[k])) A[k] = ov[k];
  return A;
}
export function findModel(id) { return MODELS.find((m) => m.id === id) || MODELS[0]; }
export function findVariant(m, id) { return m.variants.find((v) => v.id === id) || m.variants[0]; }

/** Tipo de energía: gasolina, diésel o eléctrico. */
export function energyType(v) { return v.fuel === 'ev' ? 'ev' : (/diésel/i.test(v.engine) ? 'dsl' : 'gas'); }
export const UNIT = {
  gas: { u: 'L', per: '€/l', fill: 'Llena el depósito al salir', verb: 'Repostar', stopH: 0.25, tank: 'depósito' },
  dsl: { u: 'L', per: '€/l', fill: 'Llena el depósito al salir', verb: 'Repostar', stopH: 0.25, tank: 'depósito' },
  ev: { u: 'kWh', per: '€/kWh', fill: 'Carga la batería al salir', verb: 'Cargar', stopH: 0.6, tank: 'batería' },
};

/** Consumo en autopista: l/100 km estimado desde el CO₂, o kWh/100 km de la ficha. */
export function consumption(v, A) {
  if (A.consOverride > 0) return A.consOverride;
  if (energyType(v) === 'ev') return (v.kwh || 17) * 1.15;
  return v.co2 / (energyType(v) === 'dsl' ? 26.4 : 23.1) * 1.15;
}
/** Capacidad útil: depósito en litros o ventana de carga rápida (10–85 %) de la batería. */
export function capacity(v, A) { return energyType(v) === 'ev' ? (v.battery || 50) * 0.85 : A.tank; }
export function fuelPrice(key, type, A) { return key === 'uk' ? A['p_uk_' + type] * A.fx : A['p_' + key + '_' + type]; }

/**
 * Plan de repostaje por países: llena donde es más barato y entra con lo justo
 * en el país siguiente si allí cuesta menos. Devuelve también el ahorro frente a
 * repostar solo cuando se enciende la reserva.
 */
export function planFuel(segs, cons, tank) {
  const reserve = tank * 0.12, f0 = tank * 0.25, rows = [];
  const startBuy = tank - f0;
  let f = tank, total = startBuy * segs[0].price, totalL = startBuy;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i], need = s.km * cons / 100, last = i === segs.length - 1;
    const fill = !last && s.price <= segs[i + 1].price;
    const tgt = fill ? tank : reserve;
    const bought = Math.max(0, tgt - (f - need));
    const stops = bought > 0 ? Math.ceil(bought / Math.max(1, tank - reserve)) : 0;
    f = f - need + bought;
    rows.push({ key: s.key, km: s.km, need, bought, price: s.price, cost: bought * s.price, stops, fill, last, startBuy: i === 0 ? startBuy : 0 });
    total += bought * s.price; totalL += bought;
  }
  rows[0].bought += startBuy; rows[0].cost += startBuy * segs[0].price;
  const lastP = segs[segs.length - 1].price;
  const optAdj = total - Math.max(0, f - reserve) * lastP;
  let fb = f0, cost = 0;
  for (const s of segs) {
    let rem = s.km * cons / 100, guard = 0;
    while (rem > fb - reserve + 1e-9 && guard++ < 50) { rem -= (fb - reserve); fb = reserve; cost += (tank - fb) * s.price; fb = tank; }
    fb -= rem;
  }
  const baseAdj = cost - Math.max(0, fb - reserve) * lastP;
  return { rows, total, totalL, optAdj, baseAdj, saving: Math.max(0, baseAdj - optAdj) };
}

export function taxes(inp, A, priceEUR, customsExtra, premium) {
  const co = inp.country, rate = iedmtRate(inp.co2), customs = priceEUR + customsExtra;
  let duty = 0, iva = 0;
  if (co === 'uk') { duty = inp.originProof ? 0 : customs * FIXED.duty; iva = (customs + duty) * FIXED.iva; }
  const iedmt = priceEUR * rate;
  const itp = (co === 'de' && inp.privateSeller) ? priceEUR * FIXED.itp : 0;
  const fees = [['Tasa DGT', FIXED.dgt], ['ITV de matriculación', co === 'uk' ? FIXED.itvUK : FIXED.itvDE],
    ['Placas definitivas', co === 'uk' ? FIXED.platesUK : FIXED.platesDE], ['Impuesto de circulación, primer año (varía)', FIXED.ivtm]];
  if (co === 'uk') fees.push(['COC', A.coc], ['Ficha reducida / homologación', A.homolog], ['Adaptación de faros y velocímetro', A.rhd], ['Traducción jurada', A.translation]);
  else if (inp.noCoc) fees.push(['Homologación individual', A.homologDE]);
  else fees.push(['COC', A.cocDE]);
  fees.push(['Gestoría', premium ? A.gestoriaPremium : A.gestoria]);
  return { priceEUR, duty, iva, iedmt, rate, itp, fees, feesTotal: sum(fees) };
}

export function flightTable(d0, today, A, p) {
  const rows = [];
  for (let off = -10; off <= 10; off++) {
    const d = addDays(d0, off);
    if (diffDays(today, d) < 1) continue;
    rows.push({ date: d, price: flightEst(d, today, A.flightBase) * p, me: off === 0 });
  }
  const sorted = rows.slice().sort((a, b) => a.price - b.price);
  const top = sorted.slice(0, 5);
  rows.forEach((r) => { if (r.me && !top.includes(r)) top.push(r); });
  top.sort((a, b) => a.date - b.date);
  return { rows: top, best: sorted[0], me: rows.find((r) => r.me) };
}

/* ============ LÍNEA DE TIEMPO DEL VIAJE POR CARRETERA ============ */
function placeAt(C, km) {
  const { first, fr, total } = C.route;
  if (km <= first + 0.5) return { text: (C.co === 'uk' ? 'Reino Unido' : 'Alemania') + ', a ' + r10(first - km) + ' km de ' + (C.co === 'uk' ? 'el Canal' : 'la frontera con Francia'), town: null, country: C.co };
  if (km <= first + fr) {
    const f = (km - first) / fr;
    let best = C.frPts[0];
    C.frPts.forEach((p) => { if (Math.abs(p.f - f) < Math.abs(best.f - f)) best = p; });
    return { text: 'Francia, cerca de ' + best.name, town: best.name, country: 'fr' };
  }
  const left = total - km;
  return { text: 'España, a ' + r10(left) + ' km de ' + C.es.name, town: left <= 150 ? C.es.name : null, country: 'es' };
}

function buildRoadTimeline(C, o) {
  const { route, clk } = C, total = route.total, first = route.first, frEnd = route.first + route.fr;
  const U = UNIT[C.type], tips = C.type === 'ev' ? EV_TIPS : TIPS;
  const ev = [], anchors = [], days = {};
  let cursor = 0;
  o.plan.rows.forEach((r) => {
    const segStart = cursor; cursor += r.km;
    if (r.startBuy > 0) anchors.push({ km: 1, type: 'fuel', country: r.key, liters: r.startBuy, price: r.price, first: true, o: 0 });
    if (r.stops > 0) {
      const L = (r.bought - (r.startBuy || 0)) / r.stops;
      for (let j = 0; j < r.stops; j++) {
        let pos;
        if (r.last) pos = segStart + r.km * (j + 0.5) / r.stops;
        else if (j === r.stops - 1) pos = segStart + Math.max(r.km - 12, r.km * 0.85);
        else pos = segStart + (r.km - 12) * (j + 1) / r.stops;
        anchors.push({ km: pos, type: 'fuel', country: r.key, liters: L, price: r.price, o: 1, fillNote: r.fill && j === r.stops - 1 && !r.last });
      }
    }
  });
  if (C.co === 'uk') anchors.push({ km: first, type: 'cross', o: 2 });
  anchors.push({ km: frEnd, type: 'border', o: 3 });
  for (let i = 1; i <= o.nights; i++) {
    let k = clk.h2km(clk.H * i / (o.nights + 1));
    if (C.co === 'uk' && Math.abs(k - first) < 40) k = first + 60;
    anchors.push({ km: k, type: 'hotel', o: 4 });
  }
  anchors.sort((a, b) => a.km - b.km || a.o - b.o);
  let clock = o.startH, day = 1, lastKm = 0, since = 0, tz = 0, driveTotal = 0;
  const addDrive = (h) => { days[day] = (days[day] || 0) + h; driveTotal += h; };
  ev.push({ type: 'start', day, clock, km: 0, title: 'Salida de ' + C.orig.name, text: C.type === 'ev' ? 'Sal con la batería cargada si el vendedor te deja; si no, carga antes de la autopista.' : 'Con el depósito a un cuarto: lo primero es repostar si hace falta.' });
  function driveTo(k) {
    for (let guard = 0; guard < 40; guard++) {
      const hNeed = clk.km2h(k) - clk.km2h(lastKm);
      if (since + hNeed <= 3.0) { clock += hNeed; since += hNeed; addDrive(hNeed); lastKm = k; return; }
      const hRest = Math.max(0.05, 2.5 - since), kr = clk.h2km(clk.km2h(lastKm) + hRest);
      clock += hRest; addDrive(hRest); lastKm = kr;
      const pl = placeAt(C, kr);
      ev.push({ type: 'rest', day, clock, km: kr, title: 'Parada para descansar', text: pl.text + '. 20 min: estira las piernas, café y relevo si sois dos.' });
      clock += 0.33; since = 0;
    }
  }
  for (const a of anchors) {
    driveTo(a.km);
    const pl = placeAt(C, a.km);
    if (a.type === 'fuel') {
      const price = a.price.toFixed(2).replace('.', ',');
      ev.push({ type: 'fuel', day, clock, km: a.km, title: a.first ? U.fill : U.verb + ' en ' + CNAME[a.country],
        text: (a.first && C.type !== 'ev' ? 'No sabes cuánto lleva el coche. ' : '') + (a.fillNote ? (C.type === 'ev' ? 'Carga bien aquí: en el siguiente país es más caro. ' : 'Llena aquí: en el siguiente país es más caro. ') : '') +
          'Unos ' + Math.round(a.liters) + ' ' + U.u + ' a ≈ ' + price + ' ' + U.per + '. ' + tips[a.country] });
      clock += U.stopH; since = 0;
    } else if (a.type === 'cross') {
      const ch = o.channel, arr = clock;
      clock += ch.h + 1; tz = 1; since = 0;
      ev.push({ type: 'cross', day, clock: arr, clockEnd: clock, km: a.km, title: ch.kind === 'tunnel' ? 'Túnel del Canal (LeShuttle)' : 'Ferry Dover–Calais',
        text: (ch.kind === 'tunnel' ? 'Presentación en la terminal de Folkestone al menos 1 h antes; el tren sale hasta 4 veces por hora y tarda 35 min. ' : 'Llega con 45–60 min de margen; la travesía dura unos 90 min. ') +
          'Pasarás el control de fronteras de la UE (EES). Al salir ya estás en hora francesa (+1 h).' });
    } else if (a.type === 'border') {
      ev.push({ type: 'border', day, clock, km: a.km, title: 'Frontera con España', text: 'Entras por ' + BORDER_NAME[route.border] + '. Quedan unos ' + r10(total - a.km) + ' km hasta ' + C.es.name + '.' });
    } else if (a.type === 'hotel') {
      ev.push({ type: 'hotel', day, clock, km: a.km, title: 'Noche en ' + (pl.town || pl.text), text: pl.text + '. Cena y cama temprano; sales a las 08:00.', town: pl.town, town2: pl.town, nightDay: day });
      day++; clock = 8; since = 0;
    }
  }
  driveTo(total);
  ev.push({ type: 'end', day, clock, km: total, title: 'Llegada a ' + C.es.name, text: 'Has recorrido unos ' + r10(total) + ' km.' });
  return { ev, days, driveH: driveTotal, endClock: clock, endDay: day, tz };
}

/* ============ MOTOR PRINCIPAL ============ */
/**
 * inp: { country, modelId, variantId, year, price, co2, city, pick, people, drivers,
 *        priority, how, pace, channel, originProof, privateSeller, noCoc, compare, date }
 */
export function buildAll(inp, A, today) {
  const THIS_YEAR = thisYear();
  const m = findModel(inp.modelId), v = findVariant(m, inp.variantId);
  const co = inp.country, es = SPAIN[inp.city], orig = (co === 'uk' ? UKC : DEC)[inp.pick];
  const type = energyType(v);
  const cons = consumption(v, A), tank = capacity(v, A), p = inp.people, drivers = inp.drivers || 1, d0 = inp.date;
  const priceEUR = co === 'uk' ? inp.price * A.fx : inp.price;
  const fp = (k) => fuelPrice(k, type, A);
  const route = drivingRoute(co, orig, es);
  const origKey = co === 'uk' ? 'uk' : 'de';
  const segs = [{ key: origKey, km: route.first }, { key: 'fr', km: route.fr }, { key: 'es', km: route.sp }];
  const clk = mkClock(segs);
  const roadFuel = planFuel(segs.map((s) => ({ key: s.key, km: s.km, price: fp(s.key) })), cons, tank);
  const tolls = route.fr * A.tollFr + route.sp * A.tollEs;
  const flightPP = flightEst(d0, today, A.flightBase), flights = flightPP * p;
  const flightLabel = 'Vuelo de ida (' + p + (p === 1 ? ' persona' : ' personas') + ')';
  const C = { co, route, clk, es, orig, type, frPts: frPoints(co, route.border) };
  const prio = inp.priority || 'balanced';
  const energyLabel = type === 'ev' ? 'Electricidad (carga rápida)' : 'Combustible';

  /* túnel o ferry del Canal */
  const sfD = seasonFactor(d0), mult = 1 + (sfD - 1) * 0.5;
  const tun = { kind: 'tunnel', cost: A.tunnelBase * mult, h: 1.5, name: 'Túnel (LeShuttle)' };
  const fer = { kind: 'ferry', cost: A.ferryCanal * mult, h: 2.7, name: 'Ferry Dover–Calais' };
  function pickChannel(paceKey) {
    if (co !== 'uk') return null;
    if (inp.channel === 'tunnel') return tun;
    if (inp.channel === 'ferry') return fer;
    let vot = { cheap: 5, balanced: 25, comfort: 40 }[prio] || 25;
    if (paceKey === 'oneday') vot *= 2;
    return ((tun.cost - fer.cost) > (fer.h - tun.h) * vot) ? fer : tun;
  }
  const chDiff = { saving: tun.cost - fer.cost, minutes: Math.round((fer.h - tun.h) * 60) };

  function finishPlan(pl, customsExtra, premium) {
    pl.travel = sum(pl.lines);
    pl.tax = taxes(inp, A, priceEUR, customsExtra, premium);
    pl.total = priceEUR + pl.travel + pl.tax.duty + pl.tax.iva + pl.tax.iedmt + pl.tax.itp + pl.tax.feesTotal;
    return pl;
  }

  function roadPlan(paceKey) {
    const H = clk.H;
    const nights = paceKey === 'oneday' ? 0 : (paceKey === 'onenight' ? Math.max(1, Math.ceil(H / 11) - 1) : Math.max(1, Math.ceil(H / 6.5) - 1));
    const ch = pickChannel(paceKey);
    const hotelPrice = (prio === 'cheap' && paceKey !== 'relaxed') ? A.hotel : A.hotelComfort;
    const startH = paceKey === 'oneday' ? 6 : 7.5;
    const tl = buildRoadTimeline(C, { nights, startH, channel: ch, plan: roadFuel });
    const ev = [{ type: 'flight', day: 0, clock: null, km: null, title: 'Vuelo a ' + orig.name,
      text: es.iata + ' → ' + orig.iata + '. Llega el día antes, recoge el coche, revísalo, paga y contrata el seguro temporal' + (co === 'de' ? ' con placas temporales' : '') + '. Duermes cerca.',
      town: orig.name, town2: orig.name, nightDay: 0, hotelStay: true }].concat(tl.ev);
    const nightsTotal = nights + 1;
    const lines = [[flightLabel, flights]];
    if (ch) lines.push([ch.name, ch.cost]); else lines.push(['Placas temporales y seguro', A.dePlates]);
    lines.push([energyLabel, roadFuel.total], ['Peajes Francia y España', tolls], ['Alojamiento (' + nightsTotal + (nightsTotal === 1 ? ' noche' : ' noches') + ')', nightsTotal * hotelPrice]);
    if (co === 'uk') lines.push(['Seguro temporal', A.insurance]);
    const driveH = tl.driveH, perDriver = driveH / Math.max(1, Math.min(drivers, p));
    let arrClock = tl.endClock, arrDate = addDays(d0, tl.endDay);
    while (arrClock >= 24) { arrClock -= 24; arrDate = addDays(arrDate, 1); }
    const doorH = nights === 0 ? (tl.endClock - startH - tl.tz) : null;
    const warn = [];
    if (paceKey === 'oneday') {
      if (perDriver > 12) warn.push(['bad', 'Demasiadas horas al volante', 'Serían unas ' + fmtDur(perDriver) + ' de conducción por persona. Es una jornada peligrosa: lo sensato es dividirla con una noche de hotel o con relevos.']);
      else if (perDriver > 9) warn.push(['mid', 'Jornada muy larga', 'Conducirías unas ' + fmtDur(perDriver) + (drivers > 1 && p > 1 ? ' cada uno' : '') + '. 9 h al día es la referencia que usan los conductores profesionales; ve descansado y para cada 2–3 horas.']);
      if (doorH > 24) warn.push(['bad', 'No cabe en un día', 'Entre conducir y parar son unas ' + fmtDur(doorH) + ': pasarías una noche entera sin dormir. Elige una noche de hotel.']);
      else if (tl.endClock >= 24) warn.push(['mid', 'Llegas de madrugada', 'Llegarías sobre las ' + fmtClock(tl.endClock).t + '. Si te cuesta, duerme una noche en ruta.']);
      if (drivers === 1 && p === 1 && driveH > 6) warn.push(['info', 'Mejor con relevo', 'Si conoces a alguien que pueda ayudarte a conducir, el viaje de un día se vuelve mucho más seguro.']);
    }
    return finishPlan({ key: paceKey, kind: 'road', nights, ev, fuel: roadFuel, lines, driveH, doorH,
      arrive: { date: arrDate, clock: arrClock }, km: route.total, channel: ch, warn, dayDrive: tl.days, hotelPrice, path: 'road', startH }, 0, false);
  }

  /* ferry Portsmouth → norte de España */
  function ferryPlan() {
    const pr = portRoute(orig, es), hotelPrice = A.hotelComfort;
    const sail = nextSailing(addDays(d0, 1)), wait = diffDays(d0, sail.date);
    const esH = pr.esPort / SPEED.es, extra = esH > 9 ? 1 : 0;
    const fuel = planFuel([{ key: 'uk', km: pr.ukPort, price: fp('uk') }, { key: 'es', km: pr.esPort, price: fp('es') }], cons, tank);
    const sf = seasonFactor(sail.date), cabin = prio === 'comfort';
    const fprice = A.ferryBase * (1 + (sf - 1) * 0.6) + Math.max(0, p - 2) * A.ferryExtraPax + (cabin ? A.ferryCabinUp : 0);
    const ev = [{ type: 'flight', day: 0, km: null, clock: null, title: 'Vuelo a ' + orig.name, text: es.iata + ' → ' + orig.iata + '. Recoge el coche, revísalo, paga y contrata el seguro temporal. Duermes cerca.', town: orig.name, town2: orig.name, nightDay: 0, hotelStay: true }];
    if (wait > 1) ev.push({ type: 'hotel', day: 1, km: null, clock: null, title: 'Espera al barco', text: 'Salen unos 2 barcos por semana a cada puerto (orientativo; en invierno hay menos). Confirma el horario antes de reservar el vuelo.', town: orig.name, town2: orig.name, nightDay: 1 });
    const dep = sail.dep, dDay = wait;
    ev.push({ type: 'start', day: dDay, clock: dep - 2.5 - pr.ukPort / SPEED.uk, km: 0, title: 'Hacia Portsmouth', text: 'Unos ' + r10(pr.ukPort) + ' km desde ' + orig.name + '.' });
    ev.push({ type: 'ship', day: dDay, clock: dep, clockEnd: null, km: pr.ukPort, title: 'Embarque en Portsmouth', text: 'Salida a las ' + dep + ':00. Travesía de 31–36 h con 2 noches a bordo, cabina ' + (cabin ? 'exterior (mejorada)' : 'interior') + '.' });
    ev.push({ type: 'ship', day: dDay + 2, clock: 8, km: pr.ukPort, title: 'Llegada a ' + pr.port, text: 'Desembarcas por la mañana. Quedan unos ' + r10(pr.esPort) + ' km hasta ' + es.name + '.' });
    let clock = 8.5, day = dDay + 2;
    const kmAt = pr.ukPort;
    if (pr.esPort > 25) {
      if (extra) { ev.push({ type: 'hotel', day, clock: clock + esH / 2, km: kmAt + pr.esPort / 2, title: 'Noche de descanso', text: 'Parada a mitad del trayecto desde ' + pr.port + '.', town: null, town2: null, nightDay: day }); day++; }
      clock = extra ? 8 : clock;
      ev.push({ type: 'end', day, clock: clock + (extra ? esH / 2 : esH) + (esH > 2.5 ? 0.33 : 0), km: pr.ukPort + pr.esPort, title: 'Llegada a ' + es.name, text: 'Has recorrido unos ' + r10(pr.esPort) + ' km en España.' });
    } else ev.push({ type: 'end', day, clock, km: pr.ukPort + pr.esPort, title: 'Llegada a ' + es.name, text: 'El puerto está en tu ciudad.' });
    const nightsTotal = wait + extra;
    const lines = [[flightLabel, flights], [cabin ? 'Ferry Portsmouth–' + pr.port + ' (cabina mejorada)' : 'Ferry Portsmouth–' + pr.port, fprice],
      [energyLabel, fuel.total], ['Peajes en España', pr.esPort * A.tollEs], ['Alojamiento (' + nightsTotal + (nightsTotal === 1 ? ' noche' : ' noches') + ')', nightsTotal * hotelPrice], ['Seguro temporal', A.insurance]];
    const endEv = ev[ev.length - 1];
    let ad = addDays(d0, endEv.day), ac = endEv.clock;
    while (ac >= 24) { ac -= 24; ad = addDays(ad, 1); }
    const dh = pr.ukPort / SPEED.uk + esH;
    return finishPlan({ key: 'ferry', kind: 'ferry', nights: nightsTotal, ev, fuel, lines, driveH: dh, doorH: null, arrive: { date: ad, clock: ac },
      km: pr.ukPort + pr.esPort, channel: null, warn: [], hotelPrice, path: 'ferry', pr, sail }, 0, false);
  }

  function carrierPlan() {
    const cost = co === 'uk' ? A.carrierUK : A.carrierDE;
    const ev = [{ type: 'carrier', day: null, clock: null, km: null, title: 'Antes de pagar', text: 'Contratas una inspección independiente del coche en ' + (co === 'uk' ? 'Reino Unido' : 'Alemania') + (co === 'de' ? ' (o pides el informe del TÜV)' : '') + '.' },
      { type: 'carrier', day: null, clock: null, km: null, title: 'Transporte', text: 'Pagas el coche y reservas el transportista. ' + (co === 'uk' ? 'Cotiza varios: el precio depende de tu ciudad.' : 'Los camiones con varios coches pueden tardar días o semanas en completar la ruta.') },
      { type: 'end', day: null, clock: null, km: null, title: 'Llegada a ' + es.name, text: 'El coche llega en camión. Tú no viajas.' }];
    const lines = [[co === 'uk' ? 'Transportista UK → España' : 'Transportista Alemania → España', cost], ['Inspección independiente', A.inspector]];
    return finishPlan({ key: 'carrier', kind: 'carrier', nights: 0, ev, fuel: null, lines, driveH: 0, doorH: null, arrive: null, km: null, channel: null, warn: [], path: 'none' }, co === 'uk' ? cost : 0, true);
  }

  const plans = { oneday: roadPlan('oneday'), onenight: roadPlan('onenight'), relaxed: roadPlan('relaxed') };
  if (co === 'uk') plans.ferry = ferryPlan();
  plans.carrier = carrierPlan();

  /* qué plan encaja con lo que ha contestado */
  const H = clk.H, oneDayOK = (drivers >= 2 && p >= 2) ? H <= 19 : H <= 10;
  let selKey;
  if (inp.how === 'carrier') selKey = 'carrier';
  else if (inp.how === 'ferry' && plans.ferry) selKey = 'ferry';
  else {
    const pace = inp.pace || 'auto';
    if (pace !== 'auto') selKey = pace;
    else if (prio === 'comfort') selKey = 'relaxed';
    else if (prio === 'cheap') {
      selKey = oneDayOK ? 'oneday' : 'onenight';
      if (inp.how === 'auto' && plans.ferry && plans.ferry.total < plans[selKey].total - 150) selKey = 'ferry';
    } else selKey = (H <= 9) ? 'oneday' : 'onenight';
  }
  const order = ['oneday', 'onenight', 'relaxed', 'ferry', 'carrier'].filter((k) => plans[k]);
  const names = { oneday: 'De un tirón', onenight: 'Una noche de hotel', relaxed: 'Tranquilo', ferry: 'Ferry directo', carrier: 'Transportista' };
  const taglines = { oneday: 'Conduces todo el día', onenight: 'Dos jornadas largas', relaxed: 'Etapas cortas', ferry: '2 noches a bordo, sin conducir por Francia', carrier: 'No viajas' };
  order.forEach((k) => { plans[k].name = names[k]; plans[k].tagline = taglines[k]; });

  /* avisos generales */
  const w = [], age = THIS_YEAR - inp.year;
  if (co === 'uk') {
    if (age >= 30) w.push(['mid', 'Posible vehículo histórico', 'Con 30 años o más hay un procedimiento específico de matriculación. Consúltalo con un gestor antes de comprar.']);
    else if (inp.year < 2015) w.push(['bad', 'Riesgo de homologación', 'La DGT exige Euro VI o homologación europea válida. Con un año anterior a 2015 es probable que no lo cumpla: confírmalo con un gestor antes de comprar.']);
    w.push(['info', 'Arancel', (inp.originProof ? 'Con prueba de origen UK/UE no se paga arancel. ' : 'Se aplica el arancel general del 10 %. ') + m.originText]);
  } else {
    if (inp.year >= THIS_YEAR) w.push(['mid', 'Puede contar como nuevo', 'Si el coche tiene menos de 6 meses o menos de 6.000 km, Hacienda lo considera nuevo y pagarías el 21 % de IVA en España. Compruébalo con el gestor.']);
    w.push(['info', 'Sin aduana ni arancel', 'Alemania está en la UE: un coche usado no paga arancel ni IVA al traerlo. Sí pagas el impuesto de matriculación según el CO₂.']);
    if (inp.privateSeller) w.push(['mid', 'Posible ITP', 'Compra a particular: se suma un 6 % como estimación. Las fuentes no coinciden; confírmalo con un gestor.']);
    if (inp.noCoc) w.push(['mid', 'Sin COC', 'Hace falta homologación individual (200–600 € según Carwow).']);
  }
  for (const th of [120, 160, 200]) {
    if (inp.co2 > 0 && Math.abs(inp.co2 - th) <= 8) { w.push(['mid', 'CO₂ cerca de un límite', 'Con ' + inp.co2 + ' g/km estás cerca de los ' + th + ' g/km: un dato real distinto cambia el tramo del impuesto.']); break; }
  }
  if (v.co2approx) w.push(['mid', 'CO₂ aproximado', 'Aquí no hay un dato de CO₂ fiable para este coche: usa el de la documentación.']);
  if (es.region && IEDMT_REGIONS_UP.includes(es.region) && iedmtRate(inp.co2) > 0)
    w.push(['mid', 'Tu comunidad sube el impuesto', es.region + ' aplica tipos de matriculación más altos que los estatales que usa la app. Pide a tu gestor el importe exacto.']);
  if (type === 'ev') {
    w.push(['info', 'Coche eléctrico', 'Con 0 g/km no paga impuesto de matriculación. La ruta incluye paradas de carga rápida de unos 35 min.']);
    if (m.id === 'leaf') w.push(['bad', 'Carga CHAdeMO', 'El Leaf usa conector CHAdeMO y en Francia y España quedan pocos cargadores rápidos compatibles. Para este coche, lo más seguro es el transportista.']);
  }
  const mo = d0.getUTCMonth();
  if (mo === 11 || mo <= 1) w.push(['mid', 'Viaje en invierno', 'Revisa la nieve en los puertos de montaña y el estado del Canal y del ferry: el tiempo puede retrasar el viaje.']);
  w.push(['info', 'Valor fiscal', 'El impuesto de matriculación se calcula sobre el valor fiscal de Hacienda; aquí usamos el precio de compra como aproximación.']);
  const ukExtra = inp.originProof ? 0.21 : (1 + FIXED.duty) * (1 + FIXED.iva) - 1;
  return { m, v, es, orig, co, type, cons, tank, priceEUR, plans, order, selKey, route, clk, C,
    flights: flightTable(d0, today, A, p), flightPP, warns: w, ukExtra, p, drivers, d0,
    chan: { tun, fer, diff: chDiff, chosenKey: co === 'uk' ? (pickChannel('onenight') === fer ? 'ferry' : 'tunnel') : null }, prio };
}

export { hav, FOLK };

/* ============ ¿COMPENSA? ============ */
/**
 * Compara importar con comprar uno igual en España por `spainPrice` (€).
 * Devuelve el ahorro con el plan elegido, el precio máximo de compra para no perder dinero
 * y una oferta recomendada que deja un margen (lo mayor entre 1.000 € y el 8 % del precio español)
 * para imprevistos. Los precios de compra van en la moneda del país (libras o euros).
 */
export const SAFETY_MARGIN = (spainPrice) => Math.max(1000, spainPrice * 0.08);

export function worthIt(inp, A, today, planKey, spainPrice) {
  const totalAt = (price) => {
    const R = buildAll({ ...inp, price }, A, today);
    return R.plans[planKey && R.plans[planKey] ? planKey : R.selKey].total;
  };
  // El total crece con el precio: búsqueda binaria del precio que iguala un objetivo.
  const priceFor = (target) => {
    let lo = 0, hi = Math.max(inp.price, 1000);
    while (totalAt(hi) < target && hi < 1e7) hi *= 2;
    if (totalAt(lo) > target) return 0;
    for (let i = 0; i < 40 && hi - lo > 1; i++) { const mid = (lo + hi) / 2; if (totalAt(mid) < target) lo = mid; else hi = mid; }
    return Math.floor(lo);
  };
  const total = totalAt(inp.price), saving = spainPrice - total, margin = SAFETY_MARGIN(spainPrice);
  const maxPrice = priceFor(spainPrice), offer = priceFor(spainPrice - margin);
  const level = saving >= margin ? 'good' : saving > 0 ? 'mid' : 'bad';
  return { total, saving, pct: spainPrice > 0 ? saving / spainPrice : 0, maxPrice, offer, margin, level, currency: inp.country === 'uk' ? 'GBP' : 'EUR' };
}

/** Compara varios coches con el mismo viaje. Cada entrada: { modelId, variantId, country, price, year, co2? }. */
export function compareCars(base, entries, A, today) {
  return entries.map((e) => {
    const m = findModel(e.modelId), v = findVariant(m, e.variantId);
    const pick = e.country === base.country ? base.pick : (e.country === 'uk' ? 'london' : 'munich');
    const inp = { ...base, country: e.country, modelId: m.id, variantId: v.id, price: e.price, year: e.year, co2: Number.isFinite(e.co2) ? e.co2 : v.co2, pick,
      originProof: e.country === 'uk' ? base.originProof : false, privateSeller: e.country === 'de' ? base.privateSeller : false, noCoc: false };
    const R = buildAll(inp, A, today);
    const cheapest = R.order.map((k) => R.plans[k]).sort((a, b) => a.total - b.total)[0];
    const sel = R.plans[R.selKey], t = sel.tax;
    return { entry: e, m, v, R, plan: sel, cheapest, total: sel.total, taxes: t.duty + t.iva + t.iedmt + t.itp, fees: t.feesTotal, travel: sel.travel, priceEUR: t.priceEUR, rate: t.rate,
      warns: R.warns.filter((w) => w[0] === 'bad').map((w) => w[1]) };
  });
}

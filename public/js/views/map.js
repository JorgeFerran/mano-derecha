/** Mapa esquemático SVG de la ruta. */
import { esc } from '../util.js';
import { PATHS, FOLK, PT } from '../data/places.js';
import { polyAt, pathKey } from '../engine/geo.js';

function section(R, km) {
  const { route, co } = R;
  const pts = PATHS[pathKey(co, route.border)].map((p) => [p[1], p[2]]);
  const o = [R.orig.lat, R.orig.lon], e = [R.es.lat, R.es.lon];
  const first = route.first, frEnd = first + route.fr;
  if (km <= first) return polyAt([o, co === 'uk' ? FOLK : pts[0]], first > 0 ? km / first : 0);
  if (km <= frEnd) return polyAt(pts, (km - first) / route.fr);
  return polyAt([pts[pts.length - 1], e], route.sp > 0 ? (km - frEnd) / route.sp : 1);
}

export function mapSVG(R, pl) {
  const W = 640, Hh = 420, pad = 46, co = R.co, route = R.route;
  const o = [R.orig.lat, R.orig.lon], e = [R.es.lat, R.es.lon];
  let full = [], marks = [], seaPath = null;
  if (pl.kind === 'ferry') {
    const pr = pl.pr; full = [o, PT.port, pr.pp, e]; seaPath = [PT.port, pr.pp];
    marks = [{ p: o, c: 'start', l: R.orig.name }, { p: PT.port, c: 'hotel', l: 'Portsmouth' }, { p: pr.pp, c: 'cross', l: pr.port }, { p: e, c: 'end', l: R.es.name }];
  } else if (pl.kind === 'carrier') {
    full = [o, e]; marks = [{ p: o, c: 'start', l: R.orig.name }, { p: e, c: 'end', l: R.es.name }];
  } else {
    const pts = PATHS[pathKey(co, route.border)].map((p) => [p[1], p[2]]);
    full = [o]; if (co === 'uk') full.push(FOLK); full = full.concat(pts); full.push(e);
    pl.ev.forEach((ev) => {
      if (ev.km == null) return;
      if (['fuel', 'rest', 'hotel', 'cross'].includes(ev.type)) marks.push({ p: section(R, Math.min(ev.km, route.total)), c: ev.type });
    });
    marks.unshift({ p: o, c: 'start', l: R.orig.name }); marks.push({ p: e, c: 'end', l: R.es.name });
  }
  const names = [];
  if (pl.kind === 'road') PATHS[pathKey(co, route.border)].forEach((p, i, a) => { if (i > 0 && i < a.length - 1) names.push({ p: [p[1], p[2]], l: p[0] }); });
  let lat0 = 1e9, lat1 = -1e9, lon0 = 1e9, lon1 = -1e9;
  full.forEach((p) => { lat0 = Math.min(lat0, p[0]); lat1 = Math.max(lat1, p[0]); lon0 = Math.min(lon0, p[1]); lon1 = Math.max(lon1, p[1]); });
  const k = Math.cos((lat0 + lat1) / 2 * Math.PI / 180);
  const w = (lon1 - lon0) * k || 1, h = (lat1 - lat0) || 1;
  const sc = Math.min((W - 2 * pad) / w, (Hh - 2 * pad) / h);
  const ox = (W - w * sc) / 2, oy = (Hh - h * sc) / 2;
  const X = (p) => ox + (p[1] - lon0) * k * sc, Y = (p) => oy + (lat1 - p[0]) * sc;
  const pstr = (a) => a.map((p, i) => (i ? 'L' : 'M') + X(p).toFixed(1) + ' ' + Y(p).toFixed(1)).join(' ');
  let g = '';
  for (let i = 1; i < 8; i++) g += `<line class="m-grid" x1="${W * i / 8}" y1="0" x2="${W * i / 8}" y2="${Hh}"/>`;
  for (let j = 1; j < 6; j++) g += `<line class="m-grid" x1="0" y1="${Hh * j / 6}" x2="${W}" y2="${Hh * j / 6}"/>`;
  const d = pstr(full);
  let s = `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Mapa esquemático de la ruta de ${esc(R.orig.name)} a ${esc(R.es.name)}">${g}<path class="m-out" d="${d}"/>`;
  if (pl.kind === 'carrier') s += `<path class="m-sea" d="${d}"/>`;
  else { s += `<path class="m-road" d="${d}"/><path class="m-dash" d="${d}"/>`; if (seaPath) s += `<path class="m-sea" d="${pstr(seaPath)}"/>`; }
  names.forEach((n) => { s += `<text class="maplbl" x="${(X(n.p) + 9).toFixed(1)}" y="${(Y(n.p) + 4).toFixed(1)}">${esc(n.l)}</text>`; });
  marks.forEach((m) => {
    const cx = X(m.p), cy = Y(m.p), r = (m.c === 'start' || m.c === 'end') ? 9 : 6;
    s += `<circle class="m-${m.c}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}"/>`;
    if (m.l) { const right = cx < W / 2; s += `<text class="maplbl hi" x="${(right ? cx + 14 : cx - 14).toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="${right ? 'start' : 'end'}">${esc(m.l)}</text>`; }
  });
  return s + '</svg>';
}

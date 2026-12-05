/** Distancias, rutas por carretera y reloj de conducción. */
import { FOLK, PT, FR_F, PATHS, SPEED } from '../data/places.js';

export function hav(a, b, c, d) {
  const R = 6371, t = Math.PI / 180, dl = (c - a) * t, dn = (d - b) * t;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin(dn / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export function r10(n) { return Math.max(10, Math.round(n / 10) * 10); }

/** Elige la frontera (Irún o La Jonquera) que da la ruta más corta. */
export function drivingRoute(co, orig, es) {
  let best = null;
  for (const b of ['irun', 'jonq']) {
    let first, st;
    if (co === 'uk') { first = hav(orig.lat, orig.lon, FOLK[0], FOLK[1]) * 1.25; st = 'calais'; }
    else { first = hav(orig.lat, orig.lon, PT.kehl[0], PT.kehl[1]) * 1.2; st = 'kehl'; }
    const fr = hav(PT[st][0], PT[st][1], PT[b][0], PT[b][1]) * FR_F[st][b];
    const sp = hav(PT[b][0], PT[b][1], es.lat, es.lon) * 1.25;
    const total = first + fr + sp;
    if (!best || total < best.total) best = { border: b, first, fr, sp, total };
  }
  return best;
}

export function portRoute(orig, es) {
  const b = hav(PT.bilbaoPort[0], PT.bilbaoPort[1], es.lat, es.lon), s = hav(PT.santPort[0], PT.santPort[1], es.lat, es.lon);
  return {
    ukPort: hav(orig.lat, orig.lon, PT.port[0], PT.port[1]) * 1.25,
    esPort: Math.max(8, Math.min(b, s) * 1.25),
    port: b <= s ? 'Bilbao' : 'Santander',
    pp: b <= s ? PT.bilbaoPort : PT.santPort,
  };
}

/** Convierte km recorridos en horas al volante y al revés, con velocidad media por país. */
export function mkClock(segs) {
  const cum = []; let km = 0, h = 0;
  segs.forEach((s) => { cum.push({ k0: km, h0: h, sp: SPEED[s.key] }); km += s.km; h += s.km / SPEED[s.key]; });
  return {
    total: km, H: h,
    km2h(k) { for (let i = cum.length - 1; i >= 0; i--) if (k >= cum[i].k0) return cum[i].h0 + (k - cum[i].k0) / cum[i].sp; return 0; },
    h2km(x) { for (let i = cum.length - 1; i >= 0; i--) if (x >= cum[i].h0) return cum[i].k0 + (x - cum[i].h0) * cum[i].sp; return 0; },
  };
}

export function polyLen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += hav(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]); return L; }
export function polyAt(p, f) {
  f = Math.max(0, Math.min(1, f));
  const L = polyLen(p), t = f * L; let a = 0;
  for (let i = 1; i < p.length; i++) {
    const seg = hav(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]);
    if (t <= a + seg || i === p.length - 1) {
      const u = seg > 0 ? (t - a) / seg : 0;
      return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u];
    }
    a += seg;
  }
  return p[p.length - 1];
}

export function pathKey(co, border) { return (co === 'uk' ? 'uk' : 'de') + '-' + border; }

export function frPoints(co, border) {
  const pts = PATHS[pathKey(co, border)], out = [];
  let a = 0, L = 0;
  for (let i = 1; i < pts.length; i++) L += hav(pts[i - 1][1], pts[i - 1][2], pts[i][1], pts[i][2]);
  for (let i = 0; i < pts.length; i++) {
    if (i > 0) a += hav(pts[i - 1][1], pts[i - 1][2], pts[i][1], pts[i][2]);
    out.push({ name: pts[i][0], lat: pts[i][1], lon: pts[i][2], f: L > 0 ? a / L : 0 });
  }
  return out;
}

/** Fechas (siempre a mediodía UTC para no cambiar de día con el huso), temporada y vuelos. */
export function addDays(d, n) { const x = new Date(d.getTime()); x.setUTCDate(x.getUTCDate() + n); return x; }
export function parseDate(s) { const p = String(s).split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)); }
export function isoDate(d) { return d.toISOString().slice(0, 10); }
export function diffDays(a, b) { return Math.round((b - a) / 86400000); }
export function fmtDay(d) { return d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }); }
export function todayDate() { return parseDate(isoDate(new Date())); }
export function thisYear() { return new Date().getUTCFullYear(); }

export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(y, mo - 1, da, 12));
}

const MONTH_F = [0.85, 0.82, 0.95, 1.10, 1.00, 1.10, 1.35, 1.45, 1.05, 0.95, 0.85, 1.00];
const DOW_F = [1.10, 1.00, 0.90, 0.90, 1.00, 1.10, 0.95];

export function seasonFactor(d) {
  let f = MONTH_F[d.getUTCMonth()];
  const md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  if (md >= 1220 || md <= 106) f = Math.max(f, 1.35);
  if (Math.abs(diffDays(easter(d.getUTCFullYear()), d)) <= 6) f = Math.max(f, 1.3);
  return f;
}
export function leadFactor(n) { if (n < 3) return 1.6; if (n < 7) return 1.4; if (n < 14) return 1.25; if (n < 28) return 1.1; if (n < 90) return 1.0; return 0.95; }
export function flightEst(d, today, base) { return base * seasonFactor(d) * DOW_F[d.getUTCDay()] * leadFactor(diffDays(today, d)); }

/** Ferry Portsmouth → España: orientativo, 2 salidas por semana (jueves y domingo). */
export function nextSailing(d) {
  for (let i = 0; i < 8; i++) {
    const x = addDays(d, i), w = x.getUTCDay();
    if (w === 4 || w === 0) return { date: x, dep: w === 4 ? 19 : 22 };
  }
}

export function fmtClock(c) {
  let plus = 0;
  while (c >= 24) { c -= 24; plus++; }
  while (c < 0) { c += 24; plus--; }
  let h = Math.floor(c), m = Math.round((c - h) * 60);
  if (m === 60) { h++; m = 0; }
  if (h >= 24) { h -= 24; plus++; }
  return { t: (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m, plus };
}
export function fmtDur(h) { const m = Math.round(h * 60), hh = Math.floor(m / 60), mm = m % 60; return hh + ' h' + (mm ? ' ' + (mm < 10 ? '0' : '') + mm + ' min' : ''); }

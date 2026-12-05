/**
 * Precio orientativo de segunda mano por versión, año y país.
 * Parte de la tabla de referencia y ajusta por edad con una curva de depreciación
 * sencilla: fuerte los primeros años, casi plana después y estable en clásicos.
 */
import { PRICE_REF, PRICE_REVIEWED } from '../data/market-prices.js';

const SPREAD = 0.2; // ±20 %: el rango habitual entre un coche cansado y uno muy cuidado

/** Índice de valor según la edad del coche (1 = nuevo). */
function ageIndex(age, ev) {
  const fast = ev ? 0.87 : 0.9;
  const a = Math.max(0, age);
  if (a <= 15) return fast ** a;
  return fast ** 15 * 0.98 ** (Math.min(a, 25) - 15);
}

const round = (x) => (x < 5000 ? Math.round(x / 50) * 50 : Math.round(x / 100) * 100);

/**
 * @returns {null | { year, refYear, classic, reviewed, uk:{low,mid,high}, de:{...}, es:{...} }}
 *   uk en libras; de y es en euros.
 */
export function estimatePrice(model, variant, year, thisYear = new Date().getFullYear()) {
  const ref = PRICE_REF[model.id + ':' + variant.id];
  if (!ref) return null;
  const [refYear, uk, de, es] = ref;
  const y = Math.max(variant.y[0], Math.min(Number(year) || refYear, variant.y[1], thisYear));
  const classic = thisYear - refYear > 25;
  const ev = variant.fuel === 'ev';
  const f = classic ? 1 : ageIndex(thisYear - y, ev) / ageIndex(thisYear - refYear, ev);
  const band = (p) => { const mid = p * f; return { low: round(mid * (1 - SPREAD)), mid: round(mid), high: round(mid * (1 + SPREAD)) }; };
  return { year: y, refYear, classic, reviewed: PRICE_REVIEWED, uk: band(uk), de: band(de), es: band(es) };
}

/** Precio para el país de compra ('uk' en £, 'de' en €). */
export function refPrice(model, variant, year, country, thisYear) {
  const e = estimatePrice(model, variant, year, thisYear);
  return e ? e[country === 'uk' ? 'uk' : 'de'].mid : null;
}

/** Estado de la interfaz, compartido por todas las vistas. */
import { findModel, findVariant } from './engine/plan.js';
import { UKC, DEC } from './data/places.js';
import { parseDate, thisYear } from './engine/dates.js';

export const state = {
  tab: 'viaje', step: 0, done: false, editing: false,
  country: 'uk', modelId: 'mx5', variantId: 'nc', year: 2015, priceUK: 6000, priceDE: 8000,
  city: 'madrid', pick: null, date: null, crew: 'solo', priority: 'balanced', how: 'auto', pace: 'auto', channel: 'auto', sel: null, ov: {},
  originProof: false, privateSeller: false, noCoc: false, compare: NaN, co2: null, adv: false,
  q: '', onlyFavs: false, trCountry: 'uk', msg: '', checks: {}, phase: 'before', faqCat: 'Todas',
  // servidor
  user: null, favorites: [], calcs: [], prices: null, base: {},
  // cuenta
  authMode: 'login', resetToken: null, authMsg: '', authErr: '', busy: false, sessions: null, saveMsg: '',
};

/** Pasos del asistente; algunos solo aparecen según las respuestas. */
export const STEPS = [
  { id: 'country', label: 'Compra' }, { id: 'car', label: 'Coche' }, { id: 'city', label: 'Tu ciudad' }, { id: 'date', label: 'Fecha' },
  { id: 'crew', label: 'Viajeros' }, { id: 'prio', label: 'Prioridad' }, { id: 'how', label: 'Cómo' },
  { id: 'pace', label: 'Ritmo', when: () => state.how === 'drive' || state.how === 'auto' },
  { id: 'chan', label: 'Canal', when: () => state.country === 'uk' && (state.how === 'drive' || state.how === 'auto') },
];
export function activeSteps() { return STEPS.filter((s) => !s.when || s.when()); }
export function stepIndex(id) { const a = activeSteps(); const i = a.findIndex((s) => s.id === id); return i < 0 ? 0 : i; }
export function pickList() { return state.country === 'uk' ? UKC : DEC; }
export function defaultPick() { return state.country === 'uk' ? 'london' : 'munich'; }
export function syncYear() { const v = findVariant(findModel(state.modelId), state.variantId); state.year = Math.min(v.y[1], thisYear()); state.co2 = null; }
export function curPrice() { return state.country === 'uk' ? state.priceUK : state.priceDE; }

export function readInp() {
  const m = findModel(state.modelId), v = findVariant(m, state.variantId);
  const crew = { solo: [1, 1], duo1: [2, 1], duo2: [2, 2] }[state.crew] || [1, 1];
  const pk = pickList()[state.pick] ? state.pick : defaultPick();
  return { country: state.country, modelId: m.id, variantId: v.id, year: state.year, price: curPrice(), co2: state.co2 != null ? state.co2 : v.co2,
    city: state.city, pick: pk, people: crew[0], drivers: crew[1], priority: state.priority, how: state.how, pace: state.pace, channel: state.channel,
    originProof: state.originProof, privateSeller: state.privateSeller, noCoc: state.noCoc, compare: state.compare, date: parseDate(state.date) };
}

/** Campos del estado que se guardan con un cálculo. */
export const SAVED_FIELDS = ['country', 'modelId', 'variantId', 'year', 'priceUK', 'priceDE', 'city', 'pick', 'date', 'crew', 'priority', 'how', 'pace', 'channel',
  'originProof', 'privateSeller', 'noCoc', 'compare', 'co2', 'ov', 'sel'];
export function snapshotInputs() {
  const o = {};
  for (const k of SAVED_FIELDS) o[k] = state[k];
  if (!Number.isFinite(o.compare)) o.compare = null;
  return o;
}
export function restoreInputs(inputs) {
  for (const k of SAVED_FIELDS) if (inputs[k] !== undefined) state[k] = inputs[k];
  if (state.compare == null) state.compare = NaN;
  state.ov = state.ov || {};
}

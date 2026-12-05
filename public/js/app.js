/** Arranque, navegación y eventos de la interfaz. */
import { state, activeSteps, stepIndex, syncYear, curPrice, snapshotInputs, restoreInputs } from './state.js';
import { $, esc, ic } from './util.js';
import { api } from './api.js';
import { findModel } from './engine/plan.js';
import { addDays, isoDate, parseDate, diffDays, todayDate, fmtDay } from './engine/dates.js';
import { renderViaje, compute, currentPlan, summaryText } from './views/viaje.js';
import { renderCoches } from './views/coches.js';
import { renderTramites, refreshProgress } from './views/tramites.js';
import { renderAyuda, filterFaq } from './views/ayuda.js';
import { renderCuenta } from './views/cuenta.js';

const TABS = ['viaje', 'coches', 'tramites', 'ayuda', 'cuenta'];
const RENDER = { viaje: renderViaje, coches: renderCoches, tramites: renderTramites, ayuda: renderAyuda, cuenta: renderCuenta };

function render() { RENDER[state.tab](); }

function setTab(t, noHash) {
  if (!TABS.includes(t)) t = 'viaje';
  if (t !== state.tab) { state.authMsg = ''; state.authErr = ''; }
  state.tab = t;
  TABS.forEach((x) => {
    $('v-' + x).hidden = x !== t;
    const b = $('t-' + x);
    if (b) { if (x === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  });
  render();
  if (!noHash) { try { if (location.hash !== '#' + t) history.replaceState(null, '', '#' + t); } catch { /* sin historial */ } }
  window.scrollTo(0, 0);
}

function renderHeader() {
  const b = $('t-cuenta');
  b.innerHTML = '<span>' + ic('user', 16) + ' ' + (state.user ? esc(state.user.name.split(' ')[0]) : 'Entrar') + '</span>';
  b.setAttribute('aria-label', state.user ? 'Tu cuenta (' + state.user.name + ')' : 'Entrar o crear cuenta');
}

/* ---------- datos del servidor ---------- */
async function loadPrices() {
  try {
    const p = await api.get('/prices');
    state.prices = p;
    state.base = {};
    p.items.forEach((i) => { state.base[i.key] = i.value; });
    if (state.tab === 'viaje' && state.done) renderViaje();
  } catch { /* sin servidor: se usan los valores de referencia del propio código */ }
}

async function loadUserData() {
  if (!state.user) return;
  try {
    const [f, c, ch] = await Promise.all([api.get('/me/favorites'), api.get('/me/calculations'), api.get('/me/checklist')]);
    state.favorites = f.favorites;
    state.calcs = c.calculations;
    // Une lo marcado en este dispositivo antes de entrar con lo guardado en la cuenta.
    const merged = { ...ch.checks, ...state.checks };
    const changed = Object.keys(merged).length !== Object.keys(ch.checks).length;
    state.checks = merged; saveChecksLocal();
    if (changed) await api.put('/me/checklist', { checks: merged });
  } catch (e) { state.authErr = e.message; }
  render();
}

async function onSignedIn(user, msg) {
  state.user = user; state.authErr = ''; state.authMsg = msg || ''; state.resetToken = null; state.sessions = null; state.devLink = null;
  renderHeader();
  await loadUserData();
}

function onSignedOut(msg) {
  state.user = null; state.favorites = []; state.calcs = []; state.sessions = null; state.onlyFavs = false;
  state.authMode = 'login'; state.authMsg = msg || ''; state.authErr = '';
  renderHeader(); render();
}

/* ---------- progreso de trámites ---------- */
function saveChecksLocal() { try { localStorage.setItem('md-checks', JSON.stringify(state.checks)); } catch { /* modo privado */ } }
function loadChecksLocal() { try { const s = localStorage.getItem('md-checks'); if (s) state.checks = JSON.parse(s) || {}; } catch { /* nada */ } }
let checkTimer = null;
function saveChecks() {
  saveChecksLocal();
  if (!state.user) return;
  clearTimeout(checkTimer);
  checkTimer = setTimeout(() => api.put('/me/checklist', { checks: state.checks }).catch(() => {}), 600);
}

/* ---------- acciones ---------- */
async function run(fn) {
  if (state.busy) return;
  state.busy = true; state.authErr = ''; state.authMsg = ''; render();
  try { await fn(); } catch (e) {
    if (e.status === 401 && state.user) onSignedOut('Tu sesión ha caducado. Vuelve a entrar.');
    else state.authErr = e.message;
  } finally { state.busy = false; render(); }
}

async function saveCalculation() {
  const c = compute(); if (c.err) return;
  const R = c.R, pl = currentPlan(R);
  const title = R.m.make + ' ' + R.m.name + ' · ' + (R.co === 'uk' ? 'Reino Unido' : 'Alemania') + ' → ' + R.es.name;
  state.saveMsg = '';
  await run(async () => {
    const res = await api.post('/me/calculations', {
      title,
      inputs: snapshotInputs(),
      summary: { total: Math.round(pl.total), plan: pl.name, route: R.orig.name + ' → ' + R.es.name + ' · ' + fmtDay(R.d0), car: R.m.make + ' ' + R.m.name + ' ' + R.v.label },
    });
    state.calcs.unshift(res.calculation);
    state.saveMsg = 'Guardado en tu cuenta.';
  });
  if (state.authErr) { state.saveMsg = state.authErr; state.authErr = ''; render(); }
}

function openCalculation(id) {
  const c = state.calcs.find((x) => x.id === id);
  if (!c) return;
  restoreInputs(c.inputs);
  // Si la fecha guardada ya pasó, se mueve a dentro de 30 días.
  if (!state.date || diffDays(todayDate(), parseDate(state.date)) < 1) state.date = isoDate(addDays(todayDate(), 30));
  state.done = true; state.editing = false; state.saveMsg = '';
  setTab('viaje');
}

async function toggleFavorite(id) {
  const on = state.favorites.includes(id);
  await run(async () => {
    if (on) { await api.del('/me/favorites/' + id); state.favorites = state.favorites.filter((x) => x !== id); }
    else { await api.put('/me/favorites/' + id); state.favorites.unshift(id); }
  });
}

function copySummary(btn) {
  const c = compute(); if (c.err) return;
  const txt = summaryText(c.R, currentPlan(c.R), c.inp), lab = btn.querySelector('span');
  const done = (ok) => { lab.textContent = ok ? 'Copiado' : 'No se pudo copiar'; setTimeout(() => { lab.textContent = 'Copiar resumen para mi gestor'; }, 2000); };
  navigator.clipboard?.writeText(txt).then(() => done(true), () => done(false)) ?? done(false);
}

/* ---------- navegación del asistente ---------- */
function goStep(i) { state.step = Math.max(0, i); state.msg = ''; renderViaje(); }
function validateStep(id) {
  if (id === 'car') { if (!(curPrice() > 0)) return 'Pon el precio del coche.'; if (!(state.year > 1900)) return 'Pon el año del coche.'; }
  if (id === 'date') { const d = state.date ? parseDate(state.date) : null; if (!d || isNaN(d) || diffDays(todayDate(), d) < 1) return 'Elige una fecha a partir de mañana.'; }
  return '';
}
function finish() { state.done = true; state.editing = false; state.sel = null; state.msg = ''; state.saveMsg = ''; renderViaje(); window.scrollTo(0, 0); }

const formData = (form) => Object.fromEntries(new FormData(form).entries());

async function onSubmit(e) {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  const kind = form.getAttribute('data-form'), d = formData(form);
  if (kind === 'login') await run(async () => { const r = await api.post('/auth/login', { email: d.email, password: d.password, remember: !!d.remember }); await onSignedIn(r.user); });
  else if (kind === 'register') await run(async () => { const r = await api.post('/auth/register', { name: d.name, email: d.email, password: d.password, remember: !!d.remember }); await onSignedIn(r.user, '¡Cuenta creada! Ya puedes guardar cálculos y favoritos.'); });
  else if (kind === 'forgot') await run(async () => { const r = await api.post('/auth/forgot', { email: d.email }); state.authMsg = r.message; state.devLink = r.devLink || null; });
  else if (kind === 'reset') await run(async () => {
    const r = await api.post('/auth/reset', { token: state.resetToken, password: d.password, remember: true });
    history.replaceState(null, '', '#cuenta');
    await onSignedIn(r.user, 'Contraseña cambiada. Has entrado con la nueva.');
  });
  else if (kind === 'profile') await run(async () => { const r = await api.patch('/auth/profile', { name: d.name }); state.user = r.user; renderHeader(); state.authMsg = 'Nombre guardado.'; });
  else if (kind === 'password') await run(async () => { await api.post('/auth/password', { current: d.current, next: d.next }); state.sessions = null; state.authMsg = 'Contraseña cambiada. Hemos cerrado tus otras sesiones.'; });
  else if (kind === 'delete') await run(async () => { await api.del('/auth/account', { password: d.delpw }); onSignedOut('Tu cuenta y todos sus datos se han borrado.'); });
}

function onClick(e) {
  const t = e.target.closest('[data-set],[data-go],[data-edit],[data-sel],[data-chan],[data-tab],[data-model],[data-variant],[data-phase],[data-faqcat],[data-auth],[data-calc-open],[data-calc-del]');
  if (!t) return;
  const a = activeSteps();
  if (t.hasAttribute('data-set')) {
    const k = t.getAttribute('data-set'), val = t.getAttribute('data-val');
    if (k === 'trCountry') { state.trCountry = val; renderTramites(); return; }
    const cur = a[Math.min(state.step, a.length - 1)];
    if (k === 'country') { if (state.country !== val) { state.country = val; state.pick = null; if (val === 'de' && state.how === 'ferry') state.how = 'auto'; } }
    else state[k] = val;
    state.sel = null;
    if (state.editing) { finish(); return; }
    const na = activeSteps(), idx = na.findIndex((s) => s.id === cur.id);
    if (idx < na.length - 1) goStep(idx + 1); else finish();
    return;
  }
  if (t.hasAttribute('data-go')) {
    const g = t.getAttribute('data-go'), cur2 = a[Math.min(state.step, a.length - 1)];
    if (g === 'prev') goStep(state.step - 1);
    else if (g === 'next') { const m = validateStep(cur2.id); if (m) { state.msg = m; renderViaje(); } else goStep(state.step + 1); }
    else if (g === 'now' || g === 'finish') { const m = validateStep('car') || validateStep('date'); if (m) { state.msg = m; renderViaje(); } else finish(); }
    else if (g === 'back') { state.done = false; state.editing = true; state.step = 0; renderViaje(); window.scrollTo(0, 0); }
    else if (g === 'copy') copySummary(t);
    else if (g === 'save') saveCalculation();
    else if (g === 'usecar') { state.done = false; state.editing = false; state.step = 0; setTab('viaje'); }
    else if (g === 'fav') toggleFavorite(state.modelId);
    else if (g === 'onlyfavs') { state.onlyFavs = !state.onlyFavs; renderCoches(); }
    else if (g === 'resetov') { state.ov = {}; renderViaje(); }
    else if (g === 'logout') run(async () => { await api.post('/auth/logout'); onSignedOut('Has cerrado la sesión.'); });
    else if (g === 'loadsessions') run(async () => { state.sessions = (await api.get('/auth/sessions')).sessions; });
    else if (g === 'closeothers') run(async () => { await api.post('/auth/sessions/close-others'); state.sessions = (await api.get('/auth/sessions')).sessions; state.authMsg = 'Has cerrado las demás sesiones.'; });
    else if (g === 'refreshprices') run(async () => { const r = await api.post('/prices/refresh'); state.prices = r; state.base = {}; r.items.forEach((i) => { state.base[i.key] = i.value; }); state.authMsg = r.results.filter((x) => x.ok).length + ' de ' + r.results.length + ' fuentes actualizadas.'; });
    else if (g === 'showpw') { const inp = $(t.getAttribute('data-for')); if (inp) { const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; t.textContent = show ? 'Ocultar' : 'Ver'; } }
    return;
  }
  if (t.hasAttribute('data-auth')) { state.authMode = t.getAttribute('data-auth'); state.resetToken = null; state.authErr = ''; state.authMsg = ''; state.devLink = null; renderCuenta(); return; }
  if (t.hasAttribute('data-calc-open')) { openCalculation(Number(t.getAttribute('data-calc-open'))); return; }
  if (t.hasAttribute('data-calc-del')) {
    const id = Number(t.getAttribute('data-calc-del'));
    if (!confirm('¿Borrar este cálculo guardado?')) return;
    run(async () => { await api.del('/me/calculations/' + id); state.calcs = state.calcs.filter((x) => x.id !== id); });
    return;
  }
  if (t.hasAttribute('data-phase')) { state.phase = t.getAttribute('data-phase'); renderTramites(); window.scrollTo(0, 0); return; }
  if (t.hasAttribute('data-faqcat')) { state.faqCat = t.getAttribute('data-faqcat'); document.querySelectorAll('[data-faqcat]').forEach((c) => c.setAttribute('aria-pressed', c.getAttribute('data-faqcat') === state.faqCat)); filterFaq(); return; }
  if (t.hasAttribute('data-edit')) { state.done = false; state.editing = true; goStep(stepIndex(t.getAttribute('data-edit'))); window.scrollTo(0, 0); return; }
  if (t.hasAttribute('data-sel')) { state.sel = t.getAttribute('data-sel'); renderViaje(); return; }
  if (t.hasAttribute('data-chan')) { state.channel = t.getAttribute('data-chan'); renderViaje(); return; }
  if (t.hasAttribute('data-tab')) { setTab(t.getAttribute('data-tab')); return; }
  if (t.hasAttribute('data-model')) {
    state.modelId = t.getAttribute('data-model'); state.variantId = findModel(state.modelId).variants[0].id; syncYear();
    if (t.hasAttribute('data-tab-after')) setTab('coches'); else renderCoches();
    return;
  }
  if (t.hasAttribute('data-variant')) { state.variantId = t.getAttribute('data-variant'); syncYear(); renderCoches(); }
}

const num = (el) => parseFloat(el.value);
function onInput(e) {
  const id = e.target.id;
  if (id === 'q') { state.q = e.target.value; state.qFocus = true; renderCoches(); }
  else if (id === 'w-year') state.year = num(e.target);
  else if (id === 'w-price') { if (state.country === 'uk') state.priceUK = num(e.target); else state.priceDE = num(e.target); }
  else if (id === 'w-date') state.date = e.target.value;
  else if (id === 'faq-q') filterFaq();
}
function onChange(e) {
  const id = e.target.id, tg = e.target;
  if (id === 'w-model') { state.modelId = tg.value; state.variantId = findModel(tg.value).variants[0].id; syncYear(); renderViaje(); }
  else if (id === 'w-variant') { state.variantId = tg.value; syncYear(); renderViaje(); }
  else if (id === 'w-city') state.city = tg.value;
  else if (id === 'w-date') state.date = tg.value;
  else if (tg.getAttribute?.('data-chk')) { const ck = tg.getAttribute('data-chk'); if (tg.checked) state.checks[ck] = true; else delete state.checks[ck]; saveChecks(); refreshProgress(); }
  else if (id === 'x-pick') { state.pick = tg.value; renderViaje(); }
  else if (id === 'x-year') { state.year = num(tg); renderViaje(); }
  else if (id === 'x-co2') { state.co2 = num(tg); renderViaje(); }
  else if (id === 'x-compare') { state.compare = num(tg); renderViaje(); }
  else if (id === 'x-origin') { state.originProof = tg.checked; renderViaje(); }
  else if (id === 'x-private') { state.privateSeller = tg.checked; renderViaje(); }
  else if (id === 'x-nococ') { state.noCoc = tg.checked; renderViaje(); }
  else if (tg.getAttribute?.('data-ak')) { const v = num(tg); const k = tg.getAttribute('data-ak'); if (Number.isFinite(v)) { if (v === state.base[k]) delete state.ov[k]; else state.ov[k] = v; } renderViaje(); }
}

function readHash() {
  const h = location.hash.replace('#', '');
  if (h.startsWith('reset=')) { state.resetToken = h.slice(6); state.authMode = 'reset'; return 'cuenta'; }
  return TABS.includes(h) ? h : null;
}

async function init() {
  state.date = isoDate(addDays(todayDate(), 30));
  syncYear(); loadChecksLocal();
  const app = $('app');
  app.addEventListener('click', onClick);
  app.addEventListener('input', onInput);
  app.addEventListener('change', onChange);
  app.addEventListener('submit', onSubmit);
  app.addEventListener('toggle', (e) => { if (e.target?.id === 'adv') state.adv = e.target.open; }, true);
  TABS.forEach((x) => $('t-' + x).addEventListener('click', () => setTab(x)));
  window.addEventListener('hashchange', () => { const h = readHash(); if (h && h !== state.tab) setTab(h, true); else if (h === 'cuenta') renderCuenta(); });
  renderHeader();
  setTab(readHash() || 'viaje', true);
  loadPrices();
  try {
    const me = await api.get('/auth/me');
    if (me.user) await onSignedIn(me.user);
  } catch { /* sin servidor */ }
}

init();

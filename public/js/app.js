/** Arranque, navegación y eventos de la interfaz. */
import { state, activeSteps, stepIndex, syncYear, applyRefPrice, curPrice, snapshotInputs, restoreInputs, CMP_MAX, loadCmp, saveCmp, saveInputsLocal, loadInputsLocal } from './state.js';
import { $, esc, ic } from './util.js';
import { api } from './api.js';
import { findModel } from './engine/plan.js';
import { MODELS } from './data/models.js';
import { addDays, isoDate, parseDate, diffDays, todayDate, fmtDay } from './engine/dates.js';
import { parseEsPlate } from './engine/esplate.js';
import { renderHero } from './views/hero.js';
import { refHint, renderViaje, compute, currentPlan, summaryText } from './views/viaje.js';
import { renderCoches } from './views/coches.js';
import { renderTramites, refreshProgress } from './views/tramites.js';
import { renderAyuda, filterFaq, renderAsk } from './views/ayuda.js';
import { buildIcs, downloadText } from './ics.js';
import { renderCuenta } from './views/cuenta.js';

const TABS = ['viaje', 'coches', 'tramites', 'ayuda', 'cuenta'];
const RENDER = { viaje: renderViaje, coches: renderCoches, tramites: renderTramites, ayuda: renderAyuda, cuenta: renderCuenta };

function render() { RENDER[state.tab](); if (state.tab === 'viaje') saveInputsLocal(); }

/** Cuenta la visita a una sección (sin cookies; ver server/visits.js). Solo una vez por sección y carga. */
const seen = new Set();
function countVisit(page) {
  if (seen.has(page) || location.hostname === 'localhost' && !/[?&]contar/.test(location.search)) return;
  const first = !seen.size; seen.add(page);
  fetch('/api/visit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ page, first, ref: first ? document.referrer : '' }) }).catch(() => {});
}

function setTab(t, noHash) {
  if (!TABS.includes(t)) t = 'viaje';
  countVisit(state.shared && t === 'viaje' ? 'compartido' : t);
  if (t !== state.tab) { state.authMsg = ''; state.authErr = ''; }
  // Portada grande solo al empezar; si ya hay un viaje en marcha, franja pequeña para ir al grano.
  if (t !== state.tab || !$('hero').innerHTML) renderHero(t, t === 'viaje' && (state.done || state.editing || state.step > 0));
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
    const [f, c, ch, al, sh] = await Promise.all([api.get('/me/favorites'), api.get('/me/calculations'), api.get('/me/checklist'), api.get('/me/alerts'), api.get('/shares/mine')]);
    state.favorites = f.favorites;
    state.calcs = c.calculations;
    state.alerts = al.alerts;
    state.myShares = sh.shares;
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
  state.alerts = []; state.myShares = []; state.admin = null; state.adminPrices = null; state.aAnswer = ''; state.aQ = '';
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

/* ---------- matrícula británica ---------- */
async function lookupPlate(reg) {
  state.vReg = reg; state.vErr = ''; state.vBusy = true; state.vData = null; renderCoches();
  try { state.vData = await api.get('/vehicle/' + encodeURIComponent(reg.replace(/\s+/g, ''))); }
  catch (e) { state.vErr = e.message; }
  finally { state.vBusy = false; renderCoches(); }
}
function usePlate() {
  const d = state.vData; if (!d) return;
  state.country = 'uk'; state.pick = null;
  if (d.match) { state.modelId = d.match.modelId; state.variantId = d.match.variantId; state.wBrand = ''; }
  syncYear();
  if (d.vehicle.year) { state.year = d.vehicle.year; applyRefPrice(); }
  if (d.vehicle.co2 != null) state.co2 = d.vehicle.co2;
  state.shared = null; state.done = false; state.editing = true; state.step = stepIndex('car');
  setTab('viaje');
}

/* ---------- comparador ---------- */
function cmpAdd() {
  if (state.cmp.length >= CMP_MAX) return;
  state.cmp.push({ modelId: state.modelId, variantId: state.variantId, country: state.country, price: curPrice(), year: state.year });
  saveCmp(); renderCoches();
  document.getElementById('cmp')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function cmpUse(i) {
  const e = state.cmp[i]; if (!e) return;
  state.country = e.country; state.modelId = e.modelId; state.variantId = e.variantId; syncYear(); state.year = e.year; state.pick = null; state.priceAuto = false;
  if (e.country === 'uk') state.priceUK = e.price; else state.priceDE = e.price;
  state.shared = null; state.done = true; state.editing = false; state.sel = null;
  setTab('viaje');
}

/* ---------- exportar y compartir ---------- */
function currentTitle(R) { return R.m.make + ' ' + R.m.name + ' · ' + (R.co === 'uk' ? 'Reino Unido' : 'Alemania') + ' → ' + R.es.name; }
function printPlan() {
  // Abre los desplegables para que salgan en el PDF y los deja como estaban.
  const closed = [...document.querySelectorAll('#v-viaje details:not([open])')];
  closed.forEach((d) => { d.open = true; });
  window.addEventListener('afterprint', () => closed.forEach((d) => { d.open = false; }), { once: true });
  window.print();
}
async function sharePlan() {
  const c = compute(); if (c.err) return;
  const pl = currentPlan(c.R);
  state.shareMsg = ''; state.shareUrl = '';
  try {
    const r = await api.post('/shares', { title: currentTitle(c.R), inputs: snapshotInputs(), summary: { total: Math.round(pl.total), plan: pl.name, route: c.R.orig.name + ' → ' + c.R.es.name + ' · ' + fmtDay(c.R.d0) } });
    state.shareUrl = r.url;
    if (state.user) state.myShares.unshift({ token: r.token, title: currentTitle(c.R), summary: { total: Math.round(pl.total) }, views: 0, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + r.days * 86400e3).toISOString() });
    if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: 'Mano Derecha', text: currentTitle(c.R), url: r.url }).catch(() => {});
  } catch (e) { state.shareMsg = e.message; }
  renderViaje();
}
function downloadIcs() {
  const c = compute(); if (c.err) return;
  const pl = currentPlan(c.R);
  const name = 'importar-' + (c.R.m.make + '-' + c.R.m.name).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.ics';
  downloadText(name, buildIcs(c.R, pl), 'text/calendar;charset=utf-8');
}
async function openShared(token) {
  try {
    const s = await api.get('/shares/' + encodeURIComponent(token));
    restoreInputs(s.inputs);
    if (!state.date || diffDays(todayDate(), parseDate(state.date)) < 1) state.date = isoDate(addDays(todayDate(), 30));
    state.shared = { title: s.title, createdAt: s.createdAt };
    state.done = true; state.editing = false; state.shareUrl = '';
  } catch (e) {
    state.shared = null; state.msg = e.message;
  }
  setTab('viaje');
}

/* ---------- asistente ---------- */
async function ask(q) {
  q = String(q || '').trim();
  if (q.length < 3) { state.aErr = 'Escribe tu pregunta.'; renderAsk(); return; }
  state.aQ = q; state.aBusy = true; state.aErr = ''; state.aAnswer = ''; renderAsk();
  let context = '';
  if (state.aUseCalc) { const c = compute(); if (!c.err) context = summaryText(c.R, currentPlan(c.R), c.inp); }
  try {
    const r = await api.post('/assistant', { question: q, context });
    state.aAnswer = r.answer; state.aRemaining = r.remaining;
  } catch (e) {
    if (e.status === 401) { onSignedOut('Tu sesión ha caducado. Vuelve a entrar.'); return; }
    state.aErr = e.message;
  } finally { state.aBusy = false; renderAsk(); }
}

/* ---------- administración ---------- */
async function loadAdmin() {
  const [stats, pr] = await Promise.all([api.get('/admin/stats'), api.get('/admin/prices')]);
  state.admin = stats; state.adminPrices = pr.items;
}
function applyPrices(p) { state.prices = p; state.base = {}; p.items.forEach((i) => { state.base[i.key] = i.value; }); }

/* ---------- sin conexión (PWA) ---------- */
function setOnline(on) {
  state.online = on;
  const b = $('offline');
  if (b) b.hidden = on;
}
function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('/sw.js').catch(() => { /* sin service worker: la app funciona igual con conexión */ });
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
  else if (kind === 'esplate') { state.esReg = String(d.reg || ''); state.esPlate = parseEsPlate(state.esReg); state.esCopied = false; if (state.esPlate.ok && !state.esKm.length) state.esKm = [{ date: '', km: NaN }, { date: '', km: NaN }]; renderCoches(); }
  else if (kind === 'vehicle') { const reg = String(d.reg || '').trim(); if (reg) await lookupPlate(reg); else { state.vErr = 'Escribe la matrícula.'; renderCoches(); } }
  else if (kind === 'ask') await ask(d.q);
  else if (kind === 'alert-fx' || kind === 'alert-rem') await run(async () => {
    const body = kind === 'alert-fx' ? { kind: d.kind, value: parseFloat(String(d.value).replace(',', '.')) } : { kind: 'reminder', date: d.date, note: d.note };
    const r = await api.post('/me/alerts', body); state.alerts.unshift(r.alert);
    state.authMsg = kind === 'alert-fx' ? 'Aviso creado: te escribiremos cuando la libra cruce ese valor.' : 'Recordatorio creado.';
  });
  else if (kind === 'adminprice') await run(async () => {
    const key = form.getAttribute('data-key');
    const r = await api.put('/admin/prices/' + encodeURIComponent(key), { value: parseFloat(String(d.value).replace(',', '.')), note: d.note });
    applyPrices(r); state.adminPrices = (await api.get('/admin/prices')).items; state.authMsg = 'Precio de referencia guardado.';
  });
  else if (kind === 'delete') await run(async () => { await api.del('/auth/account', { password: d.delpw }); onSignedOut('Tu cuenta y todos sus datos se han borrado.'); });
}

function onClick(e) {
  const t = e.target.closest('[data-set],[data-go],[data-edit],[data-sel],[data-chan],[data-tab],[data-model],[data-variant],[data-phase],[data-faqcat],[data-auth],[data-calc-open],[data-calc-del],[data-brand],[data-wbrand],[data-cmp-use],[data-cmp-del],[data-ask],[data-alert-del],[data-share-del],[data-price-reset],[data-eskm-del]');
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
    else if (g === 'back') { state.shared = null; state.shareUrl = ''; state.done = false; state.editing = true; state.step = 0; renderViaje(); window.scrollTo(0, 0); }
    else if (g === 'copy') copySummary(t);
    else if (g === 'save') saveCalculation();
    else if (g === 'usecar') { state.done = false; state.editing = false; state.step = 0; setTab('viaje'); }
    else if (g === 'fav') toggleFavorite(state.modelId);
    else if (g === 'onlyfavs') { state.onlyFavs = !state.onlyFavs; renderCoches(); }
    else if (g === 'resetov') { state.ov = {}; renderViaje(); }
    else if (g === 'logout') run(async () => { await api.post('/auth/logout'); onSignedOut('Has cerrado la sesión.'); });
    else if (g === 'loadsessions') run(async () => { state.sessions = (await api.get('/auth/sessions')).sessions; });
    else if (g === 'closeothers') run(async () => { await api.post('/auth/sessions/close-others'); state.sessions = (await api.get('/auth/sessions')).sessions; state.authMsg = 'Has cerrado las demás sesiones.'; });
    else if (g === 'refreshprices') run(async () => { const r = await api.post('/prices/refresh'); applyPrices(r); state.authMsg = r.results.filter((x) => x.ok).length + ' de ' + r.results.length + ' fuentes actualizadas.'; });
    else if (g === 'cmpadd') cmpAdd();
    else if (g === 'toplan') $('v-viaje').scrollIntoView({ behavior: 'smooth', block: 'start' });
    else if (g === 'plate-uk' || g === 'plate-es') { state.plateCo = g.slice(6); renderCoches(); }
    else if (g === 'eskmadd') { state.esKm.push({ date: '', km: NaN }); renderCoches(); }
    else if (g === 'escopy') { navigator.clipboard?.writeText(state.esPlate?.reg || '').then(() => { state.esCopied = true; renderCoches(); }).catch(() => {}); }
    else if (g === 'useref') { applyRefPrice(true); if (state.tab === 'coches') renderCoches(); else renderViaje(); }
    else if (g === 'vdemo') { const inp = $('vreg'); if (inp) inp.value = 'MD15 DEM'; lookupPlate('MD15 DEM'); }
    else if (g === 'vuse') usePlate();
    else if (g === 'print') printPlan();
    else if (g === 'share') sharePlan();
    else if (g === 'copyshare') { navigator.clipboard?.writeText(state.shareUrl).then(() => { t.textContent = 'Copiado'; }, () => {}); }
    else if (g === 'ics') downloadIcs();
    else if (g === 'unshare') { state.shared = null; state.done = false; state.editing = false; state.step = 0; history.replaceState(null, '', '#viaje'); renderViaje(); }
    else if (g === 'adminload') run(loadAdmin);
    else if (g === 'runalerts') run(async () => { const r = await api.post('/admin/alerts/run'); state.authMsg = r.sent + ' avisos enviados.'; state.alerts = (await api.get('/me/alerts')).alerts; });
    else if (g === 'showpw') { const inp = $(t.getAttribute('data-for')); if (inp) { const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; t.textContent = show ? 'Ocultar' : 'Ver'; } }
    return;
  }
  if (t.hasAttribute('data-brand')) { state.brand = t.getAttribute('data-brand'); renderCoches(); return; }
  if (t.hasAttribute('data-wbrand')) {
    const mk = t.getAttribute('data-wbrand');
    state.wBrand = mk;
    if (mk && findModel(state.modelId).make !== mk) { const first = MODELS.find((x) => x.make === mk); state.modelId = first.id; state.variantId = first.variants[0].id; syncYear(); }
    renderViaje(); return;
  }
  if (t.hasAttribute('data-eskm-del')) { state.esKm.splice(Number(t.getAttribute('data-eskm-del')), 1); renderCoches(); return; }
  if (t.hasAttribute('data-cmp-use')) { cmpUse(Number(t.getAttribute('data-cmp-use'))); return; }
  if (t.hasAttribute('data-cmp-del')) { state.cmp.splice(Number(t.getAttribute('data-cmp-del')), 1); saveCmp(); renderCoches(); return; }
  if (t.hasAttribute('data-ask')) { ask(t.getAttribute('data-ask')); return; }
  if (t.hasAttribute('data-alert-del')) { const id = Number(t.getAttribute('data-alert-del')); run(async () => { await api.del('/me/alerts/' + id); state.alerts = state.alerts.filter((a) => a.id !== id); }); return; }
  if (t.hasAttribute('data-share-del')) {
    const tk = t.getAttribute('data-share-del');
    if (!confirm('¿Desactivar este enlace? Quien lo tenga ya no podrá abrirlo.')) return;
    run(async () => { await api.del('/shares/' + encodeURIComponent(tk)); state.myShares = state.myShares.filter((x) => x.token !== tk); });
    return;
  }
  if (t.hasAttribute('data-price-reset')) {
    const k = t.getAttribute('data-price-reset');
    run(async () => { applyPrices(await api.del('/admin/prices/' + encodeURIComponent(k))); state.adminPrices = (await api.get('/admin/prices')).items; state.authMsg = 'Vuelve a usarse el valor del código.'; });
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
  if (t.hasAttribute('data-edit')) { state.shared = null; state.shareUrl = ''; state.done = false; state.editing = true; goStep(stepIndex(t.getAttribute('data-edit'))); window.scrollTo(0, 0); return; }
  if (t.hasAttribute('data-sel')) { state.sel = t.getAttribute('data-sel'); renderViaje(); return; }
  if (t.hasAttribute('data-chan')) { state.channel = t.getAttribute('data-chan'); renderViaje(); return; }
  if (t.hasAttribute('data-tab')) { setTab(t.getAttribute('data-tab')); return; }
  if (t.hasAttribute('data-model')) {
    state.modelId = t.getAttribute('data-model'); state.variantId = findModel(state.modelId).variants[0].id; syncYear();
    if (t.hasAttribute('data-tab-after')) setTab('coches'); else renderCoches();
    // Baja hasta la ficha del coche elegido (con su foto) sin tener que buscarla.
    const d = document.querySelector('#v-coches .card.detail');
    if (d) requestAnimationFrame(() => d.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }));
    return;
  }
  if (t.hasAttribute('data-variant')) { state.variantId = t.getAttribute('data-variant'); syncYear(); renderCoches(); }
}

const num = (el) => parseFloat(el.value);
/** Actualiza la pista de precio del asistente sin volver a pintar (no se pierde el foco). */
function refreshRefHint() {
  const el = $('w-refhint'); if (el) el.innerHTML = refHint();
  const p = $('w-price'); if (p && state.priceAuto && document.activeElement !== p) p.value = curPrice();
}
function onInput(e) {
  const id = e.target.id;
  if (id === 'q') { state.q = e.target.value; state.qFocus = true; renderCoches(); }
  else if (id === 'w-year') { state.year = num(e.target); if (state.year > 1900) { applyRefPrice(); refreshRefHint(); } }
  else if (id === 'w-price') { state.priceAuto = false; refreshRefHint(); if (state.country === 'uk') state.priceUK = num(e.target); else state.priceDE = num(e.target); }
  else if (id === 'w-date') state.date = e.target.value;
  else if (id === 'faq-q') filterFaq();
  else if (id === 'ask-q') state.aQ = e.target.value;
}
function onChange(e) {
  const id = e.target.id, tg = e.target;
  if (id === 'w-model') { state.modelId = tg.value; state.variantId = findModel(tg.value).variants[0].id; syncYear(); renderViaje(); }
  else if (id === 'w-variant') { state.variantId = tg.value; syncYear(); renderViaje(); }
  else if (id === 'w-city') state.city = tg.value;
  else if (id === 'w-date') state.date = tg.value;
  else if (tg.getAttribute?.('data-chk')) { const ck = tg.getAttribute('data-chk'); if (tg.checked) state.checks[ck] = true; else delete state.checks[ck]; saveChecks(); refreshProgress(); }
  else if (id === 'x-pick') { state.pick = tg.value; renderViaje(); }
  else if (id === 'x-year') { state.year = num(tg); applyRefPrice(); renderViaje(); }
  else if (id === 'x-co2') { state.co2 = num(tg); renderViaje(); }
  else if (id === 'x-compare') { state.compareAuto = false; state.compare = num(tg); renderViaje(); $('x-compare')?.focus(); }
  else if (id === 'ask-ctx') state.aUseCalc = tg.checked;
  else if (tg.getAttribute?.('data-eskm')) {
    const r = state.esKm[Number(tg.getAttribute('data-eskm'))], k = tg.getAttribute('data-k');
    if (r) { r[k] = k === 'km' ? num(tg) : tg.value; renderCoches(); }
  }
  else if (tg.getAttribute?.('data-cmp')) {
    const e2 = state.cmp[Number(tg.getAttribute('data-cmp'))], k = tg.getAttribute('data-k');
    if (e2) { e2[k] = k === 'country' ? tg.value : num(tg); if (Number.isFinite(e2[k]) || k === 'country') { saveCmp(); renderCoches(); } }
  }
  else if (id === 'x-origin') { state.originProof = tg.checked; renderViaje(); }
  else if (id === 'x-private') { state.privateSeller = tg.checked; renderViaje(); }
  else if (id === 'x-nococ') { state.noCoc = tg.checked; renderViaje(); }
  else if (tg.getAttribute?.('data-ak')) { const v = num(tg); const k = tg.getAttribute('data-ak'); if (Number.isFinite(v)) { if (v === state.base[k]) delete state.ov[k]; else state.ov[k] = v; } renderViaje(); }
}

function readHash() {
  const h = location.hash.replace('#', '');
  if (h.startsWith('reset=')) { state.resetToken = h.slice(6); state.authMode = 'reset'; return 'cuenta'; }
  if (h.startsWith('ver=')) return 'ver';
  return TABS.includes(h) ? h : null;
}

// Si una foto de coche no carga (sin conexión o borrada), se queda el panel con el logo.
document.addEventListener('load', (e) => { const t = e.target; if (t instanceof HTMLImageElement && t.classList.contains('carimg')) t.classList.add('ld'); }, true);
document.addEventListener('error', (e) => { const t = e.target; if (t instanceof HTMLImageElement && t.classList.contains('carimg')) t.closest('.carphoto')?.classList.add('nophoto'); }, true);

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
  window.addEventListener('hashchange', () => { const h = readHash(); if (h === 'ver') openShared(location.hash.slice(5)); else if (h && h !== state.tab) setTab(h, true); else if (h === 'cuenta') renderCuenta(); });
  window.addEventListener('online', () => { setOnline(true); loadPrices(); });
  window.addEventListener('offline', () => setOnline(false));
  setOnline(navigator.onLine !== false);
  registerSW();
  loadCmp();
  renderHeader();
  const first = readHash();
  if (first === 'ver') openShared(location.hash.slice(5));
  else {
    // Recupera el último viaje de este dispositivo (útil sin conexión, en ruta).
    if (loadInputsLocal()) { state.done = true; if (!state.date || diffDays(todayDate(), parseDate(state.date)) < 1) { state.date = isoDate(addDays(todayDate(), 30)); state.done = false; } }
    setTab(first || 'viaje', true);
  }
  loadPrices();
  try {
    const me = await api.get('/auth/me');
    if (me.user) await onSignedIn(me.user);
  } catch { /* sin servidor */ }
}

init();

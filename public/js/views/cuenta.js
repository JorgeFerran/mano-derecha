/** Pestaña Cuenta: inicio de sesión, registro, recuperación y panel del usuario. */
import { state } from '../state.js';
import { esc, $, eur, ic, fmtDateTime, fmtDate, brandLogo } from '../util.js';
import { findModel } from '../engine/plan.js';

const msgs = () =>
  (state.authErr ? '<div class="warn bad" role="alert"><b>No se pudo</b><span>' + esc(state.authErr) + '</span></div>' : '') +
  (state.authMsg ? '<div class="good" role="status">' + esc(state.authMsg) + '</div>' : '');

const pwField = (id, label, auto, hint) =>
  '<div class="field"><label for="' + id + '">' + label + '</label><div class="pw"><input type="password" id="' + id + '" name="' + id + '" autocomplete="' + auto + '" required minlength="' + (auto === 'current-password' ? 1 : 10) + '" maxlength="200">' +
  '<button type="button" class="lnkbtn" data-go="showpw" data-for="' + id + '">Ver</button></div>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>';

const PW_HINT = 'Mínimo 10 caracteres, con letras y números o símbolos.';

function authForms() {
  const mode = state.resetToken ? 'reset' : state.authMode;
  const tabs = mode === 'reset' ? '' : '<div class="tiles" role="tablist"><button type="button" class="tile" role="tab" data-auth="login" aria-pressed="' + (mode === 'login') + '"><b>Entrar</b><span>Ya tengo cuenta.</span></button>' +
    '<button type="button" class="tile" role="tab" data-auth="register" aria-pressed="' + (mode === 'register') + '"><b>Crear cuenta</b><span>Gratis: guarda cálculos, favoritos y trámites.</span></button></div>';
  let f = '';
  const dis = state.busy ? ' disabled' : '';
  if (mode === 'login') {
    f = '<form class="q authf" data-form="login" novalidate><h2 class="d">Inicia sesión</h2>' + msgs() +
      '<div class="field"><label for="email">Correo</label><input type="email" id="email" name="email" autocomplete="email" required maxlength="254"></div>' +
      pwField('password', 'Contraseña', 'current-password') +
      '<div class="checkrow"><input type="checkbox" id="remember" name="remember"><label for="remember">Mantener la sesión iniciada 30 días en este dispositivo</label></div>' +
      '<div class="wnav"><button type="button" class="lnkbtn" data-auth="forgot">¿Has olvidado la contraseña?</button><button type="submit" class="btn"' + dis + '><span>' + (state.busy ? 'Entrando…' : 'Entrar') + '</span></button></div></form>';
  } else if (mode === 'register') {
    f = '<form class="q authf" data-form="register" novalidate><h2 class="d">Crea tu cuenta</h2>' + msgs() +
      '<div class="field"><label for="name">Nombre</label><input type="text" id="name" name="name" autocomplete="given-name" required minlength="2" maxlength="60"></div>' +
      '<div class="field"><label for="email">Correo</label><input type="email" id="email" name="email" autocomplete="email" required maxlength="254"></div>' +
      pwField('password', 'Contraseña', 'new-password', PW_HINT) +
      '<div class="checkrow"><input type="checkbox" id="remember" name="remember" checked><label for="remember">Mantener la sesión iniciada 30 días en este dispositivo</label></div>' +
      '<p class="muted small">Guardamos tu nombre, tu correo, una huella segura de tu contraseña (nunca la contraseña) y lo que decidas guardar. Puedes borrar tu cuenta y todos sus datos cuando quieras. Al crearla aceptas la <a href="/legal/privacidad" target="_blank" rel="noopener">política de privacidad</a>.</p>' +
      '<div class="wnav"><span></span><button type="submit" class="btn"' + dis + '><span>' + (state.busy ? 'Creando…' : 'Crear cuenta') + '</span></button></div></form>';
  } else if (mode === 'forgot') {
    f = '<form class="q authf" data-form="forgot" novalidate><h2 class="d">Recupera tu contraseña</h2><p class="muted">Te enviamos un enlace para crear una nueva. Caduca en 1 hora.</p>' + msgs() +
      (state.devLink ? '<div class="warn mid"><b>Modo desarrollo</b><span>No hay servidor de correo configurado. Enlace: <a href="' + esc(state.devLink) + '">abrir enlace de recuperación</a></span></div>' : '') +
      '<div class="field"><label for="email">Correo</label><input type="email" id="email" name="email" autocomplete="email" required maxlength="254"></div>' +
      '<div class="wnav"><button type="button" class="lnkbtn" data-auth="login">Volver a entrar</button><button type="submit" class="btn"' + dis + '><span>Enviar enlace</span></button></div></form>';
  } else {
    f = '<form class="q authf" data-form="reset" novalidate><h2 class="d">Nueva contraseña</h2>' + msgs() +
      pwField('password', 'Contraseña nueva', 'new-password', PW_HINT) +
      '<div class="wnav"><button type="button" class="lnkbtn" data-auth="login">Cancelar</button><button type="submit" class="btn"' + dis + '><span>Guardar y entrar</span></button></div></form>';
  }
  return '<div><h1 class="title d">Tu <em>cuenta</em></h1><p class="lead">Guarda tus cálculos, tus coches favoritos y el progreso de los trámites en cualquier dispositivo.</p></div>' + tabs + f;
}

function calcList() {
  if (!state.calcs.length) return '<div class="empty">Aún no has guardado ningún cálculo. En la pestaña Viaje, calcula uno y pulsa “Guardar en mi cuenta”.</div>';
  return '<div class="tw"><table class="dat"><thead><tr><th>Cálculo</th><th>Plan</th><th class="r">Total</th><th>Guardado</th><th></th></tr></thead><tbody>' + state.calcs.map((c) =>
    '<tr><td><b>' + esc(c.title) + '</b><br><span class="muted small">' + esc(c.summary?.route || '') + '</span></td><td>' + esc(c.summary?.plan || '') + '</td><td class="r">' + (c.summary?.total ? eur(c.summary.total) : '—') + '</td><td class="small">' + esc(fmtDateTime(c.createdAt)) + '</td>' +
    '<td class="r"><button type="button" class="lnkbtn" data-calc-open="' + c.id + '">Abrir</button> · <button type="button" class="lnkbtn" data-calc-del="' + c.id + '" aria-label="Borrar ' + esc(c.title) + '">Borrar</button></td></tr>').join('') + '</tbody></table></div>';
}

function dashboard() {
  const u = state.user, dis = state.busy ? ' disabled' : '';
  let h = '<div class="row" style="justify-content:space-between"><div><h1 class="title d">Hola, <em>' + esc(u.name) + '</em></h1><p class="lead">' + esc(u.email) + ' · cuenta creada el ' + esc(fmtDate(u.createdAt)) + (u.role === 'admin' ? ' · administrador' : '') + '</p></div>' +
    '<button type="button" class="btn ghost" data-go="logout"><span>Cerrar sesión</span></button></div>' + msgs();
  h += '<div class="sec"><h3 class="d">Mis cálculos (' + state.calcs.length + ')</h3>' + calcList() + '</div>';
  h += '<div class="sec"><h3 class="d">Mis coches favoritos (' + state.favorites.length + ')</h3>' + (state.favorites.length ?
    '<div class="models">' + state.favorites.map((id) => { const m = findModel(id); return '<button type="button" class="mcard" data-model="' + m.id + '" data-tab-after="coches">' + brandLogo(m.make, 40) + '<span class="make">' + esc(m.make) + '</span><span class="name">' + esc(m.name) + '</span><span class="small muted num">' + esc(m.span) + '</span></button>'; }).join('') + '</div>' :
    '<div class="empty">Marca la estrella en la ficha de un coche para tenerlo aquí.</div>') + '</div>';
  h += alertsBox();
  h += sharesBox();
  h += '<div class="sec"><h3 class="d">Perfil y seguridad</h3><div class="twocol">' +
    '<form class="card" data-form="profile" novalidate><b>Nombre</b><div class="field"><label for="pname">Cómo te llamamos</label><input type="text" id="pname" name="name" value="' + esc(u.name) + '" required minlength="2" maxlength="60" autocomplete="given-name"></div><div><button type="submit" class="btn ghost"' + dis + '><span>Guardar nombre</span></button></div></form>' +
    '<form class="card" data-form="password" novalidate><b>Cambiar contraseña</b>' + pwField('current', 'Contraseña actual', 'current-password') + pwField('next', 'Contraseña nueva', 'new-password', PW_HINT) +
    '<p class="hint">Al cambiarla se cierra la sesión en tus otros dispositivos.</p><div><button type="submit" class="btn ghost"' + dis + '><span>Cambiar contraseña</span></button></div></form></div></div>';
  h += '<div class="sec"><h3 class="d">Sesiones abiertas</h3><div class="card">' + (state.sessions ? '<ul class="issues">' + state.sessions.map((s) =>
    '<li><span class="cat' + (s.current ? ' ele' : '') + '">' + (s.current ? 'Esta' : 'Otra') + '</span><span>' + esc(shortUA(s.device)) + ' · desde ' + esc(fmtDateTime(s.createdAt)) + ' · caduca ' + esc(fmtDateTime(s.expiresAt)) + '</span></li>').join('') + '</ul>' +
    (state.sessions.length > 1 ? '<div><button type="button" class="btn ghost" data-go="closeothers"><span>Cerrar las demás sesiones</span></button></div>' : '') :
    '<button type="button" class="lnkbtn" data-go="loadsessions">Ver dónde has iniciado sesión</button>') + '</div></div>';
  if (u.role === 'admin') h += adminBox();
  h += '<details class="fold"><summary>Borrar mi cuenta</summary><div class="in"><form data-form="delete" novalidate style="display:grid;gap:12px"><p>Se borran tu cuenta, tus cálculos, tus favoritos y tu progreso. No se puede deshacer.</p>' +
    pwField('delpw', 'Confirma con tu contraseña', 'current-password') + '<div><button type="submit" class="btn"' + dis + '><span>Borrar mi cuenta para siempre</span></button></div></form></div></details>';
  return h;
}

/* ---------- avisos por correo ---------- */
function alertsBox() {
  const fx = state.prices?.items?.find((i) => i.key === 'fx')?.value;
  const kindTxt = (a) => a.kind === 'fx_above' ? 'Libra por encima de ' + String(a.value).replace('.', ',') + ' €' : a.kind === 'fx_below' ? 'Libra por debajo de ' + String(a.value).replace('.', ',') + ' €' : 'Recordatorio el ' + fmtDate(a.date) + (a.note ? ': ' + a.note : '');
  const dis = state.busy ? ' disabled' : '';
  const tomorrow = new Date(Date.now() + 86400e3).toISOString().slice(0, 10);
  let h = '<div class="sec"><h3 class="d">' + ic('bell', 22) + ' Avisos por correo</h3><div class="twocol">' +
    '<form class="card" data-form="alert-fx" novalidate><b>Cambio de la libra</b><p class="muted small">Ahora: 1 £ = ' + (fx ? fx.toFixed(4).replace('.', ',') : '—') + ' €. Te escribimos a ' + esc(state.user.email) + ' cuando cruce tu valor.</p>' +
    '<div class="row"><div class="field"><label for="al-dir">Avísame si</label><select id="al-dir" name="kind"><option value="fx_below">baja de</option><option value="fx_above">sube de</option></select></div>' +
    '<div class="field"><label for="al-val">€ por libra</label><input type="number" id="al-val" name="value" step="0.001" min="0.9" max="1.6" value="' + (fx ? (Math.round((fx - 0.02) * 1000) / 1000) : 1.18) + '" required></div></div>' +
    '<div><button type="submit" class="btn ghost"' + dis + '><span>Crear aviso</span></button></div></form>' +
    '<form class="card" data-form="alert-rem" novalidate><b>Recordatorio de trámites</b><p class="muted small">Ese día te mandamos lo que te falta por marcar en la guía de trámites.</p>' +
    '<div class="row"><div class="field"><label for="al-date">Día</label><input type="date" id="al-date" name="date" min="' + tomorrow + '" value="' + tomorrow + '" required></div>' +
    '<div class="field" style="flex:1"><label for="al-note">Nota (opcional)</label><input type="text" id="al-note" name="note" maxlength="200" placeholder="Ej.: llamar al gestor"></div></div>' +
    '<div><button type="submit" class="btn ghost"' + dis + '><span>Crear recordatorio</span></button></div></form></div>';
  h += state.alerts.length ? '<ul class="issues">' + state.alerts.map((a) => '<li><span class="cat ' + (a.active ? 'ele' : 'doc') + '">' + (a.active ? 'Activo' : 'Enviado') + '</span><span>' + esc(kindTxt(a)) + (a.sentAt ? ' · enviado ' + esc(fmtDateTime(a.sentAt)) : '') +
    ' · <button type="button" class="lnkbtn" data-alert-del="' + a.id + '">Borrar</button></span></li>').join('') + '</ul>' : '<p class="muted small">No tienes avisos.</p>';
  return h + '</div>';
}

function sharesBox() {
  if (!state.myShares.length) return '';
  return '<div class="sec"><h3 class="d">' + ic('share', 22) + ' Enlaces compartidos</h3><div class="tw"><table class="dat"><thead><tr><th>Cálculo</th><th class="r">Visitas</th><th>Caduca</th><th></th></tr></thead><tbody>' +
    state.myShares.map((s) => '<tr><td><b>' + esc(s.title) + '</b>' + (s.summary?.total ? '<br><span class="muted small">' + eur(s.summary.total) + '</span>' : '') + '</td><td class="r">' + s.views + '</td><td class="small">' + esc(fmtDate(s.expiresAt)) + '</td>' +
      '<td class="r"><a href="/#ver=' + esc(s.token) + '" target="_blank" rel="noopener">Abrir</a> · <button type="button" class="lnkbtn" data-share-del="' + esc(s.token) + '">Desactivar</button></td></tr>').join('') + '</tbody></table></div></div>';
}

/* ---------- administración ---------- */
const PAGE_NAME = { viaje: 'Viaje', coches: 'Coches', tramites: 'Trámites', ayuda: 'Ayuda', cuenta: 'Cuenta', compartido: 'Enlaces compartidos' };
const DEVICE_NAME = { movil: 'Móvil', tablet: 'Tablet', ordenador: 'Ordenador' };
const nf = (n) => Number(n || 0).toLocaleString('es-ES');

/** Visitas: personas y páginas vistas, gráfica de 30 días y de dónde llegan. */
function visitsBox(v) {
  if (!v) return '';
  const tile = (k, x) => '<div><div class="k">' + k + '</div><div class="v">' + nf(x.visitors) + '</div><div class="s">personas · ' + nf(x.views) + ' páginas vistas</div></div>';
  const max = Math.max(1, ...v.daily.map((d) => d.visitors));
  const dm = (d) => d.slice(8, 10) + '/' + d.slice(5, 7);
  const bars = v.daily.map((d) => '<div class="vbar" title="' + dm(d.day) + ': ' + nf(d.visitors) + ' personas · ' + nf(d.views) + ' páginas"><i style="height:' + (d.visitors ? Math.max(3, Math.round(d.visitors / max * 100)) : 0) + '%"></i></div>').join('');
  const list = (title, rows, name, key) => '<div class="card"><b>' + title + '</b>' + (rows.length ? '<table class="dat small"><tbody>' +
    rows.map((r) => '<tr><td>' + esc(name(r)) + '</td><td class="r">' + nf(r[key]) + '</td></tr>').join('') + '</tbody></table>' : '<p class="muted small">Aún no hay datos.</p>') + '</div>';
  return '<h4 class="d vtitle">Visitas</h4><div class="tele">' + tile('Hoy', v.today) + tile('Últimos 7 días', v.d7) + tile('Últimos 30 días', v.d30) + '</div>' +
    '<div class="card vchart"><div class="row" style="justify-content:space-between"><b>Personas por día</b><span class="muted small">Máximo: ' + nf(max === 1 && !v.daily.some((d) => d.visitors) ? 0 : max) + '</span></div>' +
    '<div class="vbars" role="img" aria-label="Personas por día en los últimos 30 días">' + bars + '</div>' +
    '<div class="vaxis"><span>' + dm(v.daily[0].day) + '</span><span>' + dm(v.daily[15].day) + '</span><span>Hoy</span></div></div>' +
    '<div class="threecol">' + list('Secciones más vistas (30 d)', v.pages, (r) => PAGE_NAME[r.page] || r.page, 'views') +
    list('De dónde llegan (30 d)', v.sources, (r) => r.source, 'n') +
    list('Dispositivo (30 d)', v.devices, (r) => DEVICE_NAME[r.device] || r.device, 'n') + '</div>' +
    '<p class="muted small">Cada persona cuenta una vez al día. Sin cookies y sin guardar direcciones IP; no se cuentan robots ni a quien pide no ser rastreado.</p>';
}

function adminBox() {
  const p = state.prices, a = state.admin, dis = state.busy ? ' disabled' : '';
  let h = '<div class="sec"><h3 class="d">Panel de administración</h3>';
  if (!a) return h + '<div class="card"><button type="button" class="btn ghost" data-go="adminload"' + dis + '><span>' + ic('refresh', 18) + ' Cargar métricas y precios</span></button></div></div>';
  const tile = (k, v, s) => '<div><div class="k">' + k + '</div><div class="v">' + v + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</div>';
  h += visitsBox(a.visits);
  h += '<div class="tele">' + tile('Usuarios', a.users.total, '+' + a.users.last7 + ' esta semana · ' + a.users.active7 + ' activos') + tile('Cálculos', a.calculations, a.favorites + ' favoritos') +
    tile('Matrículas (30 d)', a.lookups30, '') + tile('Asistente (30 d)', a.assistant30, '') + tile('Enlaces', a.shares.n, a.shares.views + ' visitas') + tile('Avisos activos', a.alerts, a.sessions + ' sesiones abiertas') + '</div>';
  h += '<div class="twocol"><div class="card"><b>Modelos más populares</b>' + (a.topModels.length ? '<table class="dat small"><thead><tr><th>Modelo</th><th class="r">Fav.</th><th class="r">Cálc.</th><th class="r">Matr.</th></tr></thead><tbody>' +
    a.topModels.map((t) => '<tr><td><span class="row" style="gap:6px;flex-wrap:nowrap">' + brandLogo(findModel(t.modelId).make, 22) + esc(t.name) + '</span></td><td class="r">' + t.favorites + '</td><td class="r">' + t.calculations + '</td><td class="r">' + t.lookups + '</td></tr>').join('') + '</tbody></table>' : '<p class="muted small">Aún no hay datos.</p>') + '</div>' +
    '<div class="card"><b>Últimos usuarios</b><table class="dat small"><tbody>' + a.recentUsers.map((u) => '<tr><td>' + esc(u.name) + (u.role === 'admin' ? ' <span class="badge mine">admin</span>' : '') + '<br><span class="muted">' + esc(u.email) + '</span></td><td class="r">' + esc(fmtDate(u.createdAt)) + '</td></tr>').join('') + '</tbody></table></div></div>';
  h += '<div class="card"><div class="row" style="justify-content:space-between"><b>Fuentes de precios en vivo</b><span class="muted small">Última actualización: ' + esc(fmtDateTime(p?.lastRefresh) || 'nunca') + '</span></div>' +
    '<ul class="issues">' + (p?.providers || []).map((x) => '<li><span class="cat ' + (x.ok ? 'ele' : 'ox') + '">' + (x.ok ? 'OK' : 'Fallo') + '</span><span>' + esc(x.provider) + ': ' + esc(x.message || '') + ' · ' + esc(fmtDateTime(x.at)) + '</span></li>').join('') + '</ul>' +
    '<div class="row"><button type="button" class="btn ghost" data-go="refreshprices"' + dis + '><span>' + ic('refresh', 18) + ' Actualizar precios ahora</span></button><button type="button" class="btn ghost" data-go="runalerts"' + dis + '><span>' + ic('bell', 18) + ' Revisar avisos ahora</span></button></div></div>';
  if (state.adminPrices) {
    const groups = [...new Set(state.adminPrices.map((i) => i.group))];
    h += '<details class="fold"><summary>Editar precios de referencia<span class="sm">' + state.adminPrices.filter((i) => i.override).length + ' corregidos</span></summary><div class="in"><p class="muted small">Sustituyen al valor del código para todos los usuarios. Los precios en vivo (cambio y carburantes) siguen mandando mientras la fuente responda.</p>' +
      groups.map((g) => '<b>' + esc(g) + '</b><div class="tw"><table class="dat small"><tbody>' + state.adminPrices.filter((i) => i.group === g).map((i) =>
        '<tr><td>' + esc(i.label) + '<br><span class="muted">Código: ' + i.code + (i.override ? ' · corregido ' + esc(fmtDate(i.override.updatedAt)) : '') + '</span></td>' +
        '<td><form class="row" data-form="adminprice" data-key="' + esc(i.key) + '" novalidate style="flex-wrap:nowrap;gap:6px"><input type="number" name="value" step="any" value="' + (i.override ? i.override.value : i.code) + '" aria-label="Nuevo valor de ' + esc(i.label) + '" style="width:110px">' +
        '<input type="text" name="note" maxlength="200" placeholder="Fuente o nota" value="' + esc(i.override?.note || '') + '" style="width:160px"><button type="submit" class="lnkbtn">Guardar</button>' +
        (i.override ? '<button type="button" class="lnkbtn" data-price-reset="' + esc(i.key) + '">Quitar</button>' : '') + '</form></td></tr>').join('') + '</tbody></table></div>').join('') + '</div></details>';
  }
  return h + '</div>';
}

function shortUA(ua = '') {
  const b = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
  const o = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  return o ? b + ' en ' + o : b;
}

export function renderCuenta() {
  $('v-cuenta').innerHTML = state.user && !state.resetToken ? dashboard() : authForms();
}

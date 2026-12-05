/** Pestaña Cuenta: inicio de sesión, registro, recuperación y panel del usuario. */
import { state } from '../state.js';
import { esc, $, eur, ic, fmtDateTime, fmtDate } from '../util.js';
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
      '<p class="muted small">Guardamos tu nombre, tu correo, una huella segura de tu contraseña (nunca la contraseña) y lo que decidas guardar. Puedes borrar tu cuenta y todos sus datos cuando quieras.</p>' +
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
    '<div class="models">' + state.favorites.map((id) => { const m = findModel(id); return '<button type="button" class="mcard" data-model="' + m.id + '" data-tab-after="coches"><span class="make">' + esc(m.make) + '</span><span class="name">' + esc(m.name) + '</span><span class="small muted num">' + esc(m.span) + '</span></button>'; }).join('') + '</div>' :
    '<div class="empty">Marca la estrella en la ficha de un coche para tenerlo aquí.</div>') + '</div>';
  h += '<div class="sec"><h3 class="d">Perfil y seguridad</h3><div class="twocol">' +
    '<form class="card" data-form="profile" novalidate><b>Nombre</b><div class="field"><label for="pname">Cómo te llamamos</label><input type="text" id="pname" name="name" value="' + esc(u.name) + '" required minlength="2" maxlength="60" autocomplete="given-name"></div><div><button type="submit" class="btn ghost"' + dis + '><span>Guardar nombre</span></button></div></form>' +
    '<form class="card" data-form="password" novalidate><b>Cambiar contraseña</b>' + pwField('current', 'Contraseña actual', 'current-password') + pwField('next', 'Contraseña nueva', 'new-password', PW_HINT) +
    '<p class="hint">Al cambiarla se cierra la sesión en tus otros dispositivos.</p><div><button type="submit" class="btn ghost"' + dis + '><span>Cambiar contraseña</span></button></div></form></div></div>';
  h += '<div class="sec"><h3 class="d">Sesiones abiertas</h3><div class="card">' + (state.sessions ? '<ul class="issues">' + state.sessions.map((s) =>
    '<li><span class="cat' + (s.current ? ' ele' : '') + '">' + (s.current ? 'Esta' : 'Otra') + '</span><span>' + esc(shortUA(s.device)) + ' · desde ' + esc(fmtDateTime(s.createdAt)) + ' · caduca ' + esc(fmtDateTime(s.expiresAt)) + '</span></li>').join('') + '</ul>' +
    (state.sessions.length > 1 ? '<div><button type="button" class="btn ghost" data-go="closeothers"><span>Cerrar las demás sesiones</span></button></div>' : '') :
    '<button type="button" class="lnkbtn" data-go="loadsessions">Ver dónde has iniciado sesión</button>') + '</div></div>';
  if (u.role === 'admin') {
    const p = state.prices;
    h += '<div class="sec"><h3 class="d">Precios (administración)</h3><div class="card"><p class="muted small">Última actualización automática: ' + esc(fmtDateTime(p?.lastRefresh) || 'nunca') + '.</p>' +
      '<ul class="issues">' + (p?.providers || []).map((x) => '<li><span class="cat ' + (x.ok ? 'ele' : 'ox') + '">' + (x.ok ? 'OK' : 'Fallo') + '</span><span>' + esc(x.provider) + ': ' + esc(x.message || '') + ' · ' + esc(fmtDateTime(x.at)) + '</span></li>').join('') + '</ul>' +
      '<div><button type="button" class="btn ghost" data-go="refreshprices"' + dis + '><span>' + ic('refresh', 18) + ' Actualizar precios ahora</span></button></div></div></div>';
  }
  h += '<details class="fold"><summary>Borrar mi cuenta</summary><div class="in"><form data-form="delete" novalidate style="display:grid;gap:12px"><p>Se borran tu cuenta, tus cálculos, tus favoritos y tu progreso. No se puede deshacer.</p>' +
    pwField('delpw', 'Confirma con tu contraseña', 'current-password') + '<div><button type="submit" class="btn"' + dis + '><span>Borrar mi cuenta para siempre</span></button></div></form></div></details>';
  return h;
}

function shortUA(ua = '') {
  const b = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
  const o = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  return o ? b + ' en ' + o : b;
}

export function renderCuenta() {
  $('v-cuenta').innerHTML = state.user && !state.resetToken ? dashboard() : authForms();
}

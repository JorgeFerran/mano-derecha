import { Router } from 'express';
import {
  hashPassword, verifyPassword, burnTime, newToken, sha256, normEmail,
  checkEmail, checkPassword, checkName, parseCookies, cookie, rateLimiter,
} from './security.js';
import { sendMail } from './mailer.js';

export const SESSION_COOKIE = 'md_sid';

export function publicUser(u) {
  return u && { id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.created_at };
}

const iso = (ms) => new Date(ms).toISOString().replace('T', ' ').slice(0, 19);

/** Crea el middleware que carga req.user y el router /api/auth. */
export function createAuth(db, config) {
  const q = {
    userByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
    userById: db.prepare('SELECT * FROM users WHERE id = ?'),
    insertUser: db.prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?) RETURNING *'),
    setPassword: db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?"),
    setName: db.prepare("UPDATE users SET name = ?, updated_at = datetime('now') WHERE id = ? RETURNING *"),
    touchLogin: db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?"),
    deleteUser: db.prepare('DELETE FROM users WHERE id = ?'),
    insertSession: db.prepare('INSERT INTO sessions (id, user_id, expires_at, user_agent, ip) VALUES (?, ?, ?, ?, ?)'),
    session: db.prepare(`SELECT s.id AS sid, s.expires_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id
                         WHERE s.id = ? AND s.expires_at > datetime('now')`),
    deleteSession: db.prepare('DELETE FROM sessions WHERE id = ?'),
    deleteUserSessions: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
    deleteOtherSessions: db.prepare('DELETE FROM sessions WHERE user_id = ? AND id <> ?'),
    listSessions: db.prepare(`SELECT id, created_at, expires_at, user_agent FROM sessions
                              WHERE user_id = ? AND expires_at > datetime('now') ORDER BY created_at DESC`),
    purgeSessions: db.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')"),
    insertReset: db.prepare('INSERT INTO password_resets (id, user_id, expires_at) VALUES (?, ?, ?)'),
    reset: db.prepare("SELECT * FROM password_resets WHERE id = ? AND used_at IS NULL AND expires_at > datetime('now')"),
    useReset: db.prepare("UPDATE password_resets SET used_at = datetime('now') WHERE user_id = ? AND used_at IS NULL"),
  };

  // Las cuentas creadas antes de añadir su correo a ADMIN_EMAILS también pasan a administrador.
  const promote = db.prepare("UPDATE users SET role = 'admin' WHERE email = ? AND role <> 'admin'");
  for (const e of config.adminEmails || []) promote.run(e);

  const loginByEmail = rateLimiter(db, { windowMs: 15 * 60e3, max: 5 });
  const loginByIp = rateLimiter(db, { windowMs: 15 * 60e3, max: 30 });
  const forgotByIp = rateLimiter(db, { windowMs: 60 * 60e3, max: 5 });

  function startSession(req, res, user, remember) {
    const token = newToken();
    const ms = remember ? config.rememberDays * 86400e3 : config.sessionHours * 3600e3;
    q.insertSession.run(sha256(token), user.id, iso(Date.now() + ms), String(req.get('user-agent') || '').slice(0, 200), req.ip);
    q.touchLogin.run(user.id);
    // Sin "recordarme" la cookie es de sesión del navegador; la sesión del servidor caduca igual.
    res.append('Set-Cookie', cookie(SESSION_COOKIE, token, { maxAge: remember ? ms / 1000 : undefined, secure: config.isProd }));
    if (Math.random() < 0.05) q.purgeSessions.run();
  }

  function clearCookie(res) {
    res.append('Set-Cookie', cookie(SESSION_COOKIE, '', { expire: true, secure: config.isProd }));
  }

  /** Middleware: carga req.user si hay una sesión válida. */
  function loadUser(req, res, next) {
    const token = parseCookies(req.get('cookie'))[SESSION_COOKIE];
    req.user = null;
    if (token) {
      const row = q.session.get(sha256(token));
      if (row) { req.user = row; req.sessionId = row.sid; }
      else clearCookie(res);
    }
    next();
  }

  const r = Router();

  r.post('/register', async (req, res) => {
    const { name, password, remember } = req.body || {};
    const email = normEmail(req.body?.email);
    const err = checkName(name) || checkEmail(email) || checkPassword(password, { email, name: name.trim() });
    if (err) return res.status(400).json({ error: err });
    if (q.userByEmail.get(email)) return res.status(409).json({ error: 'Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña.' });
    const role = config.adminEmails.includes(email) ? 'admin' : 'user';
    const user = q.insertUser.get(email, name.trim(), await hashPassword(password), role);
    startSession(req, res, user, !!remember);
    res.status(201).json({ user: publicUser(user) });
  });

  r.post('/login', async (req, res) => {
    const email = normEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const kEmail = 'login:' + email, kIp = 'login-ip:' + req.ip;
    const wait = loginByEmail.check(kEmail) || loginByIp.check(kIp);
    if (wait) {
      res.set('Retry-After', String(wait));
      return res.status(429).json({ error: `Demasiados intentos. Vuelve a probar en ${Math.ceil(wait / 60)} min.` });
    }
    const user = email ? q.userByEmail.get(email) : null;
    const ok = user ? await verifyPassword(password, user.password_hash) : (await burnTime(password), false);
    if (!ok) {
      loginByEmail.hit(kEmail); loginByIp.hit(kIp);
      return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    }
    loginByEmail.reset(kEmail);
    startSession(req, res, user, !!req.body?.remember);
    res.json({ user: publicUser(user) });
  });

  r.post('/logout', (req, res) => {
    if (req.sessionId) q.deleteSession.run(req.sessionId);
    clearCookie(res);
    res.json({ ok: true });
  });

  r.get('/me', (req, res) => res.json({ user: publicUser(req.user) }));

  r.patch('/profile', requireUser, (req, res) => {
    const err = checkName(req.body?.name);
    if (err) return res.status(400).json({ error: err });
    res.json({ user: publicUser(q.setName.get(req.body.name.trim(), req.user.id)) });
  });

  r.post('/password', requireUser, async (req, res) => {
    const { current, next: pw } = req.body || {};
    if (!(await verifyPassword(String(current || ''), req.user.password_hash)))
      return res.status(400).json({ error: 'La contraseña actual no es correcta.' });
    const err = checkPassword(pw, { email: req.user.email, name: req.user.name });
    if (err) return res.status(400).json({ error: err });
    q.setPassword.run(await hashPassword(pw), req.user.id);
    q.deleteOtherSessions.run(req.user.id, req.sessionId); // cierra la sesión en los demás dispositivos
    res.json({ ok: true });
  });

  r.post('/forgot', async (req, res) => {
    const email = normEmail(req.body?.email);
    const generic = { ok: true, message: 'Si existe una cuenta con ese correo, te hemos enviado un enlace para crear una contraseña nueva.' };
    const kIp = 'forgot:' + req.ip;
    if (forgotByIp.check(kIp)) return res.status(429).json({ error: 'Demasiadas solicitudes. Prueba dentro de un rato.' });
    forgotByIp.hit(kIp);
    if (checkEmail(email)) return res.status(400).json({ error: 'Escribe un correo válido.' });
    const user = q.userByEmail.get(email);
    if (!user) return res.json(generic); // misma respuesta: no revelamos qué correos existen
    const token = newToken();
    q.insertReset.run(sha256(token), user.id, iso(Date.now() + 3600e3));
    const base = config.publicUrl || `${req.protocol}://${req.get('host')}`;
    const link = `${base}/#reset=${token}`;
    await sendMail(config, {
      to: user.email,
      subject: 'Mano Derecha: recupera tu contraseña',
      text: `Hola, ${user.name}:\n\nPara crear una contraseña nueva abre este enlace (caduca en 1 hora):\n${link}\n\nSi no lo has pedido tú, ignora este correo.`,
    });
    // En desarrollo, sin servidor de correo, devolvemos el enlace para poder probar el flujo.
    if (!config.isProd && config.mailMode === 'console') return res.json({ ...generic, devLink: link });
    res.json(generic);
  });

  r.post('/reset', async (req, res) => {
    const { token, password, remember } = req.body || {};
    const row = typeof token === 'string' ? q.reset.get(sha256(token)) : null;
    if (!row) return res.status(400).json({ error: 'El enlace no es válido o ha caducado. Pide otro.' });
    const user = q.userById.get(row.user_id);
    const err = checkPassword(password, { email: user.email, name: user.name });
    if (err) return res.status(400).json({ error: err });
    q.setPassword.run(await hashPassword(password), user.id);
    q.useReset.run(user.id);
    q.deleteUserSessions.run(user.id);
    loginByEmail.reset('login:' + user.email);
    startSession(req, res, user, !!remember);
    res.json({ user: publicUser(user) });
  });

  r.get('/sessions', requireUser, (req, res) => {
    res.json({
      sessions: q.listSessions.all(req.user.id).map((s) => ({
        current: s.id === req.sessionId, createdAt: s.created_at, expiresAt: s.expires_at, device: s.user_agent,
      })),
    });
  });

  r.post('/sessions/close-others', requireUser, (req, res) => {
    q.deleteOtherSessions.run(req.user.id, req.sessionId);
    res.json({ ok: true });
  });

  r.delete('/account', requireUser, async (req, res) => {
    if (!(await verifyPassword(String(req.body?.password || ''), req.user.password_hash)))
      return res.status(400).json({ error: 'La contraseña no es correcta.' });
    q.deleteUser.run(req.user.id); // borra en cascada sesiones, favoritos, cálculos y checklist
    clearCookie(res);
    res.json({ ok: true });
  });

  return { loadUser, router: r };
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Solo para administradores.' });
  next();
}

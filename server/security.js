import { scrypt, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEYLEN = 64;

/** Hash de contraseña con scrypt y sal aleatoria. Formato: scrypt$N$r$p$sal$hash (base64url). */
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password.normalize('NFKC'), salt, KEYLEN, SCRYPT);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64url'), key.toString('base64url')].join('$');
}

export async function verifyPassword(password, stored) {
  const parts = String(stored).split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, N, r, p, salt, hash] = parts;
  const expected = Buffer.from(hash, 'base64url');
  const key = await scryptAsync(password.normalize('NFKC'), Buffer.from(salt, 'base64url'), expected.length, {
    N: Number(N), r: Number(r), p: Number(p), maxmem: SCRYPT.maxmem,
  });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

// Hash ficticio para igualar tiempos cuando el correo no existe (evita enumerar usuarios).
let dummyHash = null;
export async function burnTime(password) {
  dummyHash ??= await hashPassword('no-es-una-contraseña-real');
  await verifyPassword(password, dummyHash);
}

export const newToken = () => randomBytes(32).toString('base64url');
export const sha256 = (s) => createHash('sha256').update(s).digest('hex');

/* ---------- validación ---------- */
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
export function normEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}
export function checkEmail(email) {
  return EMAIL_RE.test(email) && email.length <= 254 ? null : 'Escribe un correo válido.';
}
export function checkPassword(pw, { email = '', name = '' } = {}) {
  if (typeof pw !== 'string' || pw.length < 10) return 'La contraseña debe tener al menos 10 caracteres.';
  if (pw.length > 200) return 'La contraseña es demasiado larga.';
  if (!/[A-Za-zÀ-ÿ]/.test(pw) || !/[0-9\W_]/.test(pw)) return 'Mezcla letras con números o símbolos.';
  const low = pw.toLowerCase();
  const local = email.split('@')[0];
  if ((local.length >= 4 && low.includes(local)) || (name.length >= 4 && low.includes(name.toLowerCase())))
    return 'La contraseña no puede contener tu nombre ni tu correo.';
  if (COMMON.has(low)) return 'Esa contraseña es demasiado común.';
  return null;
}
const COMMON = new Set(['1234567890', 'contraseña1', 'password123', 'qwertyuiop', '123456789a', 'abcdef1234', 'contrasena1', 'password1!', 'iloveyou12', 'manoderecha1']);

export function checkName(name) {
  const n = typeof name === 'string' ? name.trim() : '';
  if (n.length < 2 || n.length > 60) return 'Escribe tu nombre (2–60 caracteres).';
  return null;
}

/* ---------- cookies ---------- */
export function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    if (k) out[k] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function cookie(name, value, { maxAge, secure, expire } = {}) {
  const bits = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (secure) bits.push('Secure');
  if (expire) bits.push('Max-Age=0');
  else if (maxAge) bits.push(`Max-Age=${Math.floor(maxAge)}`);
  return bits.join('; ');
}

/* ---------- limitador de intentos (persistente en BD) ---------- */
export function rateLimiter(db, { windowMs, max }) {
  const ins = db.prepare('INSERT INTO login_attempts (key, at) VALUES (?, ?)');
  const count = db.prepare('SELECT COUNT(*) AS n, MIN(at) AS first FROM login_attempts WHERE key = ? AND at > ?');
  const clear = db.prepare('DELETE FROM login_attempts WHERE key = ?');
  const purge = db.prepare('DELETE FROM login_attempts WHERE at < ?');
  return {
    /** Devuelve los segundos de espera si está bloqueado, o 0. */
    check(key) {
      const now = Date.now();
      const r = count.get(key, now - windowMs);
      if (r.n >= max) return Math.ceil((r.first + windowMs - now) / 1000);
      return 0;
    },
    hit(key) {
      ins.run(key, Date.now());
      if (Math.random() < 0.05) purge.run(Date.now() - 24 * 3600 * 1000);
    },
    reset(key) { clear.run(key); },
  };
}

/**
 * Protección CSRF: las peticiones que cambian datos deben venir del mismo origen
 * y en JSON (un formulario de otra web no puede mandar application/json sin CORS).
 */
export function sameOriginJson(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  const host = req.get('host');
  if (origin) {
    let ok = false;
    try { ok = new URL(origin).host === host; } catch { ok = false; }
    if (!ok) return res.status(403).json({ error: 'Origen no permitido.' });
  }
  if (req.method !== 'DELETE' && !req.is('application/json')) {
    return res.status(415).json({ error: 'Envía los datos en JSON.' });
  }
  next();
}

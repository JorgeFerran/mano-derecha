import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Carga un .env sencillo (CLAVE=valor) sin dependencias. Las variables ya definidas mandan.
function loadDotEnv() {
  const file = path.join(ROOT, '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    const val = m[2].replace(/^(['"])(.*)\1$/, '$2');
    if (process.env[m[1]] === undefined) process.env[m[1]] = val;
  }
}
loadDotEnv();

const env = process.env;
const list = (s) => (s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);

const isProd = env.NODE_ENV === 'production';
// Detrás del proxy del hosting (Railway, Render…) hay que confiar en 1 salto para saber la IP real.
const trustProxy = env.TRUST_PROXY !== undefined ? (/^\d+$/.test(env.TRUST_PROXY) ? Number(env.TRUST_PROXY) : env.TRUST_PROXY) : (isProd ? 1 : 'loopback');

export const config = {
  port: Number(env.PORT) || 3000,
  isProd,
  trustProxy,
  dbFile: env.DB_FILE || path.join(ROOT, 'data', 'mano-derecha.db'),
  publicUrl: (env.PUBLIC_URL || '').replace(/\/$/, ''),
  // Copias de seguridad diarias de la base de datos (por defecto en backups/, junto a ella). BACKUP_KEEP=0 las desactiva.
  backupDir: env.BACKUP_DIR || '',
  backupKeep: env.BACKUP_KEEP !== undefined ? Number(env.BACKUP_KEEP) : 7,
  // Datos del responsable para el aviso legal y la política de privacidad.
  legal: {
    owner: env.LEGAL_OWNER || '',
    nif: env.LEGAL_NIF || '',
    email: env.LEGAL_EMAIL || '',
    address: env.LEGAL_ADDRESS || '',
  },
  // Correos con rol de administrador (pueden forzar la actualización de precios).
  adminEmails: list(env.ADMIN_EMAILS),
  sessionHours: Number(env.SESSION_HOURS) || 12,
  rememberDays: Number(env.REMEMBER_DAYS) || 30,
  // Cada cuánto se refrescan los precios en vivo (minutos).
  priceRefreshMinutes: Number(env.PRICE_REFRESH_MINUTES) || 180,
  disablePriceRefresh: env.DISABLE_PRICE_REFRESH === '1',
  // Claves opcionales para fuentes que las exigen.
  tankerkoenigKey: env.TANKERKOENIG_API_KEY || '',
  // Envío de correo para recuperar contraseña: si no hay SMTP, el enlace se escribe en la consola del servidor.
  mailMode: env.MAIL_MODE || 'console',
  // MAIL_MODE=resend: envío real con Resend (https://resend.com).
  resendKey: env.RESEND_API_KEY || '',
  mailFrom: env.MAIL_FROM || 'Mano Derecha <avisos@example.com>',
  // Consulta de matrículas británicas: DVLA (datos del coche) y DVSA (historial de ITV/MOT).
  dvlaKey: env.DVLA_API_KEY || '',
  mot: {
    clientId: env.MOT_CLIENT_ID || '',
    clientSecret: env.MOT_CLIENT_SECRET || '',
    apiKey: env.MOT_API_KEY || '',
    tokenUrl: env.MOT_TOKEN_URL || '',
    scope: env.MOT_SCOPE || 'https://tapi.dvsa.gov.uk/.default',
  },
  // Asistente: usa ANTHROPIC_API_KEY (o el inicio de sesión de `ant auth login`).
  assistantEnabled: env.ASSISTANT_DISABLED !== '1',
  assistantPerDay: Number(env.ASSISTANT_PER_DAY) || 20,
};

import { config } from './config.js';
import { openDb } from './db.js';
import { buildApp } from './app.js';
import { allProviders } from './prices/providers.js';
import { createPriceService } from './prices/service.js';
import { runAlerts } from './alerts.js';
import { backupDb } from './backup.js';
import path from 'node:path';

const db = openDb(config.dbFile);
const prices = createPriceService(db, allProviders(config));
const app = buildApp({ db, config, prices });

const server = app.listen(config.port, () => {
  console.log(`Mano Derecha en http://localhost:${config.port}` + (config.isProd ? ' (producción)' : ''));
  if (config.isProd) {
    // Avisos de configuración que faltan para una web pública.
    if (!config.publicUrl) console.warn('[config] Falta PUBLIC_URL: los enlaces de los correos usarán el dominio de cada petición.');
    if (config.mailMode === 'console') console.warn('[config] MAIL_MODE=console: los correos (recuperar contraseña, avisos) solo se escriben en el registro. Configura Resend.');
    if (!config.legal.owner || !config.legal.email) console.warn('[config] Faltan LEGAL_OWNER / LEGAL_EMAIL: las páginas legales salen incompletas.');
    if (!config.adminEmails.length) console.warn('[config] ADMIN_EMAILS vacío: nadie tendrá el panel de administración.');
  }
});

// Copia de seguridad diaria de la base de datos (y una al arrancar).
if (config.backupKeep > 0) {
  const dir = config.backupDir || path.join(path.dirname(config.dbFile), 'backups');
  const doBackup = () => { try { console.log('[copia] ' + backupDb(db, dir, config.backupKeep)); } catch (e) { console.error('[copia]', e.message); } };
  setTimeout(doBackup, 60e3).unref();
  setInterval(doBackup, 24 * 3600e3).unref();
}

// Precios en vivo: al arrancar y después cada PRICE_REFRESH_MINUTES. Tras cada actualización se revisan los avisos.
const checkAlerts = () => runAlerts(db, config, prices.current().items.find((i) => i.key === 'fx')?.value)
  .then((n) => { if (n) console.log(`[avisos] ${n} enviados`); })
  .catch((e) => console.error('[avisos]', e));
const refreshAll = () => prices.refresh().catch((e) => console.error('[precios]', e)).then(checkAlerts);
if (!config.disablePriceRefresh) {
  refreshAll();
  setInterval(refreshAll, config.priceRefreshMinutes * 60e3).unref();
}
// Los recordatorios con fecha se revisan cada hora aunque no haya refresco de precios.
setInterval(checkAlerts, 3600e3).unref();

function shutdown() {
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

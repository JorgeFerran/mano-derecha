import { config } from './config.js';
import { openDb } from './db.js';
import { buildApp } from './app.js';
import { allProviders } from './prices/providers.js';
import { createPriceService } from './prices/service.js';
import { runAlerts } from './alerts.js';

const db = openDb(config.dbFile);
const prices = createPriceService(db, allProviders(config));
const app = buildApp({ db, config, prices });

const server = app.listen(config.port, () => {
  console.log(`Mano Derecha en http://localhost:${config.port}`);
});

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

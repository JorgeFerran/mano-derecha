import { config } from './config.js';
import { openDb } from './db.js';
import { buildApp } from './app.js';
import { allProviders } from './prices/providers.js';
import { createPriceService } from './prices/service.js';

const db = openDb(config.dbFile);
const prices = createPriceService(db, allProviders(config));
const app = buildApp({ db, config, prices });

const server = app.listen(config.port, () => {
  console.log(`Mano Derecha en http://localhost:${config.port}`);
});

// Precios en vivo: al arrancar y después cada PRICE_REFRESH_MINUTES.
if (!config.disablePriceRefresh) {
  prices.refresh().catch((e) => console.error('[precios]', e));
  setInterval(() => prices.refresh().catch((e) => console.error('[precios]', e)), config.priceRefreshMinutes * 60e3).unref();
}

function shutdown() {
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

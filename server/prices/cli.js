// Actualiza los precios a mano: npm run prices:refresh
import { config } from '../config.js';
import { openDb } from '../db.js';
import { allProviders } from './providers.js';
import { createPriceService } from './service.js';

const db = openDb(config.dbFile);
const svc = createPriceService(db, allProviders(config));
const results = await svc.refresh();
for (const r of results) console.log(r.ok ? '✔' : '✘', r.id, r.ok ? `${r.saved} valores` : r.error);
for (const i of svc.current().items.filter((x) => x.live)) console.log(`  ${i.key.padEnd(10)} ${i.value}  (${i.source}, ${i.asOf})`);
db.close();

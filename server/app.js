import express from 'express';
import path from 'node:path';
import { ROOT } from './config.js';
import { createAuth, requireAdmin } from './auth.js';
import { userDataRouter } from './user-data.js';
import { sameOriginJson } from './security.js';
import { vehicleRouter, createVehicleService } from './vehicle.js';
import { sharesRouter } from './shares.js';
import { assistantRouter } from './assistant.js';
import { alertsRouter } from './alerts.js';
import { adminRouter } from './admin.js';
import { httpsOnly, siteRouter } from './site.js';
import { visitsRouter } from './visits.js';

/** Construye la app Express. Recibe dependencias para poder probarla sin red ni disco. */
export function buildApp({ db, config, prices, vehicles = createVehicleService(config), anthropic }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy ?? 'loopback');
  app.use(httpsOnly(config));

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src https://fonts.gstatic.com",
        // Fotos de los modelos: Wikimedia Commons (licencias libres, con crédito)
        "img-src 'self' data: https://upload.wikimedia.org",
        "connect-src 'self'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
    });
    next();
  });

  const api = express.Router();
  api.use(express.json({ limit: '32kb' }));
  api.use(sameOriginJson);
  api.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

  const auth = createAuth(db, config);
  api.use(auth.loadUser);
  api.use('/auth', auth.router);
  api.use('/me/alerts', alertsRouter(db));
  api.use('/me', userDataRouter(db));
  api.use('/vehicle', vehicleRouter(db, vehicles));
  api.use('/shares', sharesRouter(db, config));
  api.use('/assistant', assistantRouter(db, config, { client: anthropic }));
  api.use('/admin', adminRouter(db, config, prices));
  api.use('/visit', visitsRouter(db));

  api.get('/prices', (req, res) => res.json(prices.current()));
  api.post('/prices/refresh', requireAdmin, async (req, res) => {
    const results = await prices.refresh();
    res.json({ results, ...prices.current() });
  });
  api.get('/health', (req, res) => res.json({ ok: true }));

  api.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));
  // Errores: JSON mal formado, cuerpo demasiado grande o fallos inesperados.
  api.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON no válido.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Datos demasiado grandes.' });
    console.error(err);
    res.status(500).json({ error: 'Error interno. Inténtalo de nuevo.' });
  });

  app.use('/api', api);
  app.use(siteRouter(config));
  // El service worker y el manifiesto no se cachean en el navegador: así las versiones nuevas llegan enseguida.
  app.use(['/sw.js', '/manifest.webmanifest'], (req, res, next) => { res.set('Cache-Control', 'no-cache'); next(); });
  app.use(express.static(path.join(ROOT, 'public'), { index: 'index.html', maxAge: config.isProd ? '1h' : 0 }));
  return app;
}

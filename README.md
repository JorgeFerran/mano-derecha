# Mano Derecha

Asistente para traer un coche a España desde Reino Unido o Alemania: calcula el viaje (ruta, paradas, horarios, túnel o ferry), el coste total con impuestos y tasas, y guía los trámites. Con cuentas de usuario para guardar cálculos, favoritos y el progreso.

Además:
- **Consulta por matrícula británica**: datos oficiales de la DVLA (CO₂, año, MOT, impuesto) e historial de MOT de la DVSA con gráfico de kilómetros y avisos de manipulación, óxido y defectos peligrosos. Sin claves, prueba con la matrícula de ejemplo `MD15 DEM`.
- **¿Compensa?**: con el precio de uno igual en España calcula el ahorro, el precio máximo de compra y la oferta recomendada.
- **Comparador** de hasta 3 coches con el mismo viaje.
- **Exportar**: PDF (imprimir), enlace de solo lectura para compartir (90 días) y calendario `.ics` con el viaje y los plazos de los trámites.
- **Funciona sin conexión** (PWA instalable): guarda el último viaje y los últimos precios.
- **Asistente con IA** (API de Claude) que puede usar tu cálculo como contexto.
- **Avisos por correo**: cambio de la libra y recordatorios de trámites.
- **Panel de administración**: métricas, estado de las fuentes y precios de referencia editables.
- **Logos de las 21 marcas** en fichas, filtros y selector.

## Arrancar

Necesita Node.js 22.13 o superior (usa `node:sqlite`, sin dependencias nativas).

```powershell
npm install
```

```powershell
npm run dev
```

Abre http://localhost:3000. La base de datos se crea sola en `data/mano-derecha.db`.

Otros comandos:

| Comando | Qué hace |
|---|---|
| `npm start` | Servidor en modo normal |
| `npm test` | Pruebas de la API (auth, datos, precios) y del motor de cálculo |
| `npm run prices:refresh` | Consulta ahora todas las fuentes de precios y muestra el resultado |

Configuración opcional: copia `.env.example` a `.env`.

## Estructura

```
server/
  index.js          arranque y refresco periódico de precios
  app.js            Express: cabeceras de seguridad, rutas /api y estáticos
  db.js             SQLite con migraciones
  security.js       scrypt, cookies, validación, límite de intentos, CSRF
  auth.js           /api/auth: registro, login, logout, recuperar y cambiar contraseña, sesiones, borrar cuenta
  user-data.js      /api/me: favoritos, cálculos guardados y checklist de trámites
  mailer.js         envío de correos: consola o Resend
  vehicle.js        /api/vehicle/:reg: DVLA + historial de MOT de la DVSA
  shares.js         /api/shares: enlaces de solo lectura
  assistant.js      /api/assistant: preguntas con la API de Claude
  alerts.js         /api/me/alerts y envío de avisos
  admin.js          /api/admin: métricas y precios de referencia
  prices/
    providers.js    fuentes en vivo (cambio, gasolina UK/FR/ES/DE, boletín UE)
    service.js      guarda y combina el mejor dato de cada precio
public/
  index.html, css/styles.css, manifest.webmanifest, sw.js (sin conexión), img/ (iconos)
  js/app.js         navegación y eventos
  js/state.js, api.js, util.js, ics.js (calendario)
  js/data/          modelos (39), logos de marca, ciudades y rutas, supuestos con fuentes, guía, ayuda
  js/engine/        motor de cálculo puro (lo usan el navegador y las pruebas)
  js/views/         Viaje, Coches, Trámites, Ayuda, Cuenta
scripts/            gen-brands.mjs (logos desde Simple Icons) y gen-icons.mjs (iconos de la app)
test/               node --test
```

## API

| Método y ruta | Descripción |
|---|---|
| `POST /api/auth/register` | `{name, email, password, remember}` |
| `POST /api/auth/login` | `{email, password, remember}`; 5 intentos por correo cada 15 min |
| `POST /api/auth/logout` | Cierra la sesión actual |
| `GET /api/auth/me` | Usuario actual o `null` |
| `PATCH /api/auth/profile` | `{name}` |
| `POST /api/auth/password` | `{current, next}`; cierra las demás sesiones |
| `POST /api/auth/forgot` / `reset` | Enlace de un solo uso, caduca en 1 h |
| `GET /api/auth/sessions`, `POST /api/auth/sessions/close-others` | Sesiones abiertas |
| `DELETE /api/auth/account` | `{password}`; borra todo en cascada |
| `GET/PUT/DELETE /api/me/favorites/:modelId` | Favoritos |
| `GET/POST /api/me/calculations`, `GET/DELETE /api/me/calculations/:id` | Historial de cálculos |
| `GET/PUT /api/me/checklist` | Progreso de la guía de trámites |
| `GET /api/prices` | Supuestos actuales con fuente, fecha y si son en vivo |
| `POST /api/prices/refresh` | Solo administradores (`ADMIN_EMAILS`) |
| `GET /api/vehicle/:reg` | Datos DVLA + historial MOT de una matrícula británica (30 consultas por hora) |
| `POST /api/shares`, `GET /api/shares/:token`, `GET /api/shares/mine`, `DELETE /api/shares/:token` | Enlaces de solo lectura |
| `POST /api/assistant` | `{question, context}`; requiere sesión; límite diario por usuario |
| `GET/POST /api/me/alerts`, `DELETE /api/me/alerts/:id` | Avisos de cambio de la libra y recordatorios |
| `GET /api/admin/stats`, `GET /api/admin/prices`, `PUT/DELETE /api/admin/prices/:key`, `POST /api/admin/alerts/run` | Administración |

Seguridad: contraseñas con scrypt y sal; el token de sesión va en cookie `HttpOnly; SameSite=Lax` (y `Secure` en producción) y en la base de datos solo se guarda su SHA-256; las peticiones que cambian datos exigen JSON y mismo origen; CSP estricta sin scripts en línea; mensajes de login y recuperación que no revelan qué correos existen.

## Precios

| Dato | Fuente | Frecuencia |
|---|---|---|
| Cambio £ → € | BCE vía Frankfurter | En vivo (días laborables) |
| Gasolina y diésel Francia | Flujo oficial prix-carburants (~9.800 estaciones) | En vivo |
| Gasolina y diésel España | Geoportal del Ministerio (respaldo: boletín UE) | En vivo |
| Gasolina y diésel Reino Unido | Feeds abiertos de precios de las cadenas (Asda…) | En vivo |
| Gasolina y diésel Alemania | Boletín Petrolero UE; Tankerkönig si pones `TANKERKOENIG_API_KEY` | Semanal / en vivo |
| Túnel, ferris, peajes, carga eléctrica, trámites | Revisados a mano, con fuente y fecha en `public/js/data/assumptions.js` | Última revisión 05/12/2026 |

Si una fuente falla, se usa la siguiente o el valor de referencia; un dato en vivo de más de 10 días deja de usarse. Cada precio se ve en la app (Ajustes) con su fuente, fecha y si es en vivo.

**No hay API pública** para tarifas de LeShuttle, DFDS/P&O o Brittany Ferries, ni para peajes por trayecto: esos importes son referencias revisadas a mano. Los vuelos y hoteles son estimaciones por temporada.

## Claves opcionales

Todo funciona sin claves; cada una activa algo más (ver `.env.example`):

| Variable | Activa | Cómo conseguirla |
|---|---|---|
| `DVLA_API_KEY` | Datos del coche por matrícula | Gratis en el registro del Vehicle Enquiry Service de la DVLA |
| `MOT_CLIENT_ID`, `MOT_CLIENT_SECRET`, `MOT_API_KEY`, `MOT_TOKEN_URL` | Historial de MOT y kilómetros | Gratis, previa solicitud a la DVSA |
| `ANTHROPIC_API_KEY` | Asistente “Pregunta lo que quieras” | `ant auth login` en el servidor, o una clave de la Claude Console |
| `MAIL_MODE=resend` + `RESEND_API_KEY` | Correos reales (recuperar contraseña y avisos) | resend.com |
| `TANKERKOENIG_API_KEY` | Gasolina alemana en tiempo real | creativecommons.tankerkoenig.de |

Los logos de marca vienen de [Simple Icons](https://simpleicons.org/) (CC0); las marcas que no están allí (Mercedes-Benz, Jaguar, Land Rover, Lotus, Alfa Romeo, Lexus…) llevan un monograma. Los logotipos son marcas registradas de sus dueños y se usan solo para identificar la marca del coche.

## Publicar

La guía paso a paso está en [DESPLIEGUE.md](DESPLIEGUE.md) (Railway con Docker y disco persistente).
Incluye HTTPS obligatorio en producción, copias diarias de la base de datos (`server/backup.js`),
`/robots.txt`, `/sitemap.xml` y las páginas `/legal/aviso-legal`, `/legal/privacidad` y `/legal/cookies`
(rellena `LEGAL_OWNER`, `LEGAL_NIF`, `LEGAL_EMAIL` y `LEGAL_ADDRESS`).

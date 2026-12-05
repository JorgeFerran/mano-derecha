# Mano Derecha

Asistente para traer un coche a España desde Reino Unido o Alemania: calcula el viaje (ruta, paradas, horarios, túnel o ferry), el coste total con impuestos y tasas, y guía los trámites. Con cuentas de usuario para guardar cálculos, favoritos y el progreso.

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
  mailer.js         envío de correos (de momento, a la consola)
  prices/
    providers.js    fuentes en vivo (cambio, gasolina UK/FR/ES/DE, boletín UE)
    service.js      guarda y combina el mejor dato de cada precio
public/
  index.html, css/styles.css
  js/app.js         navegación y eventos
  js/state.js, api.js, util.js
  js/data/          modelos (39), ciudades y rutas, supuestos con fuentes, guía, ayuda
  js/engine/        motor de cálculo puro (lo usan el navegador y las pruebas)
  js/views/         Viaje, Coches, Trámites, Ayuda, Cuenta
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

## Pendiente para producción

- Configurar un proveedor de correo real en `server/mailer.js` (ahora el enlace de recuperación sale en la consola).
- Servir detrás de HTTPS con `NODE_ENV=production` y `PUBLIC_URL`.
- Copias de seguridad del archivo SQLite.

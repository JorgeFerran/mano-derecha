# Publicar Mano Derecha en Internet (Railway)

Guía paso a paso para que cualquiera pueda entrar en la web y crear su cuenta.
Tiempo: unos 15–20 minutos. Coste: Railway cobra por uso, unos 5 $/mes para una web como esta; el dominio, unos 10–15 €/año.

El proyecto ya trae todo lo necesario: `Dockerfile`, `railway.json` (con chequeo de salud en `/api/health`),
HTTPS obligatorio, copias de seguridad diarias de la base de datos, `robots.txt`, `sitemap.xml`
y las páginas de aviso legal, privacidad y cookies.

---

## 1. Sube el código a GitHub

1. Crea una cuenta en <https://github.com> si no tienes.
2. Crea un repositorio **privado** vacío, por ejemplo `mano-derecha` (sin README).
3. En la carpeta del proyecto, ejecuta (cambia `TU_USUARIO`):

   ```powershell
   git remote add origin https://github.com/TU_USUARIO/mano-derecha.git
   git push -u origin main
   ```

> El archivo `.env` no se sube (está en `.gitignore`): las claves se ponen en Railway.

## 2. Crea el proyecto en Railway

1. Entra en <https://railway.com> con tu cuenta de GitHub.
2. **New Project → Deploy from GitHub repo →** elige `mano-derecha`.
3. Railway detecta el `Dockerfile` y empieza a construir. El primer intento puede fallar
   porque aún no hay disco ni variables: es normal, sigue con los pasos.

## 3. Añade el disco para la base de datos (imprescindible)

Sin disco, las cuentas de usuario se borrarían en cada actualización.

1. En el servicio: clic derecho o **⌘K → Add Volume**.
2. **Mount path:** `/data`
3. Con 1 GB sobra para miles de usuarios.

## 4. Variables de entorno

En el servicio → **Variables → Raw Editor**, pega esto y rellénalo:

```
NODE_ENV=production
# Railway monta el disco como root: esto deja que la app escriba en /data
RAILWAY_RUN_UID=0
PUBLIC_URL=https://tudominio.es
ADMIN_EMAILS=tu-correo@ejemplo.com

# Correo real (recuperar contraseña y avisos): https://resend.com (plan gratis)
MAIL_MODE=resend
RESEND_API_KEY=re_xxxxxxxx
MAIL_FROM=Mano Derecha <avisos@tudominio.es>

# Aviso legal y privacidad (obligatorio en España si la web es pública)
LEGAL_OWNER=Tu nombre y apellidos
LEGAL_NIF=12345678Z
LEGAL_EMAIL=contacto@tudominio.es
LEGAL_ADDRESS=Ciudad, provincia

# Opcionales
# ANTHROPIC_API_KEY=sk-ant-...     # asistente "Pregunta lo que quieras" (se paga por uso)
# ASSISTANT_PER_DAY=20
# DVLA_API_KEY=...                 # consulta de matrículas británicas
# TANKERKOENIG_API_KEY=...         # gasolina alemana en tiempo real
```

No hace falta poner `PORT` ni `DB_FILE`: Railway da el puerto y el `Dockerfile` ya guarda la base de datos en `/data`.

Al guardar, Railway vuelve a desplegar. En **Deployments → View logs** deberías ver
`Mano Derecha en http://localhost:XXXX (producción)`. Si falta algo importante, el registro lo avisa con líneas `[config]`.

## 5. Dominio

1. **Settings → Networking → Generate Domain** te da uno gratis tipo `mano-derecha.up.railway.app` (ya funciona con HTTPS).
2. Para tu propio dominio: cómpralo (DonDominio, Namecheap, Cloudflare…), y en Railway **Custom Domain** → escribe `tudominio.es`.
   Railway te dice qué registro DNS (CNAME) crear en tu proveedor. En unos minutos tendrás HTTPS automático.
3. Cuando funcione, pon ese dominio en `PUBLIC_URL`.

### Correo con tu dominio (Resend)

En Resend → **Domains → Add domain** y añade los registros DNS que te indique. Hasta que no lo verifiques, los correos no saldrán desde `avisos@tudominio.es`.

## 6. Primeras comprobaciones

- Abre la web, crea tu cuenta con el correo de `ADMIN_EMAILS`: tendrás el panel de administración en **Cuenta**.
- Prueba **¿Olvidaste la contraseña?** para confirmar que llega el correo.
- Abre `https://tudominio.es/legal/privacidad` y revisa que salen tus datos.
- `https://tudominio.es/api/health` debe responder `{"ok":true}`.

## 7. Que salga en Google

1. Entra en <https://search.google.com/search-console> → **Añadir propiedad → Dominio** → `tudominio.es`.
2. Verifica con el registro DNS TXT que te da Google.
3. En **Sitemaps**, envía `https://tudominio.es/sitemap.xml`.
4. Tarda de unos días a unas semanas en aparecer en los resultados.

## Copias de seguridad

Cada día (y un minuto después de cada arranque) se guarda una copia de la base de datos en `/data/backups/`,
y se conservan las 7 últimas. Para tener además una copia fuera, Railway permite **Backups** del volumen
en la pestaña del disco. Variables: `BACKUP_KEEP` (cuántas guardar, `0` para desactivar) y `BACKUP_DIR`.

## Actualizar la web

Cada `git push` a `main` vuelve a publicar la web sola en uno o dos minutos. Los usuarios y sus datos se conservan en el disco.

## Si algo falla

| Síntoma | Causa probable |
|---|---|
| Error de permisos al abrir la base de datos (EACCES, /data) | Falta `RAILWAY_RUN_UID=0` en las variables. |
| El despliegue no pasa el chequeo de salud | Falta el disco en `/data` o hay un error al arrancar: mira los registros. |
| No puedo iniciar sesión | La web debe abrirse con `https://`. Comprueba `NODE_ENV=production` y que entras por el dominio correcto. |
| No llegan correos | `MAIL_MODE=resend`, la clave de Resend y el dominio verificado en Resend. |
| Error 403 «Origen no permitido» | Estás usando un dominio distinto del que sirve la web (por ejemplo, un proxy intermedio). |

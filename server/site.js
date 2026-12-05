/**
 * Piezas para publicar la web: HTTPS obligatorio, robots.txt, sitemap.xml y páginas legales.
 */
import express from 'express';
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const LEGAL_PAGES = { privacidad: 'Política de privacidad', 'aviso-legal': 'Aviso legal', cookies: 'Política de cookies' };

/** En producción, redirige http → https (el proxy del hosting avisa con X-Forwarded-Proto) y activa HSTS. */
export function httpsOnly(config) {
  return (req, res, next) => {
    if (!config.isProd) return next();
    if (req.secure || req.get('x-forwarded-proto') === 'https') {
      res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      return next();
    }
    if (req.path === '/api/health') return next(); // el chequeo interno del hosting va por http
    res.redirect(308, 'https://' + req.get('host') + req.originalUrl);
  };
}

export function siteRouter(config) {
  const r = express.Router();
  const base = (req) => config.publicUrl || req.protocol + '://' + req.get('host');

  r.get('/robots.txt', (req, res) => {
    res.type('text/plain').send('User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ' + base(req) + '/sitemap.xml\n');
  });
  r.get('/sitemap.xml', (req, res) => {
    const urls = ['/', ...Object.keys(LEGAL_PAGES).map((k) => '/legal/' + k)];
    res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map((u) => '  <url><loc>' + esc(base(req) + u) + '</loc></url>').join('\n') + '\n</urlset>\n');
  });
  r.get('/legal', (req, res) => res.redirect(301, '/legal/privacidad'));
  r.get('/legal/:page', (req, res, next) => {
    if (!LEGAL_PAGES[req.params.page]) return next();
    res.set('Cache-Control', 'public, max-age=3600').type('html').send(legalPage(req.params.page, config, base(req)));
  });
  return r;
}

/* ---------- textos legales ---------- */
function legalPage(page, config, url) {
  const L = config.legal || {}, missing = '<mark>[pendiente: configúralo en el servidor]</mark>';
  const who = esc(L.owner) || missing, mail = L.email ? '<a href="mailto:' + esc(L.email) + '">' + esc(L.email) + '</a>' : missing;
  const id = (L.nif ? ', con NIF ' + esc(L.nif) : '') + (L.address ? ', con domicilio en ' + esc(L.address) : '');
  const site = esc(url.replace(/^https?:\/\//, ''));
  const body = {
    privacidad: `
<p>Responsable del tratamiento: <b>${who}</b>${id}. Contacto: ${mail}.</p>
<h2>Qué datos tratamos</h2>
<ul>
<li><b>Cuenta</b>: nombre, correo electrónico y contraseña (guardada cifrada con un hash; nadie puede leerla).</li>
<li><b>Lo que guardas</b>: cálculos de viaje, coches favoritos, lista de trámites, avisos y enlaces compartidos.</li>
<li><b>Seguridad</b>: la dirección IP y el navegador de cada sesión abierta, y los intentos de inicio de sesión, para evitar accesos indebidos.</li>
<li><b>Visitas</b>: para saber cuánta gente usa la web contamos las visitas sin cookies. Con la IP y el navegador se calcula un código que cambia cada día y no permite saber quién eres; la IP no se guarda. Solo guardamos el día, la sección vista, el tipo de dispositivo y la web de la que llegas. Si tu navegador pide no ser rastreado, no se cuenta.</li>
<li><b>Asistente</b>: si usas «Pregunta lo que quieras», tu pregunta (y, si lo marcas, tu cálculo) se envía a Anthropic para generar la respuesta. No envíes datos personales en la pregunta.</li>
</ul>
<h2>Para qué y con qué base</h2>
<p>Para darte el servicio que pides al crear la cuenta (ejecución del contrato: art. 6.1.b RGPD) y para mantener la web segura (interés legítimo: art. 6.1.f RGPD). No vendemos tus datos ni los usamos para publicidad.</p>
<h2>Quién más los trata</h2>
<ul>
<li>El proveedor de alojamiento de la web, donde están el servidor y la base de datos.</li>
<li>El servicio de envío de correo, para los avisos y la recuperación de contraseña.</li>
<li>Anthropic, solo si usas el asistente.</li>
<li>Google Fonts, que sirve los tipos de letra y recibe tu dirección IP al cargar la página.</li>
<li>Wikimedia Commons, que sirve las fotos de los coches y recibe tu dirección IP al mostrarlas.</li>
</ul>
<p>Algunos de estos proveedores pueden estar fuera del Espacio Económico Europeo; en ese caso la transferencia se ampara en cláusulas contractuales tipo de la Comisión Europea o en una decisión de adecuación.</p>
<h2>Cuánto tiempo</h2>
<p>Mientras tengas la cuenta. Puedes borrarla tú mismo desde <b>Cuenta → Borrar mi cuenta</b>: se eliminan todos tus datos al momento. Las copias de seguridad se renuevan solas y desaparecen en unos 7 días. Los enlaces compartidos caducan solos.</p>
<h2>Tus derechos</h2>
<p>Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a ${mail}. Si crees que no hemos atendido bien tu petición, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" rel="noopener">aepd.es</a>).</p>`,
    'aviso-legal': `
<p>En cumplimiento de la Ley 34/2002 (LSSI-CE), el titular de ${site} es <b>${who}</b>${id}. Contacto: ${mail}.</p>
<h2>Uso de la web</h2>
<p>Mano Derecha es una herramienta orientativa para planificar la importación de un coche desde Reino Unido o Alemania. Los cálculos de impuestos, costes, precios de mercado y viajes son <b>estimaciones</b> basadas en datos públicos y en supuestos que pueden cambiar o no ajustarse a tu caso.</p>
<p>No sustituye el asesoramiento de un gestor administrativo, un agente de aduanas ni de la administración. Antes de comprar, confirma impuestos, homologación y aduana con un profesional. El titular no se hace responsable de decisiones tomadas solo con la información de esta web.</p>
<h2>Enlaces y marcas</h2>
<p>La web enlaza a portales de terceros sin relación con el titular, que no responde de su contenido. Los nombres y logotipos de marcas de coches pertenecen a sus dueños y se usan solo para identificar el vehículo.</p>
<h2>Legislación</h2>
<p>Se rige por la legislación española.</p>`,
    cookies: `
<p>Esta web solo usa lo imprescindible para funcionar. <b>No hay cookies de publicidad ni de analítica.</b></p>
<table><thead><tr><th>Nombre</th><th>Para qué</th><th>Duración</th></tr></thead><tbody>
<tr><td>Cookie de sesión</td><td>Mantenerte con la sesión iniciada.</td><td>Hasta que cierres sesión o caduque (12 horas, o 30 días si marcas «Mantener la sesión iniciada»).</td></tr>
<tr><td>Almacenamiento local del navegador</td><td>Recordar tus últimas respuestas, el comparador y la lista de trámites en este dispositivo, y que la web funcione sin conexión.</td><td>Hasta que lo borres en tu navegador.</td></tr>
</tbody></table>
<p>Son técnicas y necesarias, por eso no piden consentimiento (art. 22.2 LSSI). Puedes borrarlas desde la configuración de tu navegador.</p>`,
  }[page];
  const nav = Object.entries(LEGAL_PAGES).map(([k, t]) => (k === page ? '<b>' + t + '</b>' : '<a href="/legal/' + k + '">' + t + '</a>')).join(' · ');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${LEGAL_PAGES[page]} · Mano Derecha</title><link rel="icon" href="/img/icon-192.png">
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:760px;margin:0 auto;padding:24px;color:#1b1b1b}h1{font-size:1.9rem;margin:.4em 0}h2{font-size:1.15rem;margin-top:1.6em}
a{color:#b5001f}nav{font-size:.95rem}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:8px;text-align:left;vertical-align:top}mark{background:#ffe08a}footer{margin-top:40px;font-size:.85rem;color:#666}</style></head>
<body><p><a href="/">← Volver a Mano Derecha</a></p><nav>${nav}</nav><h1>${LEGAL_PAGES[page]}</h1>${body}
<footer>Última actualización: diciembre de 2026.</footer></body></html>`;
}

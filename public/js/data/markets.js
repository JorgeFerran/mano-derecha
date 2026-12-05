/**
 * Dónde buscar coche: portales de segunda mano, subastas y especialistas en clásicos.
 * `find(q)` da un enlace de búsqueda para un modelo. Cuando la web no tiene un
 * formato de búsqueda estable, se busca dentro de la web con Google (site:).
 */
const enc = encodeURIComponent;
const site = (domain) => (q) => 'https://www.google.com/search?q=' + enc('site:' + domain + ' ' + q);

export const MARKET_GROUPS = [
  { id: 'uk', title: 'Reino Unido', sub: 'Volante a la derecha, mucho clásico británico y precios bajos en premium.' },
  { id: 'de', title: 'Alemania', sub: 'El mayor mercado de Europa; sin aduana ni arancel al ser UE.' },
  { id: 'cl', title: 'Clásicos y subastas en Europa', sub: 'Especialistas, sobre todo en Países Bajos, Bélgica y Alemania.' },
  { id: 'es', title: 'España (para comparar precio)', sub: 'Mira cuánto cuesta aquí antes de decidir si compensa importar.' },
];

/** [grupo, nombre, web, para qué sirve, consejo, búsqueda] */
export const MARKETS = [
  ['uk', 'AutoTrader UK', 'https://www.autotrader.co.uk', 'El portal más grande de Reino Unido, con indicador de precio justo.', 'Filtra por "Trade" para concesionarios con garantía.', site('autotrader.co.uk')],
  ['uk', 'PistonHeads', 'https://www.pistonheads.com', 'Deportivos y coches de entusiasta, muchos con historial completo.', 'El foro es útil para preguntar por un coche concreto.', site('pistonheads.com')],
  ['uk', 'eBay Motors UK', 'https://www.ebay.co.uk/b/Cars/9801', 'Subastas y "compra ya" de particulares y talleres.', 'Nunca pagues fuera de eBay ni por adelantado sin ver el coche.', (q) => 'https://www.ebay.co.uk/sch/i.html?_sacat=9801&_nkw=' + enc(q)],
  ['uk', 'Car & Classic', 'https://www.carandclassic.com', 'El portal de clásicos de Reino Unido, también con subastas.', 'Ideal para MG, Triumph, Jaguar y Mini clásicos.', (q) => 'https://www.carandclassic.com/search?q=' + enc(q)],
  ['uk', 'Collecting Cars', 'https://collectingcars.com', 'Subastas online de coches especiales, con muchas fotos y vídeo.', 'Suma la comisión del comprador al precio final.', site('collectingcars.com')],
  ['uk', 'Gumtree', 'https://www.gumtree.com/cars', 'Anuncios de particulares, precios bajos.', 'Más riesgo de estafa: ve el coche y el V5C en persona.', (q) => 'https://www.gumtree.com/search?search_category=cars&q=' + enc(q)],
  ['uk', 'Motors.co.uk', 'https://www.motors.co.uk', 'Concesionarios de todo el país.', 'Bueno para comparar precio con AutoTrader.', site('motors.co.uk')],
  ['uk', 'BCA', 'https://www.bca.co.uk', 'Subastas de coches de flota y renting.', 'Suele exigir cuenta profesional: úsalo con un comprador o agente.', site('bca.co.uk')],
  ['de', 'mobile.de', 'https://www.mobile.de', 'El portal líder en Alemania, con muchísimos concesionarios.', 'Activa el filtro "Händler" y mira la valoración del vendedor.', site('mobile.de')],
  ['de', 'AutoScout24', 'https://www.autoscout24.de', 'Gran oferta en Alemania y en toda Europa.', 'Cambia el país en el buscador para ver Países Bajos, Bélgica o Italia.', site('autoscout24.de')],
  ['de', 'Kleinanzeigen', 'https://www.kleinanzeigen.de/s-autos/c216', 'Anuncios entre particulares (antes eBay Kleinanzeigen).', 'De particular: sin IVA deducible y sin garantía.', (q) => 'https://www.kleinanzeigen.de/s-autos/' + enc(q.toLowerCase().replace(/\s+/g, '-')) + '/k0c216'],
  ['de', 'AutoScout24 Europa', 'https://www.autoscout24.com', 'Misma web en versión europea: Países Bajos, Bélgica, Austria…', 'Dentro de la UE no hay aduana: el cálculo es como Alemania.', site('autoscout24.com')],
  ['cl', 'Classic Trader', 'https://www.classic-trader.com', 'Clásicos de concesionarios de toda Europa.', 'Muchos coches con documentación alemana y peritaje.', site('classic-trader.com')],
  ['cl', 'Gallery Aaldering', 'https://www.gallery-aaldering.com', 'Gran especialista en clásicos en Países Bajos (MGB, Mercedes, Porsche…).', 'Precios de concesionario: suelen ser coches revisados.', site('gallery-aaldering.com')],
  ['cl', 'E&R Classics', 'https://www.erclassics.com', 'Cientos de clásicos en stock en Países Bajos.', 'Pide fotos de los bajos y un vídeo arrancando en frío.', site('erclassics.com')],
  ['cl', 'Catawiki', 'https://www.catawiki.com', 'Subastas semanales de clásicos en toda Europa.', 'Suma la comisión y el transporte; revisa bien las fotos.', site('catawiki.com')],
  ['cl', 'Classic Driver', 'https://www.classicdriver.com', 'Clásicos y deportivos de alta gama de toda Europa.', 'Más caro, pero con vendedores profesionales.', site('classicdriver.com')],
  ['es', 'coches.net', 'https://www.coches.net', 'El portal de coches más grande de España.', 'Compara el mismo modelo, año y kilómetros.', site('coches.net')],
  ['es', 'Wallapop', 'https://es.wallapop.com', 'Particulares en España.', 'Útil para ver precios reales de particulares.', (q) => 'https://es.wallapop.com/search?category_id=100&keywords=' + enc(q)],
  ['es', 'Milanuncios', 'https://www.milanuncios.com/coches-de-segunda-mano', 'Anuncios de particulares y profesionales.', 'Comprueba siempre el informe de la DGT.', site('milanuncios.com')],
];

/** Texto de búsqueda para un modelo: "MG MGB Roadster", "CUPRA Formentor"… */
export function searchText(m) {
  const base = m.name.split(/\s*[/(]/)[0].trim();
  const parts = m.make.split(/\s*\/\s*/);
  return base.toLowerCase().startsWith(parts[0].toLowerCase()) || parts.some((p) => base.toLowerCase().startsWith(p.toLowerCase())) ? base : parts[0] + ' ' + base;
}

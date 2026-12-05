/**
 * Supuestos de cálculo con su valor de referencia, fuente y fecha.
 * El servidor sustituye los que tienen fuente en vivo (cambio y combustible);
 * el resto se revisan a mano. Última revisión completa: 05/12/2026.
 *
 * [clave, etiqueta, valor, grupo, fuente, url, fecha del dato]
 */
export const REVIEWED = '2026-12-05';

const S = {
  bce: ['BCE vía Frankfurter', 'https://www.frankfurter.app/'],
  asda: ['Asda, datos abiertos de precios (media de ~790 estaciones)', 'https://storelocator.asda.com/fuel_prices_data.json'],
  frgov: ['Gobierno francés, prix-carburants (media de ~9.800 estaciones)', 'https://data.economie.gouv.fr/explore/dataset/prix-des-carburants-en-france-flux-instantane-v2/'],
  wob: ['Boletín Petrolero de la UE vía prix-carburant.eu', 'https://prix-carburant.eu/es/precios-carburante-europa/'],
  zap: ['Zapmap, índice de precios de carga rápida (oct. 2026)', 'https://www.zapmap.com/ev-stats/charging-price-index'],
  eleport: ['Eleport, mediana europea de carga rápida (oct. 2026)', 'https://eleport.com/'],
  tollfr: ['Hausse des péages 2026 (+0,86 %); París–Burdeos 61,05 €', 'https://media.roole.fr/quotidien/au-volant/tarifs-des-peages-la-hausse-annuelle-est-entree-en-vigueur-le-1er-fevrier-2026'],
  toll_es: ['Peajes 2026 (+3,64–4,68 %); AP-68 libre desde nov. 2026', 'https://www.motorpasion.com/industria/ano-nuevo-autopistas-caras-estrenamos-2026-pagando-estas-carreteras-peaje'],
  leshuttle: ['LeShuttle: billete Standard desde 116 £ por coche y trayecto', 'https://www.leshuttle.com/uk-en/tickets-fares-add-ons/standard-fares-and-prices'],
  dfds: ['DFDS desde 99–114 £; media AFerry de noviembre 104 £', 'https://www.aferry.com/dover-calais/'],
  bf: ['Medias de Direct Ferries/Ferryhopper para coche + cabina (651–705 €)', 'https://www.directferries.com/portsmouth_santander_ferry.htm'],
  carrier: ['Camión compartido 0,30–0,50 €/km (MuchoNeumático); pide presupuesto', 'https://www.muchoneumatico.com/blog/consejos/transportar-coche-grua-precio/'],
  carwow: ['Carwow: costes de importar desde Alemania', 'https://www.carwow.es/blog/comprar-coche-importado-alemania'],
  est: ['Estimación de Mano Derecha', ''],
};

const A = (key, label, value, group, src, date) => ({ key, label, value, group, source: src[0], url: src[1], asOf: date });

export const ASSUMPTIONS = [
  A('fx', 'Cambio £ → €', 1.1989, 'Cambio', S.bce, '2026-12-04'),
  A('tank', 'Depósito del coche (litros)', 50, 'Coche', S.est, REVIEWED),
  A('consOverride', 'Consumo real (l o kWh/100 km; 0 = automático)', 0, 'Coche', S.est, REVIEWED),
  A('p_uk_gas', 'Gasolina E10 Reino Unido (£/l)', 1.540, 'Combustible', S.asda, '2026-12-04'),
  A('p_uk_dsl', 'Diésel Reino Unido (£/l)', 1.874, 'Combustible', S.asda, '2026-12-04'),
  A('p_fr_gas', 'Gasolina SP95 Francia (€/l)', 1.986, 'Combustible', S.frgov, '2026-12-05'),
  A('p_fr_dsl', 'Diésel Francia (€/l)', 2.047, 'Combustible', S.frgov, '2026-12-05'),
  A('p_de_gas', 'Gasolina Alemania (€/l)', 1.927, 'Combustible', S.wob, '2026-11-30'),
  A('p_de_dsl', 'Diésel Alemania (€/l)', 2.105, 'Combustible', S.wob, '2026-11-30'),
  A('p_es_gas', 'Gasolina 95 España (€/l)', 1.497, 'Combustible', S.wob, '2026-11-30'),
  A('p_es_dsl', 'Diésel España (€/l)', 1.731, 'Combustible', S.wob, '2026-11-30'),
  A('p_uk_ev', 'Carga rápida Reino Unido (£/kWh)', 0.82, 'Combustible', S.zap, '2026-10-31'),
  A('p_fr_ev', 'Carga rápida Francia (€/kWh)', 0.55, 'Combustible', S.eleport, '2026-10-31'),
  A('p_de_ev', 'Carga rápida Alemania (€/kWh)', 0.55, 'Combustible', S.eleport, '2026-10-31'),
  A('p_es_ev', 'Carga rápida España (€/kWh)', 0.55, 'Combustible', S.eleport, '2026-10-31'),
  A('tollFr', 'Peajes Francia (€/km de autopista)', 0.095, 'Carretera', S.tollfr, '2026-02-01'),
  A('tollEs', 'Peajes España (€/km medio)', 0.015, 'Carretera', S.toll_es, '2026-11-11'),
  A('hotel', 'Hotel por noche, económico (€)', 75, 'Alojamiento', S.est, REVIEWED),
  A('hotelComfort', 'Hotel por noche, cómodo (€)', 115, 'Alojamiento', S.est, REVIEWED),
  A('flightBase', 'Vuelo de ida por persona, precio base (€)', 110, 'Vuelos', S.est, REVIEWED),
  A('tunnelBase', 'Túnel Folkestone–Calais, coche, ida (€)', 150, 'Canal y ferry', S.leshuttle, REVIEWED),
  A('ferryCanal', 'Ferry Dover–Calais, coche, ida (€)', 125, 'Canal y ferry', S.dfds, REVIEWED),
  A('ferryBase', 'Ferry Portsmouth–Bilbao/Santander, coche, 2 personas y cabina (€)', 620, 'Canal y ferry', S.bf, REVIEWED),
  A('ferryCabinUp', 'Mejora de cabina (€)', 150, 'Canal y ferry', S.est, REVIEWED),
  A('ferryExtraPax', 'Pasajero extra en el ferry (€)', 110, 'Canal y ferry', S.est, REVIEWED),
  A('carrierUK', 'Transportista UK → España (€)', 1700, 'Transporte', S.carrier, REVIEWED),
  A('carrierDE', 'Transportista Alemania → España (€)', 1100, 'Transporte', S.carrier, REVIEWED),
  A('inspector', 'Inspección independiente antes de comprar (€)', 250, 'Trámites', S.est, REVIEWED),
  A('insurance', 'Seguro temporal desde UK (€)', 120, 'Trámites', S.est, REVIEWED),
  A('dePlates', 'Placas temporales y seguro en Alemania (€)', 120, 'Trámites', S.carwow, REVIEWED),
  A('coc', 'COC desde UK (€)', 200, 'Trámites', S.est, REVIEWED),
  A('cocDE', 'COC desde Alemania (€)', 75, 'Trámites', S.carwow, REVIEWED),
  A('homolog', 'Ficha reducida / ingeniería, UK (€)', 350, 'Trámites', S.est, REVIEWED),
  A('homologDE', 'Homologación individual si no hay COC (€)', 400, 'Trámites', S.carwow, REVIEWED),
  A('rhd', 'Adaptación de faros y velocímetro, UK (€)', 150, 'Trámites', S.est, REVIEWED),
  A('translation', 'Traducción jurada, UK (€)', 100, 'Trámites', S.est, REVIEWED),
  A('gestoria', 'Gestoría (€)', 225, 'Trámites', S.est, REVIEWED),
  A('gestoriaPremium', 'Gestoría, servicio completo (€)', 300, 'Trámites', S.est, REVIEWED),
];

/** Tasas fijas y tipos. Tasa DGT 1.1 confirmada para 2026 en la sede de la DGT. */
export const FIXED = { dgt: 99.77, itvUK: 70, itvDE: 80, platesUK: 40, platesDE: 25, ivtm: 80, duty: 0.10, iva: 0.21, itp: 0.06 };

/** Comunidades que han subido los tipos del impuesto de matriculación (RACE). */
export const IEDMT_REGIONS_UP = ['Andalucía', 'Asturias', 'Baleares', 'Cantabria', 'Cataluña', 'Murcia', 'Comunidad Valenciana'];

export function defaultAssumptions() {
  const o = {};
  for (const a of ASSUMPTIONS) o[a.key] = a.value;
  return o;
}

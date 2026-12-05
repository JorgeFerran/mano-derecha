/**
 * Más fichas de modelos: MG, clásicos británicos, SUV, furgonetas, eléctricos y
 * los coches más buscados en Reino Unido y Alemania.
 * Mismo formato que models.js. Los CO₂ marcados como aproximados (co2approx) son
 * orientativos: el bueno es el del V5C o el COC del coche concreto.
 */
const UKo = (w) => `Se fabrica en Reino Unido${w ? ' (' + w + ')' : ''}. Podría optar a preferencia arancelaria si cumple las reglas de origen.`;
const EUo = (w) => `Se fabrica en ${w} (UE). Podría optar a preferencia arancelaria si cumple las reglas de origen.`;
const JPo = 'Se fabrica en Japón: no tiene origen UK/UE, se aplica el arancel general.';
const CNo = 'Se fabrica en China: no tiene origen UK/UE, se aplica el arancel general.';
const USo = 'Se fabrica en Estados Unidos: no tiene origen UK/UE, se aplica el arancel general.';
const KRo = 'Se fabrica en Corea del Sur: no tiene origen UK/UE, se aplica el arancel general.';
const TRo = 'Se fabrica en Turquía: no tiene origen UK/UE a efectos del acuerdo UE–Reino Unido, se aplica el arancel general.';
const INo = 'Se fabrica en India: no tiene origen UK/UE, se aplica el arancel general.';
const MAo = 'Se fabrica en Marruecos o Rumanía según el año: pide el COC para saber el origen.';
const CLASSIC = 'Clásico de más de 30 años: puede ir por la vía de vehículo histórico o de colección. Consulta con un gestor antes de comprar.';

/** Variante: V(id, etiqueta, [desde, hasta], motor, potencia, CO₂, norma, puntos, extra) */
const V = (id, label, y, engine, hp, co2, euro, issues, extra = {}) => ({ id, label, y, engine, hp, co2, euro, issues, ...extra });
const A = { co2approx: true };
const EV = (kwh, battery) => ({ fuel: 'ev', kwh, battery });
const M = (id, make, name, span, origin, originText, rust, blurb, variants) => ({ id, make, name, span, origin, originText, rust, blurb, variants });

export const MORE_MODELS = [
 /* ---------------- MG ---------------- */
 M('mgb', 'MG', 'MGB Roadster / GT', '1962–1980', 'UK', UKo('Abingdon'), 3,
  'El descapotable británico clásico por excelencia. En UK hay cientos a la venta y los recambios son baratos; el óxido manda en el precio.', [
   V('chrome', 'Paragolpes cromados (1962–1974)', [1962, 1974], '1.8 gasolina (B-Series)', '95 CV', 220, 'Anterior a Euro 1', [
     ['ox', 'Óxido en estribos (sills), largueros, suelo, pasos de rueda y bajos de las puertas. Los estribos son estructurales: mira con el coche elevado.'],
     ['ox', 'Mira si lleva carrocería nueva Heritage (bueno) o parches soldados encima (malo).'],
     ['mec', 'Overdrive de la caja que no entra, ruidos del diferencial y fugas de aceite (normales en poca cantidad).'],
     ['doc', CLASSIC]], A),
   V('rubber', 'Paragolpes de goma (1974–1980)', [1974, 1980], '1.8 gasolina (B-Series)', '85–95 CV', 225, 'Anterior a Euro 1', [
     ['ox', 'Mismos puntos de óxido que el cromado; suele ser más barato.'],
     ['mec', 'Suspensión más alta de fábrica: muchos están rebajados, pide qué se hizo.'],
     ['doc', CLASSIC]], A),
  ]),
 M('midget', 'MG', 'Midget', '1961–1979', 'UK', UKo('Abingdon'), 3,
  'Roadster pequeño y muy barato de mantener; ideal para un primer clásico.', [
   V('mk3', 'Mk III / 1500 (1966–1979)', [1966, 1979], '1.3 / 1.5 gasolina', '65 CV', 200, 'Anterior a Euro 1', [
     ['ox', 'Estribos, suelo, pasos de rueda y anclajes de la ballesta trasera.'],
     ['mec', 'El 1500 (motor Triumph) sufre de cojinetes del cigüeñal si no se cuidó.'],
     ['doc', CLASSIC]], A),
  ]),
 M('mgf', 'MG', 'MGF / TF', '1995–2011', 'UK', UKo('Longbridge'), 2,
  'Biplaza de motor central muy barato en UK. La junta de culata es su talón de Aquiles.', [
   V('mgf', 'MGF / TF 1.6–1.8 (1995–2011)', [1995, 2011], '1.8 gasolina (K-Series)', '120–160 CV', 190, 'Euro 2–4', [
     ['mec', 'Junta de culata del motor K-Series: pide factura de cambio con junta reforzada (MLS) y revisa el refrigerante.'],
     ['mec', 'Suspensión Hydragas (MGF) que pierde altura; el TF lleva muelles.'],
     ['ox', 'Óxido en los subchasis y tubos de refrigeración bajo el coche.'],
     ['doc', 'Con más de 20 años y sin Euro 6, la homologación es el punto crítico.']], A),
  ]),
 M('mgzs', 'MG', 'ZS EV', '2019–hoy', 'CN', CNo, 1,
  'SUV eléctrico asequible; en UK se vendió muchísimo y hay mucha oferta de segunda mano.', [
   V('zs44', '44,5 kWh (2019–2021)', [2019, 2021], 'Eléctrico, batería de 44,5 kWh', '143 CV', 0, 'Cero emisiones', [
     ['ele', 'Autonomía real corta en autopista (unos 220 km): planifica bien las cargas.'],
     ['ele', 'Pide el estado de salud de la batería y las actualizaciones de software.']], EV(19, 42)),
   V('zs72', 'Long Range 72 kWh (2021–2024)', [2021, 2024], 'Eléctrico, batería de 72 kWh', '156 CV', 0, 'Cero emisiones', [
     ['ele', 'Carga rápida limitada a unos 92 kW: paradas algo más largas.'],
     ['doc', 'Desde UK paga arancel del 10 % e IVA aunque sea eléctrico (hecho en China).']], EV(18, 68)),
  ]),
 M('mg4', 'MG', 'MG4 Electric', '2022–hoy', 'CN', CNo, 1,
  'Compacto eléctrico con mucha autonomía por su precio. Muy abundante en UK.', [
   V('mg4se', 'SE / Trophy 51–77 kWh (2022–hoy)', [2022, 2026], 'Eléctrico, batería de 51–77 kWh', '170–245 CV', 0, 'Cero emisiones', [
     ['ele', 'Revisa que tenga las actualizaciones de software (fallos de pantalla y de la llave).'],
     ['mec', 'Desgaste de neumáticos traseros (tracción trasera).'],
     ['doc', 'Arancel general desde UK por fabricarse en China.']], EV(17, 61)),
  ]),
 M('mghs', 'MG', 'HS (híbrido enchufable)', '2019–hoy', 'CN', CNo, 1,
  'SUV familiar barato; la versión enchufable es la más buscada.', [
   V('hsphev', '1.5 T-GDI PHEV (2020–hoy)', [2020, 2026], '1.5 gasolina híbrido enchufable', '258 CV', 43, 'Euro 6', [
     ['ele', 'Comprueba la autonomía eléctrica real y que la batería carga al 100 %.'],
     ['mec', 'Caja automática de 10 velocidades: tirones a baja velocidad.']], A),
  ]),

 /* ---------------- Clásicos británicos ---------------- */
 M('tr6', 'Triumph', 'TR6', '1968–1976', 'UK', UKo('Coventry'), 3,
  'Seis cilindros británico muy apreciado; en UK hay buen mercado de restaurados.', [
   V('tr6pi', '2.5 PI / carburadores (1968–1976)', [1968, 1976], '2.5 gasolina 6 cilindros', '106–150 CV', 260, 'Anterior a Euro 1', [
     ['ox', 'Chasis separado: óxido en los anclajes del diferencial trasero y en los brazos.'],
     ['mec', 'Inyección Lucas (PI) delicada; muchos llevan carburadores.'],
     ['doc', CLASSIC]], A),
  ]),
 M('spitfire', 'Triumph', 'Spitfire', '1962–1980', 'UK', UKo('Canley'), 3,
  'Descapotable pequeño y barato, con capó que se abre entero.', [
   V('spit1500', '1300 / 1500 (1967–1980)', [1967, 1980], '1.3 / 1.5 gasolina', '63–71 CV', 200, 'Anterior a Euro 1', [
     ['ox', 'Chasis y estribos; el capó delantero también se pica.'],
     ['mec', 'Eje trasero de ballesta transversal: sobreviraje si está gastado.'],
     ['doc', CLASSIC]], A),
  ]),
 M('minicl', 'Austin / Rover', 'Mini clásico', '1959–2000', 'UK', UKo('Longbridge'), 3,
  'Icono británico; los últimos Rover Mini Cooper (1990–2000) son los más fáciles de matricular.', [
   V('cooper', 'Rover Mini Cooper 1.3i (1991–2000)', [1991, 2000], '1.3 gasolina', '63 CV', 180, 'Euro 1–2', [
     ['ox', 'Subchasis, suelo, estribos, faldones y bajos de puertas.'],
     ['mec', 'Caja de cambios ruidosa (comparte aceite con el motor).'],
     ['doc', 'Si tiene menos de 30 años, la homologación es complicada: consulta antes.']], A),
   V('classic', 'Austin / Morris Mini (1959–1990)', [1959, 1990], '0.85–1.3 gasolina', '34–70 CV', 170, 'Anterior a Euro 1', [
     ['ox', 'Óxido estructural muy habitual: revisa con el coche elevado.'],
     ['doc', CLASSIC]], A),
  ]),
 M('etype', 'Jaguar', 'E-Type', '1961–1975', 'UK', UKo('Coventry'), 3,
  'El clásico británico más deseado. Precio alto: inspección profesional obligatoria.', [
   V('s1', 'Series 1–3 (1961–1975)', [1961, 1975], '3.8 / 4.2 6 cilindros o 5.3 V12 gasolina', '265–276 CV', 330, 'Anterior a Euro 1', [
     ['ox', 'Monocasco: óxido en el suelo, estribos y el bastidor delantero tubular.'],
     ['mec', 'Frenos traseros interiores y sobrecalentamiento del V12.'],
     ['doc', 'Comprueba que los números de chasis y motor coinciden (matching numbers): decide el valor.'],
     ['doc', CLASSIC]], A),
  ]),
 M('xjs', 'Jaguar', 'XJ-S / XJS', '1975–1996', 'UK', UKo('Coventry'), 3,
  'Gran turismo barato para lo que es; el seis cilindros es más fiable que el V12.', [
   V('xjs40', '4.0 6 cilindros (1991–1996)', [1991, 1996], '4.0 gasolina 6 cilindros', '223 CV', 300, 'Euro 1', [
     ['ox', 'Estribos, pasos de rueda traseros y anclajes de la suspensión trasera.'],
     ['ele', 'Electricidad caprichosa: elevalunas, capota y cuadro.'],
     ['doc', 'Si tiene menos de 30 años, la homologación es complicada.']], A),
  ]),
 M('morgan', 'Morgan', 'Plus 4', '1950–hoy', 'UK', UKo('Malvern'), 2,
  'Hecho a mano con estructura de madera; se revende muy bien.', [
   V('plus4', 'Plus 4 2.0 (2005–2019)', [2005, 2019], '2.0 gasolina', '145–154 CV', 190, 'Euro 4–5', [
     ['ox', 'Chasis de acero: óxido en la parte trasera si no está galvanizado.'],
     ['mec', 'Estructura de madera (fresno): busca podredumbre en los bajos de las puertas.']], A),
  ]),
 M('caterham', 'Caterham', 'Seven', '1973–hoy', 'UK', UKo('Dartford'), 1,
  'Ligero y radical; muchos son kits montados por el dueño.', [
   V('seven', 'Seven 270 / 310 / 420 (2013–hoy)', [2013, 2026], '1.6–2.0 gasolina', '135–210 CV', 160, 'Euro 6', [
     ['doc', 'Si es kit car, pide la documentación del montaje: la homologación en España es difícil.'],
     ['mec', 'Uso en circuito: revisa chasis, soldaduras y suspensión.']], A),
  ]),
 M('exige', 'Lotus', 'Exige S2 / S3', '2004–2021', 'UK', UKo('Hethel'), 1,
  'Hermano coupé del Elise con motor Toyota; muy cotizado.', [
   V('exiges', 'S2 1.8 / S3 3.5 V6 (2004–2021)', [2004, 2021], '1.8 o 3.5 V6 gasolina', '190–430 CV', 235, 'Euro 4–6', [
     ['mec', 'Chasis de aluminio pegado: daños por golpes son caros. Inspección obligatoria.'],
     ['mec', 'Uso en circuito: embrague, frenos y rótulas.']], A),
  ]),
 M('vantage', 'Aston Martin', 'V8 Vantage', '2005–2017', 'UK', UKo('Gaydon'), 1,
  'Deportivo británico que en UK cuesta mucho menos que en España.', [
   V('v8v', '4.3 / 4.7 V8 (2005–2017)', [2005, 2017], '4.3–4.7 V8 gasolina', '385–436 CV', 328, 'Euro 4–5', [
     ['mec', 'Embrague del manual y de la caja Sportshift: pide el desgaste en diagnosis.'],
     ['mec', 'Corrosión en los brazos de suspensión de aluminio.'],
     ['doc', 'Historial de servicio en concesionario Aston: afecta mucho al valor.']], A),
  ]),
 M('contgt', 'Bentley', 'Continental GT', '2003–hoy', 'UK', UKo('Crewe'), 1,
  'Pierde mucho valor en UK: lujo a precio de compacto, pero mantenimiento caro.', [
   V('gtw12', 'W12 / V8 (2003–2018)', [2003, 2018], '6.0 W12 o 4.0 V8 gasolina', '507–635 CV', 338, 'Euro 4–6', [
     ['mec', 'Suspensión neumática, discos y pastillas muy caros.'],
     ['ele', 'Electrónica compleja: diagnosis completa antes de pagar.']], A),
  ]),

 /* ---------------- Jaguar y Land Rover ---------------- */
 M('jagxf', 'Jaguar', 'XF', '2008–2024', 'UK', UKo('Castle Bromwich'), 1,
  'Berlina premium muy depreciada en UK.', [
   V('xf20d', '2.0d / 3.0d (2015–2024)', [2015, 2024], '2.0 diésel', '163–240 CV', 118, 'Euro 6', [
     ['mec', 'Motor Ingenium diésel: cadena de distribución y filtro de partículas.'],
     ['ele', 'Pantalla InControl lenta o con fallos.']]),
  ]),
 M('jagxe', 'Jaguar', 'XE', '2015–2024', 'UK', UKo('Castle Bromwich'), 1,
  'Rival del Serie 3 con buen chasis.', [
   V('xe20', '2.0 gasolina / diésel (2015–2024)', [2015, 2024], '2.0 diésel', '163–180 CV', 109, 'Euro 6', [
     ['mec', 'Cadena de distribución del Ingenium y EGR.'],
     ['ele', 'Fallos de sensores y del sistema de infoentretenimiento.']]),
  ]),
 M('fpace', 'Jaguar', 'F-Pace', '2016–hoy', 'UK', UKo('Solihull'), 1,
  'SUV de Jaguar, muy vendido en UK.', [
   V('fp20d', '2.0d / 3.0d (2016–hoy)', [2016, 2026], '2.0 diésel', '163–300 CV', 139, 'Euro 6', [
     ['mec', 'Filtro de partículas y AdBlue en diésel.'],
     ['ele', 'Actualizaciones de software pendientes y fallos de llave.']]),
  ]),
 M('evoque', 'Land Rover', 'Range Rover Evoque', '2011–hoy', 'UK', UKo('Halewood'), 1,
  'SUV compacto de lujo muy abundante en UK.', [
   V('evo1', 'L538 2.2 / 2.0 (2011–2018)', [2011, 2018], '2.0 diésel', '150–180 CV', 139, 'Euro 5–6', [
     ['mec', 'Caja automática ZF de 9 velocidades: tirones y fallos de software.'],
     ['mec', 'Filtro de partículas en uso urbano.']]),
   V('evo2', 'L551 mild hybrid (2019–hoy)', [2019, 2026], '2.0 diésel mild hybrid', '163–204 CV', 165, 'Euro 6', [
     ['ele', 'Batería de 48 V y avisos del sistema híbrido.'],
     ['ele', 'Pantallas Touch Pro Duo: congelaciones.']], A),
  ]),
 M('discosport', 'Land Rover', 'Discovery Sport', '2015–hoy', 'UK', UKo('Halewood'), 1,
  'SUV familiar con 5+2 plazas.', [
   V('ds20d', '2.0 TD4 / D180 (2015–hoy)', [2015, 2026], '2.0 diésel', '150–240 CV', 139, 'Euro 6', [
     ['mec', 'Cadena de distribución del Ingenium: ruidos al arrancar.'],
     ['mec', 'Caja de 9 velocidades y diferencial trasero (Haldex).']]),
  ]),
 M('def2020', 'Land Rover', 'Defender (L663)', '2020–hoy', 'EU', EUo('Eslovaquia (Nitra)'), 1,
  'El Defender moderno se fabrica en Eslovaquia: con COC europeo, origen UE.', [
   V('d250', 'D200–D300 / P400 (2020–hoy)', [2020, 2026], '3.0 diésel mild hybrid', '200–300 CV', 230, 'Euro 6', [
     ['ele', 'Muchas llamadas a revisión y actualizaciones de software: compruébalas.'],
     ['mec', 'Suspensión neumática.']], A),
  ]),
 M('rrl405', 'Land Rover', 'Range Rover (L405)', '2013–2021', 'UK', UKo('Solihull'), 1,
  'Lujo máximo con una depreciación enorme en UK.', [
   V('l405', '3.0 SDV6 / 4.4 SDV8 (2013–2021)', [2013, 2021], '3.0 diésel V6', '258–339 CV', 196, 'Euro 6', [
     ['mec', 'Suspensión neumática: compresor y fuelles.'],
     ['mec', 'Cigüeñal y turbos del 3.0 SDV6: pide historial de aceite.'],
     ['ele', 'Electrónica: puertas, llaves y pantallas.']]),
  ]),

 /* ---------------- Porsche ---------------- */
 M('p991', 'Porsche', '911 (991)', '2011–2019', 'EU', EUo('Alemania (Stuttgart)'), 1,
  'El 911 moderno: en UK con volante a la derecha está algo más barato.', [
   V('991c', 'Carrera / S (2011–2019)', [2011, 2019], '3.4–3.8 o 3.0 turbo gasolina', '350–450 CV', 212, 'Euro 5–6', [
     ['mec', 'Pide el informe de sobrerrevoluciones (over-rev) en diagnosis.'],
     ['mec', 'Caja PDK: revisión de aceite y embragues.']]),
  ]),
 M('cayman981', 'Porsche', 'Boxster / Cayman (981 / 718)', '2012–hoy', 'EU', EUo('Alemania'), 1,
  'Motor central y chasis de referencia.', [
   V('981', '981 2.7 / 3.4 seis cilindros (2012–2016)', [2012, 2016], '2.7–3.4 gasolina', '265–340 CV', 206, 'Euro 6', [
     ['mec', 'Informe de sobrerrevoluciones y consumo de aceite.'],
     ['mec', 'Radiadores delanteros que acumulan hojas y se pican.']]),
   V('718', '718 2.0 / 2.5 turbo (2016–hoy)', [2016, 2026], '2.0–2.5 turbo gasolina', '300–350 CV', 168, 'Euro 6', [
     ['mec', 'Radiadores y sensores; comprueba la garantía Porsche Approved.'],
     ['doc', 'GTS 4.0 y GT4 (seis cilindros) cotizan aparte.']]),
  ]),
 M('cayenne', 'Porsche', 'Cayenne', '2002–hoy', 'EU', EUo('Eslovaquia (Bratislava)'), 1,
  'SUV de Porsche; las versiones diésel y E-Hybrid son las más buscadas.', [
   V('cay92a', '92A diésel / S E-Hybrid (2010–2017)', [2010, 2017], '3.0 V6 diésel', '245–262 CV', 189, 'Euro 5–6', [
     ['mec', 'Suspensión neumática y cardán (soporte central).'],
     ['doc', 'Diésel afectado por la llamada a revisión de emisiones: compruébalo.']]),
   V('cay9y', 'E3 E-Hybrid (2018–hoy)', [2018, 2026], '3.0 V6 gasolina híbrido enchufable', '462 CV', 72, 'Euro 6', [
     ['ele', 'Batería de alta tensión y cargador de a bordo.'],
     ['mec', 'Neumáticos y frenos muy caros.']], A),
  ]),
 M('macan', 'Porsche', 'Macan', '2014–hoy', 'EU', EUo('Alemania (Leipzig)'), 1,
  'El Porsche más vendido; muy líquido en el mercado.', [
   V('macans', 'S / GTS (2014–2024)', [2014, 2024], '3.0 V6 turbo gasolina', '340–440 CV', 212, 'Euro 6', [
     ['mec', 'Caja PDK y bomba de agua.'],
     ['mec', 'Comprueba el estado de los discos (desgaste rápido).']]),
  ]),
 M('taycan', 'Porsche', 'Taycan', '2019–hoy', 'EU', EUo('Alemania (Stuttgart)'), 1,
  'Eléctrico de Porsche con una depreciación muy fuerte: oportunidad en UK y Alemania.', [
   V('tay4s', '4S / Turbo (2019–hoy)', [2019, 2026], 'Eléctrico, batería de 79–93 kWh', '530–761 CV', 0, 'Cero emisiones', [
     ['ele', 'Llamadas a revisión de la batería de alta tensión: compruébalas con el VIN.'],
     ['ele', 'Pide el estado de salud de la batería (SoH) en un concesionario.']], EV(23, 79)),
  ]),

 /* ---------------- BMW ---------------- */
 M('bmw1', 'BMW', 'Serie 1 (F20) 118d / M135i', '2011–2019', 'EU', EUo('Alemania (Leipzig)'), 1,
  'Compacto de propulsión trasera; el M135i/M140i es muy buscado.', [
   V('118d', '118d / 120d (2011–2019)', [2011, 2019], '2.0 diésel', '143–190 CV', 109, 'Euro 5–6', [
     ['mec', 'Cadena de distribución del N47 (hasta 2015): ruidos en frío.'],
     ['mec', 'Filtro de partículas y EGR.']]),
   V('m140', 'M135i / M140i (2012–2019)', [2012, 2019], '3.0 turbo gasolina', '320–340 CV', 179, 'Euro 6', [
     ['mec', 'Bomba de agua eléctrica y termostato.'],
     ['mec', 'Muchos con reprogramación: pídelo por escrito.']]),
  ]),
 M('bmw5', 'BMW', 'Serie 5 (F10 / G30)', '2010–2023', 'EU', EUo('Alemania (Dingolfing)'), 1,
  'Berlina grande con mucha oferta de flota en Alemania.', [
   V('520d', '520d / 530d (2010–2023)', [2010, 2023], '2.0 / 3.0 diésel', '190–286 CV', 119, 'Euro 5–6', [
     ['mec', 'Cadena de distribución (N47 en F10) y filtro de partículas.'],
     ['mec', 'Silentblocks del tren delantero.']]),
  ]),
 M('bmwx3', 'BMW', 'X3 (F25 / G01)', '2010–hoy', 'US', USo, 1,
  'El X3 se fabrica en Spartanburg (EE. UU.): desde UK paga arancel general; desde Alemania, nada.', [
   V('x3d', 'xDrive20d / 30d (2010–hoy)', [2010, 2026], '2.0 / 3.0 diésel', '190–286 CV', 142, 'Euro 5–6', [
     ['mec', 'Caja de transferencia xDrive: ruidos y tirones en curva.'],
     ['mec', 'Filtro de partículas y EGR.']]),
  ]),
 M('bmwx5', 'BMW', 'X5 (F15 / G05)', '2013–hoy', 'US', USo, 1,
  'SUV grande hecho en EE. UU.; el 45e híbrido enchufable paga poco impuesto de matriculación.', [
   V('x530d', 'xDrive30d / 40d (2013–hoy)', [2013, 2026], '3.0 diésel', '258–340 CV', 162, 'Euro 6', [
     ['mec', 'Suspensión neumática trasera.'],
     ['mec', 'Caja de transferencia y filtro de partículas.']]),
   V('x545e', 'xDrive45e / 50e (2019–hoy)', [2019, 2026], '3.0 gasolina híbrido enchufable', '394–489 CV', 32, 'Euro 6', [
     ['ele', 'Batería de alta tensión: autonomía eléctrica real.'],
     ['ele', 'Cargador de a bordo.']], A),
  ]),
 M('bmwi3', 'BMW', 'i3', '2013–2022', 'EU', EUo('Alemania (Leipzig)'), 1,
  'Urbano eléctrico de fibra de carbono, barato de segunda mano.', [
   V('i3120', '94 / 120 Ah (2016–2022)', [2016, 2022], 'Eléctrico, batería de 33–42 kWh', '170–184 CV', 0, 'Cero emisiones', [
     ['ele', 'Autonomía corta para el viaje: con 120 Ah unos 250 km reales. Mejor transportista.'],
     ['ele', 'Versión REx (con motor de gasolina): revisa el mantenimiento del motor.']], EV(16, 37)),
  ]),
 M('bmwm2', 'BMW', 'M2', '2016–hoy', 'MX', 'El M2 G87 se fabrica en México y el F87 en Alemania: depende de la generación.', 1,
  'Deportivo compacto de BMW M, muy deseado.', [
   V('m2f87', 'F87 M2 / Competition (2016–2021)', [2016, 2021], '3.0 turbo gasolina', '370–450 CV', 199, 'Euro 6', [
     ['mec', 'Uso en circuito: frenos, neumáticos y diferencial.'],
     ['mec', 'Cojinetes de biela del S55 (Competition): pide historial de aceite.']]),
  ]),
 M('z3', 'BMW', 'Z3', '1995–2002', 'US', USo, 2,
  'Roadster clásico moderno, barato en UK.', [
   V('z3', '1.9 / 2.8 / 3.0 (1995–2002)', [1995, 2002], '1.9–3.0 gasolina', '140–231 CV', 220, 'Euro 2–3', [
     ['mec', 'Anclajes del diferencial trasero que se agrietan en el chasis.'],
     ['doc', 'Sin Euro 6, la homologación es complicada: consulta antes.']], A),
  ]),

 /* ---------------- Audi ---------------- */
 M('a3', 'Audi', 'A3 / S3 (8V)', '2012–2020', 'EU', EUo('Alemania (Ingolstadt)'), 1,
  'Compacto premium; el S3 es la versión más buscada en UK.', [
   V('a3tdi', '1.6 / 2.0 TDI (2012–2020)', [2012, 2020], '2.0 diésel', '110–184 CV', 108, 'Euro 5–6', [
     ['mec', 'Filtro de partículas y EGR.'],
     ['doc', 'Motores EA189 (hasta 2015): comprueba la actualización de emisiones.']]),
   V('s3', 'S3 2.0 TFSI (2013–2020)', [2013, 2020], '2.0 turbo gasolina', '300–310 CV', 159, 'Euro 6', [
     ['mec', 'Bomba de agua, Haldex y caja S tronic.'],
     ['mec', 'Reprogramaciones frecuentes.']]),
  ]),
 M('rs3', 'Audi', 'RS3 (8V / 8Y)', '2015–hoy', 'EU', EUo('Hungría (Győr)'), 1,
  'Cinco cilindros turbo, uno de los compactos más rápidos.', [
   V('rs38v', '2.5 TFSI (2015–hoy)', [2015, 2026], '2.5 turbo gasolina 5 cilindros', '367–400 CV', 194, 'Euro 6', [
     ['mec', 'Embrague de la S tronic y Haldex con salidas de semáforo.'],
     ['mec', 'Frenos y neumáticos caros.']]),
  ]),
 M('q5', 'Audi', 'Q5', '2008–hoy', 'MX', 'Desde 2017 el Q5 se fabrica en México: desde UK paga arancel general.', 1,
  'SUV premium muy abundante en Alemania.', [
   V('q5tdi', '2.0 TDI / 40 TDI (2008–hoy)', [2008, 2026], '2.0 diésel', '150–204 CV', 139, 'Euro 5–6', [
     ['mec', 'Consumo de aceite del 2.0 TFSI (gasolina, hasta 2012).'],
     ['mec', 'Filtro de partículas y AdBlue.']]),
  ]),
 M('a6', 'Audi', 'A6 (C7 / C8)', '2011–hoy', 'EU', EUo('Alemania (Neckarsulm)'), 1,
  'Berlina o Avant grande con muchas unidades de flota en Alemania.', [
   V('a6tdi', '2.0 / 3.0 TDI (2011–hoy)', [2011, 2026], '2.0 / 3.0 diésel', '190–286 CV', 124, 'Euro 6', [
     ['mec', 'Caja S tronic / Tiptronic: servicios de aceite.'],
     ['mec', 'Filtro de partículas y AdBlue.']]),
  ]),
 M('q3', 'Audi', 'Q3', '2011–hoy', 'EU', EUo('Hungría / España (Martorell)'), 1,
  'SUV compacto premium; los primeros se hicieron en Martorell.', [
   V('q3tdi', '2.0 TDI / 35 TFSI (2011–hoy)', [2011, 2026], '2.0 diésel', '150–190 CV', 136, 'Euro 6', [
     ['mec', 'Filtro de partículas y EGR.'],
     ['mec', 'Caja S tronic en ciudad.']]),
  ]),

 /* ---------------- Mercedes-Benz ---------------- */
 M('aclass', 'Mercedes-Benz', 'Clase A (W176 / W177)', '2012–hoy', 'EU', EUo('Alemania (Rastatt)'), 1,
  'Compacto premium, el A45 AMG es el más deseado.', [
   V('a180d', 'A180d / A200 (2012–hoy)', [2012, 2026], '1.5 diésel', '109–116 CV', 108, 'Euro 6', [
     ['mec', 'Caja automática 7G-DCT: tirones a baja velocidad.'],
     ['ele', 'Pantallas MBUX: actualizaciones.']]),
   V('a45', 'A45 AMG (2013–hoy)', [2013, 2026], '2.0 turbo gasolina', '360–421 CV', 189, 'Euro 6', [
     ['mec', 'Embrague y caja de transferencia con uso intenso.'],
     ['mec', 'Turbo y reprogramaciones.']]),
  ]),
 M('eclass', 'Mercedes-Benz', 'Clase E (W212 / W213)', '2009–2023', 'EU', EUo('Alemania (Sindelfingen)'), 1,
  'Berlina de referencia; en Alemania hay muchísimas de flota y taxi.', [
   V('e220d', 'E220d / E350d (2009–2023)', [2009, 2023], '2.0 / 3.0 diésel', '170–286 CV', 117, 'Euro 5–6', [
     ['mec', 'Ex taxis con muchos kilómetros: comprueba el historial.'],
     ['mec', 'Filtro de partículas y AdBlue; suspensión neumática si la lleva.']]),
  ]),
 M('glc', 'Mercedes-Benz', 'GLC', '2015–hoy', 'EU', EUo('Alemania (Bremen)'), 1,
  'SUV medio; el 300de híbrido enchufable diésel es muy eficiente.', [
   V('glc220d', '220d / 300de (2015–hoy)', [2015, 2026], '2.0 diésel', '170–306 CV', 149, 'Euro 6', [
     ['mec', 'AdBlue y sensores de NOx.'],
     ['ele', 'Híbrido enchufable: batería y cargador de a bordo.']]),
  ]),
 M('gclass', 'Mercedes-Benz', 'Clase G (W463)', '1990–hoy', 'EU', EUo('Austria (Graz)'), 2,
  'Todoterreno icónico que mantiene su valor; se fabrica en Austria.', [
   V('g350d', 'G350d / G400d / G63 (2010–hoy)', [2010, 2026], '3.0 diésel', '211–330 CV', 260, 'Euro 6', [
     ['ox', 'Óxido en bajos y bisagras en las unidades anteriores a 2018.'],
     ['mec', 'Diferenciales y bloqueos: revisa que funcionan los tres.']], A),
  ]),
 M('slr230', 'Mercedes-Benz', 'SL (R230)', '2001–2011', 'EU', EUo('Alemania (Bremen)'), 1,
  'Descapotable de lujo con techo rígido, muy barato en UK.', [
   V('sl500', 'SL350 / SL500 (2001–2011)', [2001, 2011], '3.5 V6 / 5.0 V8 gasolina', '245–388 CV', 270, 'Euro 4', [
     ['mec', 'Suspensión ABC hidráulica: muy cara de reparar. Pide diagnosis.'],
     ['ele', 'Mecanismo del techo (bombas y sensores).'],
     ['doc', 'Sin Euro 6, homologación complicada desde UK: consulta antes.']], A),
  ]),
 M('sprinter', 'Mercedes-Benz', 'Sprinter', '2006–hoy', 'EU', EUo('Alemania (Düsseldorf)'), 2,
  'Furgoneta grande, base favorita para camper.', [
   V('spr', '2.1 / 3.0 CDI (2006–hoy)', [2006, 2026], '2.1 diésel', '114–190 CV', 220, 'Euro 5–6', [
     ['ox', 'Óxido en pasos de rueda, bajos de puertas y suelo.'],
     ['doc', 'Si es camper camperizada, la homologación de reforma en España exige proyecto e ITV.'],
     ['doc', 'Comprueba si es N1 (comercial): cambia los impuestos.']], A),
  ]),

 /* ---------------- Volkswagen ---------------- */
 M('golf7', 'Volkswagen', 'Golf (Mk7 / Mk8)', '2012–hoy', 'EU', EUo('Alemania (Wolfsburgo)'), 1,
  'El compacto más vendido de Europa: muchísima oferta en Alemania.', [
   V('g7tdi', '1.6 / 2.0 TDI (2012–2020)', [2012, 2020], '2.0 diésel', '115–150 CV', 106, 'Euro 5–6', [
     ['mec', 'Filtro de partículas y EGR.'],
     ['doc', 'EA189 (hasta 2015): actualización de emisiones.']]),
   V('g8etsi', '1.5 eTSI (2020–hoy)', [2020, 2026], '1.5 turbo gasolina mild hybrid', '130–150 CV', 128, 'Euro 6', [
     ['ele', 'Software del infoentretenimiento lento: actualízalo.'],
     ['mec', 'DSG de 7: tirones en maniobras.']]),
  ]),
 M('golfr', 'Volkswagen', 'Golf R (Mk7 / Mk8)', '2014–hoy', 'EU', EUo('Alemania (Wolfsburgo)'), 1,
  'El Golf más rápido, con tracción total. Muy buscado en UK.', [
   V('gr7', '2.0 TSI 4Motion (2014–hoy)', [2014, 2026], '2.0 turbo gasolina', '300–333 CV', 163, 'Euro 6', [
     ['mec', 'Haldex: servicio de aceite cada 3 años.'],
     ['mec', 'Bomba de agua y reprogramaciones.']]),
  ]),
 M('passat', 'Volkswagen', 'Passat (B8)', '2014–2023', 'EU', EUo('Alemania (Emden)'), 1,
  'Familiar de flota; el GTE es híbrido enchufable.', [
   V('pass20', '2.0 TDI / GTE (2014–2023)', [2014, 2023], '2.0 diésel', '150–240 CV', 114, 'Euro 6', [
     ['mec', 'Ex flota con muchos kilómetros: revisa el historial.'],
     ['mec', 'Caja DSG y filtro de partículas.']]),
  ]),
 M('tiguan', 'Volkswagen', 'Tiguan', '2007–hoy', 'EU', EUo('Alemania (Wolfsburgo)'), 1,
  'SUV familiar muy popular.', [
   V('tig2', 'Tiguan II 2.0 TDI (2016–2024)', [2016, 2024], '2.0 diésel', '150–240 CV', 138, 'Euro 6', [
     ['mec', 'Filtro de partículas y AdBlue.'],
     ['mec', 'DSG y Haldex en 4Motion.']]),
  ]),
 M('transporter', 'Volkswagen', 'Transporter / California (T5 / T6)', '2003–hoy', 'EU', EUo('Alemania (Hannover)'), 2,
  'La furgoneta camper más deseada; el California viene de fábrica con cocina y techo elevable.', [
   V('t6', 'T6 / T6.1 2.0 TDI (2015–hoy)', [2015, 2026], '2.0 diésel', '102–204 CV', 180, 'Euro 6', [
     ['mec', 'Embrague bimasa y DSG en el 4Motion.'],
     ['doc', 'Camperizaciones caseras: hace falta homologar la reforma en España.'],
     ['doc', 'Comprueba si figura como N1 o M1: cambian los impuestos.']], A),
   V('t5', 'T5 1.9 / 2.0 TDI (2003–2015)', [2003, 2015], '2.0 diésel', '84–180 CV', 200, 'Euro 4–5', [
     ['ox', 'Óxido en bajos de puertas, pasos de rueda y portón.'],
     ['doc', 'Desde UK antes de 2015 la homologación es difícil: consulta.']], A),
  ]),
 M('upgti', 'Volkswagen', 'up! GTI', '2018–2023', 'EU', EUo('Eslovaquia'), 1,
  'Pequeño y divertido; heredero espiritual del Golf GTI original.', [
   V('upgti', '1.0 TSI (2018–2023)', [2018, 2023], '1.0 turbo gasolina', '115 CV', 129, 'Euro 6', [
     ['mec', 'Embrague y caja con uso deportivo.'],
     ['mec', 'Pocos problemas: revisa mantenimiento y neumáticos.']]),
  ]),
 M('beetle', 'Volkswagen', 'Escarabajo clásico (Käfer)', '1938–2003', 'EU', EUo('Alemania o México según el año'), 3,
  'Clásico alemán; en Alemania hay muchos restaurados con buena documentación.', [
   V('kafer', '1200–1303 (1960–1980)', [1960, 1980], '1.2–1.6 gasolina refrigerado por aire', '34–50 CV', 200, 'Anterior a Euro 1', [
     ['ox', 'Plataforma, estribos, pasos de rueda y bajos de las aletas.'],
     ['mec', 'Motor refrigerado por aire: fugas y sobrecalentamiento.'],
     ['doc', CLASSIC]], A),
  ]),
 M('id3', 'Volkswagen', 'ID.3', '2020–hoy', 'EU', EUo('Alemania (Zwickau)'), 1,
  'Eléctrico compacto con buena carga rápida.', [
   V('id358', 'Pro 58 kWh / Pro S 77 kWh (2020–hoy)', [2020, 2026], 'Eléctrico, batería de 58–77 kWh', '150–204 CV', 0, 'Cero emisiones', [
     ['ele', 'Software 3.x o superior: comprueba que esté actualizado.'],
     ['ele', 'Estado de salud de la batería.']], EV(16, 58)),
  ]),
 M('scirocco', 'Volkswagen', 'Scirocco', '2008–2017', 'EU', EUo('Portugal (Palmela)'), 1,
  'Coupé práctico, el R es el más buscado.', [
   V('scir', '2.0 TSI / TDI (2008–2017)', [2008, 2017], '2.0 turbo gasolina', '150–280 CV', 160, 'Euro 5–6', [
     ['mec', 'Cadena de distribución del 2.0 TSI (hasta 2012).'],
     ['mec', 'DSG y bomba de agua.']]),
  ]),

 /* ---------------- Toyota y Lexus ---------------- */
 M('supra', 'Toyota', 'GR Supra (A90)', '2019–hoy', 'EU', EUo('Austria (Graz, Magna)'), 1,
  'Se fabrica en Austria junto al BMW Z4: origen UE.', [
   V('supra30', '3.0 / 2.0 (2019–hoy)', [2019, 2026], '3.0 turbo gasolina', '258–340 CV', 188, 'Euro 6', [
     ['mec', 'Uso en circuito: frenos y neumáticos.'],
     ['doc', 'Comprueba las llamadas a revisión (airbag y mecánicas).']]),
  ]),
 M('mr2', 'Toyota', 'MR2 Roadster (W30)', '1999–2007', 'JP', JPo, 2,
  'Roadster de motor central barato y divertido.', [
   V('mr2', '1.8 VVT-i (1999–2007)', [1999, 2007], '1.8 gasolina', '140 CV', 200, 'Euro 3–4', [
     ['mec', 'Consumo de aceite y pre-catalizadores que se rompen (motor 1ZZ hasta 2002).'],
     ['ox', 'Óxido en subchasis y bajos en coches británicos.'],
     ['doc', 'Sin Euro 6, homologación complicada: consulta antes.']], A),
  ]),
 M('celica', 'Toyota', 'Celica (T230)', '1999–2006', 'JP', JPo, 2,
  'Coupé ligero con motor que estira hasta 8.000 rpm (VVTL-i).', [
   V('celica', '1.8 VVT-i / VVTL-i (1999–2006)', [1999, 2006], '1.8 gasolina', '143–192 CV', 190, 'Euro 3–4', [
     ['mec', 'Leva del VVTL-i (190 CV): ruidos y consumo de aceite.'],
     ['doc', 'Sin Euro 6, homologación complicada: consulta antes.']], A),
  ]),
 M('rav4', 'Toyota', 'RAV4 Hybrid', '2016–hoy', 'JP', JPo, 1,
  'SUV híbrido fiable; en UK suele venir de Japón.', [
   V('rav4h', '2.5 Hybrid (2016–hoy)', [2016, 2026], '2.5 gasolina híbrido', '197–222 CV', 121, 'Euro 6', [
     ['ox', 'Robo de catalizadores frecuente en UK: comprueba que está y es original.'],
     ['ele', 'Batería híbrida: pide un chequeo de salud en Toyota.']]),
  ]),
 M('chr', 'Toyota', 'C-HR Hybrid', '2016–hoy', 'TR', 'Se fabrica en Turquía (Sakarya): no tiene origen UK/UE a efectos del acuerdo UE–Reino Unido, se aplica el arancel general.', 1,
  'SUV coupé híbrido; los primeros se hacían en Turquía.', [
   V('chr18', '1.8 / 2.0 Hybrid (2016–hoy)', [2016, 2026], '1.8 gasolina híbrido', '122–184 CV', 109, 'Euro 6', [
     ['mec', 'Pocos problemas: revisa el mantenimiento oficial.'],
     ['doc', 'Origen: pide el COC (Turquía no cuenta como origen UE para el arancel desde UK).']]),
  ]),
 M('aygo', 'Toyota', 'Aygo', '2005–hoy', 'EU', EUo('República Checa (Kolín)'), 1,
  'Urbano barato de mantener.', [
   V('aygo', '1.0 (2014–2022)', [2014, 2022], '1.0 gasolina', '69–72 CV', 95, 'Euro 6', [
     ['mec', 'Embrague y caja x-shift (automatizada) lenta.'],
     ['mec', 'Poco aislado para viajes largos: planifica paradas.']]),
  ]),
 M('lexusis', 'Lexus', 'IS 300h', '2013–hoy', 'JP', JPo, 1,
  'Berlina híbrida de propulsión trasera, muy fiable.', [
   V('is300h', 'IS 300h (2013–hoy)', [2013, 2026], '2.5 gasolina híbrido', '223 CV', 116, 'Euro 6', [
     ['mec', 'Muy fiable: revisa el mantenimiento oficial y la batería híbrida.'],
     ['ox', 'Robo de catalizadores en UK.']]),
  ]),
 M('lexusrx', 'Lexus', 'RX 450h', '2009–hoy', 'JP', JPo, 1,
  'SUV híbrido de lujo con fama de indestructible.', [
   V('rx450h', 'RX 450h (2015–2022)', [2015, 2022], '3.5 gasolina híbrido', '313 CV', 127, 'Euro 6', [
     ['mec', 'Pocos fallos: revisa la batería híbrida y los bujes.'],
     ['ele', 'Pantalla y joystick del infoentretenimiento.']]),
  ]),
 M('lexusct', 'Lexus', 'CT 200h', '2011–2020', 'JP', JPo, 1,
  'Compacto híbrido premium, económico de mantener.', [
   V('ct200h', 'CT 200h (2011–2020)', [2011, 2020], '1.8 gasolina híbrido', '136 CV', 94, 'Euro 5–6', [
     ['mec', 'Suspensión dura y amortiguadores traseros.'],
     ['ele', 'Batería de 12 V que deja el coche sin arrancar.']]),
  ]),

 /* ---------------- Honda, Nissan, Mazda, Subaru, Mitsubishi, Suzuki ---------------- */
 M('civicfk8', 'Honda', 'Civic Type R (FK8 / FL5)', '2017–hoy', 'UK', 'El FK8 (2017–2021) se hizo en Swindon (Reino Unido); el FL5 (desde 2022) en Japón.', 1,
  'Uno de los compactos deportivos más rápidos; se revaloriza.', [
   V('fk8', 'FK8 2.0 VTEC Turbo (2017–2021)', [2017, 2021], '2.0 turbo gasolina', '320 CV', 176, 'Euro 6', [
     ['mec', 'Uso en circuito: frenos, embrague y neumáticos.'],
     ['doc', 'Muy robado en UK: comprueba el historial (HPI).']]),
  ]),
 M('jazz', 'Honda', 'Jazz', '2001–hoy', 'UK', 'Hasta 2020 muchos se hicieron en Swindon (Reino Unido); después en Japón o China.', 1,
  'Pequeño muy fiable y espacioso; ideal para el día a día.', [
   V('jazz', '1.3 / 1.5 i-VTEC / e:HEV (2008–hoy)', [2008, 2026], '1.3 gasolina', '102–130 CV', 120, 'Euro 5–6', [
     ['mec', 'Caja CVT antigua: tirones.'],
     ['mec', 'Muy fiable: revisa mantenimiento.']]),
  ]),
 M('crv', 'Honda', 'CR-V', '2012–hoy', 'UK', 'Los CR-V de 2012–2018 se hicieron en Swindon; los posteriores, fuera de UK/UE.', 1,
  'SUV familiar muy fiable.', [
   V('crv16', '1.6 i-DTEC / 2.0 Hybrid (2012–hoy)', [2012, 2026], '1.6 diésel', '120–184 CV', 129, 'Euro 6', [
     ['mec', 'Filtro de partículas del diésel con uso urbano.'],
     ['mec', 'Embrague del manual.']]),
  ]),
 M('gtr', 'Nissan', 'GT-R (R35)', '2007–2025', 'JP', JPo, 1,
  'Superdeportivo japonés; en UK hay muchos con buena documentación.', [
   V('r35', '3.8 V6 biturbo (2007–2025)', [2007, 2025], '3.8 V6 turbo gasolina', '485–600 CV', 275, 'Euro 5–6', [
     ['mec', 'Caja de doble embrague: servicio cada 30.000 km y estado de embragues.'],
     ['mec', 'Muchos modificados: pide la lista de cambios.'],
     ['doc', 'Muy robado: comprueba el historial.']]),
  ]),
 M('juke', 'Nissan', 'Juke', '2010–hoy', 'UK', UKo('Sunderland'), 1,
  'SUV pequeño hecho en Inglaterra.', [
   V('juke2', 'Juke II 1.0 DIG-T (2019–hoy)', [2019, 2026], '1.0 turbo gasolina', '114 CV', 127, 'Euro 6', [
     ['mec', 'Caja DCT: tirones en maniobras.'],
     ['ele', 'Sensores de aparcamiento y pantalla.']]),
  ]),
 M('navara', 'Nissan', 'Navara (D23)', '2015–2021', 'ES', 'Se fabricó en Barcelona y en otros países: pide el COC para el origen.', 2,
  'Pick-up con suspensión trasera de muelles; cómoda para viaje.', [
   V('nav23', '2.3 dCi (2015–2021)', [2015, 2021], '2.3 diésel', '160–190 CV', 183, 'Euro 6', [
     ['ox', 'Óxido en el chasis y la caja.'],
     ['doc', 'Si es N1 (comercial) cambian los impuestos.']]),
  ]),
 M('rx7', 'Mazda', 'RX-7 (FD)', '1992–2002', 'JP', JPo, 2,
  'Mito del motor rotativo; muchos en UK son importaciones de Japón.', [
   V('fd', '1.3 biturbo rotativo (1992–2002)', [1992, 2002], '1.3 rotativo turbo gasolina', '239–280 CV', 300, 'Euro 1–2', [
     ['mec', 'Compresión del rotativo: pide la prueba de compresión por rotor.'],
     ['mec', 'Turbos secuenciales y sobrecalentamiento.'],
     ['doc', 'Importación japonesa a UK: papeles de la importación y kilómetros reales.']], A),
  ]),
 M('mazda3', 'Mazda', 'Mazda3', '2013–hoy', 'JP', JPo, 1,
  'Compacto con buen acabado y motores atmosféricos fiables.', [
   V('m3sky', '2.0 Skyactiv-G / X (2013–hoy)', [2013, 2026], '2.0 gasolina', '120–186 CV', 125, 'Euro 6', [
     ['mec', 'Muy fiable: revisa mantenimiento.'],
     ['ox', 'Óxido en bajos en coches británicos que pasan el invierno con sal.']]),
  ]),
 M('cx5', 'Mazda', 'CX-5', '2012–hoy', 'JP', JPo, 1,
  'SUV familiar muy equilibrado.', [
   V('cx5', '2.0 / 2.2 diésel (2012–hoy)', [2012, 2026], '2.2 diésel', '150–184 CV', 139, 'Euro 6', [
     ['mec', 'Diésel 2.2: dilución de aceite si solo hizo trayectos cortos.'],
     ['mec', 'Filtro de partículas.']]),
  ]),
 M('brz', 'Subaru', 'BRZ', '2012–hoy', 'JP', JPo, 1,
  'Gemelo del GT86, propulsión trasera y motor bóxer.', [
   V('brz', '2.0 / 2.4 bóxer (2012–hoy)', [2012, 2026], '2.0 gasolina', '200–234 CV', 181, 'Euro 6', [
     ['mec', 'Bomba de combustible (llamada a revisión 2019–2020).'],
     ['mec', 'Uso en circuito.']]),
  ]),
 M('forester', 'Subaru', 'Forester', '2013–hoy', 'JP', JPo, 1,
  'SUV con tracción total permanente, muy resistente.', [
   V('forester', '2.0 bóxer / e-Boxer (2013–hoy)', [2013, 2026], '2.0 gasolina', '150–240 CV', 185, 'Euro 6', [
     ['mec', 'Consumo de aceite en algunos FB20.'],
     ['mec', 'Caja CVT: pide el servicio.']], A),
  ]),
 M('outlander', 'Mitsubishi', 'Outlander PHEV', '2013–2021', 'JP', JPo, 1,
  'El híbrido enchufable más vendido de UK en su época: mucha oferta barata.', [
   V('outphev', '2.0 / 2.4 PHEV (2013–2021)', [2013, 2021], '2.4 gasolina híbrido enchufable', '203–224 CV', 46, 'Euro 6', [
     ['ele', 'Capacidad de la batería: pide la prueba de salud.'],
     ['ele', 'Carga rápida CHAdeMO: pocos puntos en ruta.']]),
  ]),
 M('l200', 'Mitsubishi', 'L200', '2006–hoy', 'ZA', 'Se fabrica en Tailandia: no tiene origen UK/UE, se aplica el arancel general.', 2,
  'Pick-up robusto.', [
   V('l200', '2.2 / 2.4 DI-D (2015–hoy)', [2015, 2026], '2.4 diésel', '150–181 CV', 186, 'Euro 6', [
     ['ox', 'Óxido en chasis y caja.'],
     ['doc', 'Si es N1 (comercial) cambian los impuestos.']]),
  ]),
 M('swift', 'Suzuki', 'Swift Sport', '2005–2024', 'JP', JPo, 1,
  'Pequeño ligero y divertido, muy barato de mantener.', [
   V('swiftsp', '1.4 Boosterjet (2018–2024)', [2018, 2024], '1.4 turbo gasolina', '129–140 CV', 135, 'Euro 6', [
     ['mec', 'Muy fiable: revisa embrague y neumáticos.'],
     ['ox', 'Óxido en bajos en unidades británicas.']]),
  ]),
 M('jimny', 'Suzuki', 'Jimny', '1998–hoy', 'JP', JPo, 2,
  'Todoterreno pequeño muy buscado; en UK también hay versión comercial.', [
   V('jimny4', 'Jimny 1.5 (2018–hoy)', [2018, 2026], '1.5 gasolina', '102 CV', 170, 'Euro 6', [
     ['ox', 'Óxido en el chasis en unidades que han pasado inviernos con sal.'],
     ['doc', 'Desde 2021 en UK se vende como comercial de 2 plazas (N1): comprueba la ficha.']]),
  ]),
 M('vitara', 'Suzuki', 'Vitara', '2015–hoy', 'EU', EUo('Hungría (Esztergom)'), 1,
  'SUV pequeño hecho en Hungría.', [
   V('vitara', '1.4 Boosterjet / Hybrid (2015–hoy)', [2015, 2026], '1.4 turbo gasolina', '129–140 CV', 128, 'Euro 6', [
     ['mec', 'Muy fiable: revisa mantenimiento.'],
     ['ele', 'Batería del sistema mild hybrid.']]),
  ]),

 /* ---------------- Ford ---------------- */
 M('mustang', 'Ford', 'Mustang (S550)', '2015–2023', 'US', USo, 1,
  'El V8 americano con volante a la derecha de fábrica en UK.', [
   V('gtv8', 'GT 5.0 V8 (2015–2023)', [2015, 2023], '5.0 V8 gasolina', '421–460 CV', 270, 'Euro 6', [
     ['mec', 'Consumo de aceite y ruidos de la caja manual MT82.'],
     ['doc', 'Arancel general desde UK por fabricarse en EE. UU.; desde Alemania, nada.']]),
   V('eco', '2.3 EcoBoost (2015–2023)', [2015, 2023], '2.3 turbo gasolina', '290–317 CV', 199, 'Euro 6', [
     ['mec', 'Junta de culata en unidades con reprogramación.'],
     ['mec', 'Embrague.']]),
  ]),
 M('focusrs', 'Ford', 'Focus RS (Mk3)', '2016–2018', 'EU', EUo('Alemania (Saarlouis)'), 1,
  'Compacto de tracción total con modo drift; muy cotizado.', [
   V('rs3', '2.3 EcoBoost (2016–2018)', [2016, 2018], '2.3 turbo gasolina', '350–375 CV', 175, 'Euro 6', [
     ['mec', 'Junta de culata: pide prueba de refrigerante o factura de la culata nueva.'],
     ['mec', 'Embrague y caja de transferencia.']]),
  ]),
 M('fiesta', 'Ford', 'Fiesta (Mk7 / Mk8)', '2008–2023', 'EU', EUo('Alemania (Colonia)'), 1,
  'El coche más vendido de UK durante años: muy barato y abundante.', [
   V('fiesta10', '1.0 EcoBoost (2012–2023)', [2012, 2023], '1.0 turbo gasolina', '100–140 CV', 105, 'Euro 6', [
     ['mec', 'Correa de distribución bañada en aceite: pide si se cambió.'],
     ['mec', 'Fugas de refrigerante y sobrecalentamiento.']]),
  ]),
 M('kuga', 'Ford', 'Kuga', '2012–hoy', 'EU', EUo('España (Almussafes)'), 1,
  'SUV fabricado en Valencia; el PHEV es muy eficiente.', [
   V('kugaphev', '2.5 PHEV / 1.5 EcoBlue (2019–hoy)', [2019, 2026], '2.5 gasolina híbrido enchufable', '120–225 CV', 32, 'Euro 6', [
     ['ele', 'Llamada a revisión de la batería del PHEV (2020): compruébala.'],
     ['mec', 'Caja automática y sensores.']]),
  ]),
 M('puma', 'Ford', 'Puma', '2019–hoy', 'EU', EUo('Rumanía (Craiova)'), 1,
  'SUV pequeño muy popular en UK.', [
   V('puma', '1.0 EcoBoost mHEV / ST (2019–hoy)', [2019, 2026], '1.0 turbo gasolina mild hybrid', '125–200 CV', 127, 'Euro 6', [
     ['mec', 'Correa bañada en aceite del 1.0 EcoBoost.'],
     ['ele', 'Batería de 48 V.']]),
  ]),
 M('ranger', 'Ford', 'Ranger', '2012–hoy', 'ZA', 'Se fabrica en Sudáfrica o Tailandia: no tiene origen UK/UE, se aplica el arancel general.', 2,
  'El pick-up más vendido de Europa; el Raptor es el más deseado.', [
   V('ranger', '2.0 / 3.2 TDCi (2012–hoy)', [2012, 2026], '2.0 diésel', '170–213 CV', 230, 'Euro 6', [
     ['ox', 'Óxido en el chasis y en la caja.'],
     ['doc', 'Si es N1 (comercial) cambian los impuestos.']], A),
  ]),
 M('transitc', 'Ford', 'Transit Custom', '2012–hoy', 'TR', TRo, 2,
  'Furgoneta mediana muy usada en UK; base habitual de camper.', [
   V('trc', '2.0 EcoBlue (2016–hoy)', [2016, 2026], '2.0 diésel', '105–185 CV', 175, 'Euro 6', [
     ['mec', 'Correa bañada en aceite y AdBlue.'],
     ['doc', 'Muchas son N1 con 3 plazas: ojo a los impuestos y a la homologación de reformas.']], A),
  ]),
 M('escort', 'Ford', 'Escort RS (Mk1 / Mk2)', '1968–1980', 'UK', UKo('Halewood / Saarlouis'), 3,
  'Clásico de rallies muy cotizado; hay muchas réplicas.', [
   V('mk2', 'RS2000 / Mexico (1970–1980)', [1970, 1980], '1.6–2.0 gasolina', '86–110 CV', 230, 'Anterior a Euro 1', [
     ['doc', 'Muchas réplicas: comprueba el número de chasis y la documentación original.'],
     ['ox', 'Óxido en torretas, estribos y suelo.'],
     ['doc', CLASSIC]], A),
  ]),

 /* ---------------- Volvo, Škoda, SEAT / CUPRA ---------------- */
 M('xc60', 'Volvo', 'XC60', '2008–hoy', 'EU', EUo('Suecia (Torslanda)'), 1,
  'SUV medio con fama de seguro.', [
   V('xc60d4', 'D4 / B4 / T6 Recharge (2017–hoy)', [2017, 2026], '2.0 diésel', '190–455 CV', 136, 'Euro 6', [
     ['mec', 'Filtro de partículas y AdBlue.'],
     ['ele', 'Pantalla Sensus y actualizaciones.']]),
  ]),
 M('v40', 'Volvo', 'V40', '2012–2019', 'EU', EUo('Bélgica (Gante)'), 1,
  'Compacto premium sueco, barato de segunda mano.', [
   V('v40d2', 'D2 / D3 / T3 (2012–2019)', [2012, 2019], '2.0 diésel', '120–150 CV', 99, 'Euro 6', [
     ['mec', 'Filtro de partículas.'],
     ['ele', 'Sensores del City Safety.']]),
  ]),
 M('volvo240', 'Volvo', '240', '1974–1993', 'EU', EUo('Suecia'), 2,
  'Clásico indestructible, con mucho encanto.', [
   V('240', '2.0 / 2.3 gasolina (1974–1993)', [1974, 1993], '2.3 gasolina', '100–131 CV', 240, 'Anterior a Euro 1', [
     ['ox', 'Óxido en pasos de rueda y bajos del portón (familiar).'],
     ['doc', CLASSIC]], A),
  ]),
 M('superb', 'Škoda', 'Superb (B8)', '2015–2024', 'EU', EUo('República Checa'), 1,
  'Berlina enorme por dentro, muy popular en flotas.', [
   V('superb', '2.0 TDI / iV (2015–2024)', [2015, 2024], '2.0 diésel', '150–200 CV', 115, 'Euro 6', [
     ['mec', 'DSG y filtro de partículas.'],
     ['ele', 'Híbrido iV: batería y cargador.']]),
  ]),
 M('kodiaq', 'Škoda', 'Kodiaq', '2016–hoy', 'EU', EUo('República Checa'), 1,
  'SUV de 7 plazas a buen precio.', [
   V('kodiaq', '2.0 TDI / RS (2016–hoy)', [2016, 2026], '2.0 diésel', '150–245 CV', 145, 'Euro 6', [
     ['mec', 'AdBlue y DSG.'],
     ['mec', 'Haldex en 4x4.']]),
  ]),
 M('enyaq', 'Škoda', 'Enyaq iV', '2020–hoy', 'EU', EUo('República Checa'), 1,
  'SUV eléctrico con mucho espacio y buena autonomía.', [
   V('enyaq80', '60 / 80 (2020–hoy)', [2020, 2026], 'Eléctrico, batería de 58–77 kWh', '180–265 CV', 0, 'Cero emisiones', [
     ['ele', 'Actualizaciones de software (versión 3.x).'],
     ['ele', 'Estado de la batería.']], EV(17, 77)),
  ]),
 M('fabia', 'Škoda', 'Fabia', '2007–hoy', 'EU', EUo('República Checa'), 1,
  'Utilitario práctico y fiable.', [
   V('fabia3', '1.0 TSI (2014–hoy)', [2014, 2026], '1.0 turbo gasolina', '95–110 CV', 110, 'Euro 6', [
     ['mec', 'Bomba de agua y termostato.'],
     ['mec', 'DSG de 7 en ciudad.']]),
  ]),
 M('formentor', 'CUPRA / SEAT', 'CUPRA Formentor', '2020–hoy', 'EU', EUo('España (Martorell)'), 1,
  'SUV deportivo hecho en Martorell.', [
   V('form', '1.5 TSI / 2.0 VZ / e-Hybrid (2020–hoy)', [2020, 2026], '2.0 turbo gasolina', '150–333 CV', 168, 'Euro 6', [
     ['ele', 'Software del infoentretenimiento.'],
     ['mec', 'DSG y Haldex en VZ.']]),
  ]),
 M('born', 'CUPRA / SEAT', 'CUPRA Born', '2021–hoy', 'EU', EUo('Alemania (Zwickau)'), 1,
  'Eléctrico deportivo, gemelo del ID.3.', [
   V('born58', '58 / 77 kWh (2021–hoy)', [2021, 2026], 'Eléctrico, batería de 58–77 kWh', '204–231 CV', 0, 'Cero emisiones', [
     ['ele', 'Actualizaciones de software.'],
     ['ele', 'Estado de la batería.']], EV(16, 58)),
  ]),
 M('ibiza', 'CUPRA / SEAT', 'SEAT Ibiza', '2008–hoy', 'EU', EUo('España (Martorell)'), 1,
  'El utilitario español; en UK está más barato.', [
   V('ibiza', '1.0 TSI / FR (2017–hoy)', [2017, 2026], '1.0 turbo gasolina', '95–150 CV', 112, 'Euro 6', [
     ['mec', 'Bomba de agua y DSG.'],
     ['mec', 'Pocos fallos graves.']]),
  ]),
 M('ateca', 'CUPRA / SEAT', 'SEAT Ateca', '2016–hoy', 'EU', EUo('República Checa'), 1,
  'SUV compacto muy equilibrado.', [
   V('ateca', '1.5 TSI / 2.0 TDI (2016–hoy)', [2016, 2026], '2.0 diésel', '115–190 CV', 130, 'Euro 6', [
     ['mec', 'DSG y AdBlue.'],
     ['mec', 'Desactivación de cilindros del 1.5 TSI: tirones.']]),
  ]),

 /* ---------------- Hyundai, Kia ---------------- */
 M('tucson', 'Hyundai', 'Tucson', '2015–hoy', 'EU', EUo('República Checa'), 1,
  'SUV muy vendido con garantía larga.', [
   V('tucson', '1.6 T-GDi / híbrido (2015–hoy)', [2015, 2026], '1.6 turbo gasolina', '150–265 CV', 147, 'Euro 6', [
     ['mec', 'Caja DCT: tirones.'],
     ['doc', 'Garantía de 5 años: comprueba si sigue vigente al matricular en España.']]),
  ]),
 M('kona', 'Hyundai', 'Kona Electric', '2018–hoy', 'KR', KRo, 1,
  'SUV pequeño eléctrico con mucha autonomía.', [
   V('kona64', '39 / 64 kWh (2018–2023)', [2018, 2023], 'Eléctrico, batería de 39–64 kWh', '136–204 CV', 0, 'Cero emisiones', [
     ['ele', 'Llamada a revisión de la batería (2018–2020): comprueba que se hizo.'],
     ['ele', 'Estado de salud de la batería.']], EV(15, 60)),
  ]),
 M('ioniq5', 'Hyundai', 'IONIQ 5', '2021–hoy', 'KR', KRo, 1,
  'Eléctrico de 800 V con carga ultrarrápida: perfecto para el viaje.', [
   V('ioniq5', '58 / 77 kWh (2021–hoy)', [2021, 2026], 'Eléctrico, batería de 58–84 kWh', '170–325 CV', 0, 'Cero emisiones', [
     ['ele', 'Fallo de la unidad de carga (ICCU) en algunos: comprueba la revisión.'],
     ['ele', 'Estado de la batería.']], EV(18, 74)),
  ]),
 M('sportage', 'Kia', 'Sportage', '2016–hoy', 'EU', EUo('Eslovaquia (Žilina)'), 1,
  'SUV con 7 años de garantía, hecho en Eslovaquia.', [
   V('sportage', '1.6 T-GDi / HEV / PHEV (2016–hoy)', [2016, 2026], '1.6 turbo gasolina', '150–265 CV', 150, 'Euro 6', [
     ['mec', 'Caja DCT y turbo.'],
     ['doc', 'Garantía de 7 años: comprueba si se transfiere a España.']]),
  ]),
 M('niro', 'Kia', 'Niro / e-Niro', '2016–hoy', 'KR', KRo, 1,
  'Híbrido, enchufable o eléctrico; el e-Niro es muy buen viajero.', [
   V('eniro', 'e-Niro 64 kWh (2019–hoy)', [2019, 2026], 'Eléctrico, batería de 64 kWh', '204 CV', 0, 'Cero emisiones', [
     ['ele', 'Estado de la batería.'],
     ['ele', 'Carga rápida limitada a unos 77 kW.']], EV(17, 64)),
   V('nirohev', 'Hybrid 1.6 (2016–hoy)', [2016, 2026], '1.6 gasolina híbrido', '141 CV', 88, 'Euro 6', [
     ['mec', 'Caja DCT de 6.'],
     ['mec', 'Muy fiable.']]),
  ]),
 M('ev6', 'Kia', 'EV6', '2021–hoy', 'KR', KRo, 1,
  'Eléctrico de 800 V; el GT tiene 585 CV.', [
   V('ev6', '58 / 77 kWh (2021–hoy)', [2021, 2026], 'Eléctrico, batería de 58–84 kWh', '170–585 CV', 0, 'Cero emisiones', [
     ['ele', 'Unidad de carga ICCU: comprueba la revisión.'],
     ['ele', 'Estado de la batería.']], EV(18, 74)),
  ]),
 M('ceed', 'Kia', 'Ceed / ProCeed GT', '2018–hoy', 'EU', EUo('Eslovaquia'), 1,
  'Compacto europeo de Kia; el ProCeed GT es un shooting brake deportivo.', [
   V('ceed', '1.0 / 1.4 / 1.6 T-GDi (2018–hoy)', [2018, 2026], '1.6 turbo gasolina', '120–204 CV', 130, 'Euro 6', [
     ['mec', 'Caja DCT.'],
     ['mec', 'Pocos problemas.']]),
  ]),
 M('picanto', 'Kia', 'Picanto', '2017–hoy', 'KR', KRo, 1,
  'Urbano barato y fiable.', [
   V('picanto', '1.0 / 1.2 (2017–hoy)', [2017, 2026], '1.0 gasolina', '67–100 CV', 101, 'Euro 6', [
     ['mec', 'Pequeño para viajes largos.'],
     ['mec', 'Muy fiable.']]),
  ]),

 /* ---------------- Tesla, Polestar ---------------- */
 M('modely', 'Tesla', 'Model Y', '2021–hoy', 'EU', 'Los Model Y europeos se fabrican en Alemania (Berlín) desde 2022; antes venían de China.', 1,
  'El eléctrico más vendido del mundo; los de Berlín tienen origen UE.', [
   V('mylr', 'RWD / Long Range (2021–hoy)', [2021, 2026], 'Eléctrico, batería de 60–79 kWh', '299–514 CV', 0, 'Cero emisiones', [
     ['mec', 'Ajustes de carrocería y ruidos.'],
     ['ele', 'Estado de la batería (autonomía al 100 %).'],
     ['doc', 'Mira en el COC dónde se fabricó: decide el arancel desde UK.']], EV(16, 72)),
  ]),
 M('models', 'Tesla', 'Model S', '2013–hoy', 'US', USo, 1,
  'Berlina eléctrica grande; los antiguos son muy baratos.', [
   V('ms', '75D / 100D / Long Range (2016–hoy)', [2016, 2026], 'Eléctrico, batería de 75–100 kWh', '333–1020 CV', 0, 'Cero emisiones', [
     ['ele', 'Pantalla MCU1 (hasta 2018): fallo de memoria eMMC.'],
     ['mec', 'Brazos de suspensión y suspensión neumática.'],
     ['doc', 'Supercarga gratuita: no se transfiere en todos los casos.']], EV(19, 85)),
  ]),
 M('polestar2', 'Polestar', '2', '2020–hoy', 'CN', CNo, 1,
  'Berlina eléctrica sueca hecha en China.', [
   V('ps2', 'Long Range (2020–hoy)', [2020, 2026], 'Eléctrico, batería de 69–82 kWh', '231–476 CV', 0, 'Cero emisiones', [
     ['ele', 'Software (Android Automotive): actualizaciones.'],
     ['ele', 'Estado de la batería.']], EV(18, 75)),
  ]),

 /* ---------------- Renault, Peugeot, Citroën, Opel / Vauxhall, Dacia, Alpine ---------------- */
 M('clio', 'Renault', 'Clio (IV / V)', '2012–hoy', 'TR', 'Se fabrica en Turquía (Bursa) o Eslovenia según la versión: pide el COC.', 1,
  'El utilitario más vendido de Europa.', [
   V('clio', '0.9 / 1.0 TCe / E-Tech (2012–hoy)', [2012, 2026], '1.0 turbo gasolina', '90–145 CV', 118, 'Euro 6', [
     ['mec', 'Bobinas y turbo del 0.9 TCe.'],
     ['ele', 'Pantalla R-Link lenta.']]),
  ]),
 M('zoe', 'Renault', 'Zoe', '2013–2024', 'EU', EUo('Francia (Flins)'), 1,
  'Eléctrico urbano; ojo, los primeros llevan la batería en alquiler.', [
   V('zoe52', 'ZE 50 (2019–2024)', [2019, 2024], 'Eléctrico, batería de 52 kWh', '108–135 CV', 0, 'Cero emisiones', [
     ['doc', 'Comprueba si la batería es en propiedad o de alquiler (muy habitual en UK).'],
     ['ele', 'Carga rápida CCS solo en algunas versiones.']], EV(17, 52)),
  ]),
 M('meganers', 'Renault', 'Mégane R.S.', '2010–2023', 'EU', EUo('España (Palencia)'), 1,
  'Compacto deportivo de referencia hecho en Palencia.', [
   V('mrs', 'R.S. 265 / 280 / 300 Trophy (2010–2023)', [2010, 2023], '1.8–2.0 turbo gasolina', '265–300 CV', 183, 'Euro 5–6', [
     ['mec', 'Uso en circuito: frenos, diferencial y embrague.'],
     ['mec', 'Caja EDC del R.S. 280: tirones.']]),
  ]),
 M('captur', 'Renault', 'Captur', '2013–hoy', 'EU', EUo('España (Valladolid)'), 1,
  'SUV pequeño hecho en Valladolid.', [
   V('captur', '1.0 / 1.3 TCe / E-Tech (2019–hoy)', [2019, 2026], '1.3 turbo gasolina', '90–160 CV', 130, 'Euro 6', [
     ['mec', 'Caja EDC.'],
     ['ele', 'Pantalla y sensores.']]),
  ]),
 M('alpinea110', 'Alpine', 'A110', '2017–hoy', 'EU', EUo('Francia (Dieppe)'), 1,
  'Deportivo francés ligero que ha ganado valor.', [
   V('a110', '1.8 turbo (2017–hoy)', [2017, 2026], '1.8 turbo gasolina', '252–300 CV', 152, 'Euro 6', [
     ['mec', 'Caja de doble embrague: servicio.'],
     ['ele', 'Infoentretenimiento lento.']]),
  ]),
 M('p208', 'Peugeot', '208 / e-208', '2012–hoy', 'EU', EUo('Eslovaquia / España (Zaragoza)'), 1,
  'Utilitario muy vendido; el e-208 se hace en Zaragoza.', [
   V('208pt', '1.2 PureTech (2012–hoy)', [2012, 2026], '1.2 turbo gasolina', '75–130 CV', 110, 'Euro 6', [
     ['mec', 'Correa de distribución bañada en aceite del PureTech: se degrada. Pide si se cambió.'],
     ['mec', 'Consumo de aceite.']]),
   V('e208', 'e-208 50 kWh (2019–hoy)', [2019, 2026], 'Eléctrico, batería de 50 kWh', '136–156 CV', 0, 'Cero emisiones', [
     ['ele', 'Autonomía corta en autopista: planifica cargas.'],
     ['ele', 'Estado de la batería.']], EV(17, 46)),
  ]),
 M('p308', 'Peugeot', '308', '2013–hoy', 'EU', EUo('Francia (Mulhouse)'), 1,
  'Compacto con buen acabado.', [
   V('308', '1.2 PureTech / 1.5 BlueHDi (2013–hoy)', [2013, 2026], '1.5 diésel', '110–225 CV', 102, 'Euro 6', [
     ['mec', 'Correa del PureTech y AdBlue del diésel.'],
     ['ele', 'Pantalla táctil.']]),
  ]),
 M('p3008', 'Peugeot', '3008', '2016–hoy', 'EU', EUo('Francia (Sochaux)'), 1,
  'SUV con interior muy cuidado.', [
   V('3008', '1.2 PureTech / 1.5 BlueHDi / Hybrid (2016–hoy)', [2016, 2026], '1.5 diésel', '130–300 CV', 118, 'Euro 6', [
     ['mec', 'Depósito de AdBlue (fallo conocido).'],
     ['mec', 'Correa del PureTech.']]),
  ]),
 M('berlingo', 'Citroën', 'Berlingo', '2008–hoy', 'EU', EUo('España (Vigo)'), 1,
  'Furgoneta-turismo práctica, hecha en Vigo.', [
   V('berl', '1.5 BlueHDi (2018–hoy)', [2018, 2026], '1.5 diésel', '100–130 CV', 125, 'Euro 6', [
     ['mec', 'AdBlue y filtro de partículas.'],
     ['doc', 'Comprueba si es versión comercial (N1).']]),
  ]),
 M('c3', 'Citroën', 'C3', '2016–hoy', 'EU', EUo('Eslovaquia'), 1,
  'Utilitario cómodo.', [
   V('c3', '1.2 PureTech (2016–hoy)', [2016, 2026], '1.2 gasolina', '83–110 CV', 115, 'Euro 6', [
     ['mec', 'Correa bañada en aceite del PureTech.'],
     ['ele', 'Pantalla.']]),
  ]),
 M('corsa', 'Opel / Vauxhall', 'Corsa', '2014–hoy', 'EU', EUo('España (Zaragoza)'), 1,
  'En UK es Vauxhall; el Corsa F se hace en Zaragoza.', [
   V('corsaf', 'Corsa F 1.2 / Corsa-e (2019–hoy)', [2019, 2026], '1.2 turbo gasolina', '75–136 CV', 118, 'Euro 6', [
     ['mec', 'Correa bañada en aceite del 1.2 turbo.'],
     ['doc', 'En UK aparece como Vauxhall: la ficha española es de Opel (mismo coche).']]),
  ]),
 M('astra', 'Opel / Vauxhall', 'Astra', '2015–hoy', 'UK', UKo('Ellesmere Port (hasta 2022)'), 1,
  'El Astra K británico se fabricaba en Ellesmere Port.', [
   V('astrak', 'Astra K 1.0 / 1.4 / 1.6 CDTi (2015–2021)', [2015, 2021], '1.6 diésel', '105–200 CV', 105, 'Euro 6', [
     ['mec', 'Embrague y caja M32 (ruidos de rodamientos).'],
     ['mec', 'Filtro de partículas.']]),
  ]),
 M('mokka', 'Opel / Vauxhall', 'Mokka', '2020–hoy', 'EU', EUo('Francia (Poissy)'), 1,
  'SUV pequeño con versión eléctrica.', [
   V('mokka', '1.2 / Mokka-e (2020–hoy)', [2020, 2026], '1.2 turbo gasolina', '100–156 CV', 125, 'Euro 6', [
     ['mec', 'Correa bañada en aceite.'],
     ['ele', 'Software.']]),
  ]),
 M('duster', 'Dacia', 'Duster', '2010–hoy', 'MA', MAo, 2,
  'SUV barato y sencillo; en UK muy económico.', [
   V('duster', '1.0 / 1.3 TCe / 1.5 dCi (2018–hoy)', [2018, 2026], '1.5 diésel', '90–150 CV', 120, 'Euro 6', [
     ['ox', 'Protección de bajos escasa: óxido en unidades británicas.'],
     ['mec', 'Pocos fallos graves.']]),
  ]),
 M('sandero', 'Dacia', 'Sandero', '2012–hoy', 'MA', MAo, 1,
  'El coche nuevo más barato de Europa.', [
   V('sandero', '1.0 TCe / ECO-G (2020–hoy)', [2020, 2026], '1.0 turbo gasolina', '65–110 CV', 118, 'Euro 6', [
     ['mec', 'Muy sencillo; revisa mantenimiento.'],
     ['doc', 'Origen Marruecos o Rumanía: arancel según el COC.']]),
  ]),

 /* ---------------- Fiat, Abarth, Alfa Romeo ---------------- */
 M('f500', 'Fiat', '500 / 500e', '2007–hoy', 'EU', EUo('Polonia / Italia (500e)'), 1,
  'Urbano con estilo; el 500e eléctrico se hace en Turín.', [
   V('500', '0.9 TwinAir / 1.2 / 1.0 Hybrid (2007–2024)', [2007, 2024], '1.2 gasolina', '69–105 CV', 115, 'Euro 5–6', [
     ['mec', 'Embrague y caja Dualogic automatizada.'],
     ['ele', 'Dirección asistida eléctrica.']]),
   V('500e', '500e 42 kWh (2020–hoy)', [2020, 2026], 'Eléctrico, batería de 42 kWh', '118 CV', 0, 'Cero emisiones', [
     ['ele', 'Autonomía corta para el viaje: transportista recomendable.'],
     ['ele', 'Estado de la batería.']], EV(16, 37)),
  ]),
 M('abarth595', 'Abarth', '595 / 695', '2008–2024', 'EU', EUo('Polonia (Tychy)'), 2,
  'Pequeño rabioso basado en el 500.', [
   V('595', '1.4 T-Jet (2008–2024)', [2008, 2024], '1.4 turbo gasolina', '145–180 CV', 155, 'Euro 5–6', [
     ['mec', 'Turbo, embrague y amortiguadores.'],
     ['ox', 'Óxido en bajos y portón.']]),
  ]),
 M('panda', 'Fiat', 'Panda', '2012–hoy', 'EU', EUo('Italia (Pomigliano)'), 1,
  'Utilitario práctico; el 4x4 es muy apreciado.', [
   V('panda', '0.9 TwinAir / 1.2 / 1.0 Hybrid (2012–hoy)', [2012, 2026], '1.0 gasolina mild hybrid', '69–90 CV', 114, 'Euro 6', [
     ['mec', 'Embrague y bomba de agua.'],
     ['mec', 'Sencillo y barato de mantener.']]),
  ]),
 M('giulia', 'Alfa Romeo', 'Giulia', '2016–hoy', 'EU', EUo('Italia (Cassino)'), 1,
  'Berlina de propulsión trasera con gran chasis; el Quadrifoglio es una joya.', [
   V('giulia', '2.0 / 2.2 diésel (2016–hoy)', [2016, 2026], '2.2 diésel', '150–280 CV', 115, 'Euro 6', [
     ['ele', 'Fallos eléctricos menores y de sensores.'],
     ['mec', 'Cadena del 2.2 diésel.']]),
   V('qv', 'Quadrifoglio 2.9 V6 (2016–hoy)', [2016, 2026], '2.9 V6 turbo gasolina', '510–520 CV', 198, 'Euro 6', [
     ['mec', 'Mantenimiento caro; historial oficial imprescindible.'],
     ['mec', 'Frenos carbocerámicos si los lleva.']]),
  ]),
 M('stelvio', 'Alfa Romeo', 'Stelvio', '2017–hoy', 'EU', EUo('Italia (Cassino)'), 1,
  'SUV con dinámica de deportivo.', [
   V('stelvio', '2.0 / 2.2 Q4 (2017–hoy)', [2017, 2026], '2.2 diésel', '160–280 CV', 138, 'Euro 6', [
     ['ele', 'Electrónica y sensores.'],
     ['mec', 'Caja de transferencia Q4.']]),
  ]),
 M('alfa4c', 'Alfa Romeo', '4C', '2013–2020', 'EU', EUo('Italia (Módena)'), 1,
  'Deportivo de fibra de carbono, ya cotizado.', [
   V('4c', '1.75 TBi (2013–2020)', [2013, 2020], '1.75 turbo gasolina', '240 CV', 157, 'Euro 6', [
     ['mec', 'Caja TCT y embragues.'],
     ['mec', 'Chasis de carbono: daños muy caros.']]),
  ]),
 M('alfaspider', 'Alfa Romeo', 'Spider (105 / 115)', '1966–1993', 'EU', EUo('Italia'), 3,
  'El "Duetto": clásico italiano muy bonito.', [
   V('spider', '1.6 / 2.0 (1966–1993)', [1966, 1993], '2.0 gasolina', '109–128 CV', 230, 'Anterior a Euro 1', [
     ['ox', 'Óxido en estribos, suelo y pasos de rueda: el gran enemigo.'],
     ['doc', CLASSIC]], A),
  ]),

 /* ---------------- Jeep, Smart, MINI, otros ---------------- */
 M('wrangler', 'Jeep', 'Wrangler (JK / JL)', '2007–hoy', 'US', USo, 2,
  'Todoterreno puro; desde UK paga arancel general.', [
   V('wrangler', '2.8 CRD / 2.2 / 2.0 (2007–hoy)', [2007, 2026], '2.2 diésel', '200–380 CV', 230, 'Euro 5–6', [
     ['ox', 'Chasis y bajos si ha hecho mucho campo.'],
     ['mec', 'Dirección (death wobble) y ejes rígidos.']], A),
  ]),
 M('renegade', 'Jeep', 'Renegade', '2014–hoy', 'EU', EUo('Italia (Melfi)'), 1,
  'SUV pequeño hecho en Italia.', [
   V('renegade', '1.0 / 1.3 / 4xe (2014–hoy)', [2014, 2026], '1.3 turbo gasolina', '120–240 CV', 140, 'Euro 6', [
     ['mec', 'Caja DDCT y 9 velocidades.'],
     ['ele', 'Fallos eléctricos menores.']]),
  ]),
 M('smart', 'Smart', 'fortwo', '2007–2024', 'EU', EUo('Francia (Hambach)'), 1,
  'El más pequeño para ciudad; el EQ es eléctrico.', [
   V('fortwo', '0.9 / 1.0 / EQ (2014–2024)', [2014, 2024], '1.0 gasolina', '71–90 CV', 98, 'Euro 6', [
     ['mec', 'Embrague y caja twinamic.'],
     ['ele', 'EQ: autonomía muy corta, solo con transportista.']]),
  ]),
 M('countryman', 'MINI', 'Countryman', '2010–hoy', 'EU', EUo('Países Bajos (Born)'), 1,
  'El MINI familiar, con versión híbrida enchufable.', [
   V('cntry', 'Cooper S / SE ALL4 (2017–2023)', [2017, 2023], '1.5 turbo gasolina híbrido enchufable', '136–306 CV', 43, 'Euro 6', [
     ['ele', 'Híbrido enchufable: batería y cargador.'],
     ['mec', 'Caja automática y cadena del 2.0.']], A),
  ]),
 M('minise', 'MINI', 'Cooper SE (eléctrico)', '2020–2024', 'UK', UKo('Oxford'), 1,
  'MINI eléctrico hecho en Oxford.', [
   V('se', '32,6 kWh (2020–2024)', [2020, 2024], 'Eléctrico, batería de 32,6 kWh', '184 CV', 0, 'Cero emisiones', [
     ['ele', 'Autonomía corta (unos 200 km): mejor transportista.'],
     ['ele', 'Estado de la batería.']], EV(16, 28)),
  ]),
 M('ghibli', 'Maserati', 'Ghibli', '2013–2024', 'EU', EUo('Italia (Turín)'), 1,
  'Berlina italiana con fuerte depreciación.', [
   V('ghibli', '3.0 V6 diésel / gasolina (2013–2024)', [2013, 2024], '3.0 V6 diésel', '275–430 CV', 158, 'Euro 6', [
     ['mec', 'Mantenimiento caro y cadena del V6 gasolina.'],
     ['ele', 'Fallos eléctricos.']]),
  ]),
 M('f430', 'Ferrari', 'F430 / 458', '2004–2015', 'EU', EUo('Italia (Maranello)'), 1,
  'Ferrari de motor central; en UK hay muchos con historial completo.', [
   V('458', '458 Italia / Spider (2010–2015)', [2010, 2015], '4.5 V8 gasolina', '570 CV', 307, 'Euro 5', [
     ['mec', 'Historial oficial Ferrari y Classiche: imprescindible.'],
     ['mec', 'Embragues y caja de doble embrague.'],
     ['doc', 'Inspección en un concesionario Ferrari antes de pagar.']]),
  ]),
];

/** Orígenes que añaden estos modelos. */
export const MORE_ORIGINS = { KR: 'Corea del Sur', TR: 'Turquía', IN: 'India', MA: 'Marruecos / Rumanía', MX: 'México', ES: 'España' };

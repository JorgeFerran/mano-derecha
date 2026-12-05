/**
 * Fichas de modelos. Cada versión lleva motor, CO₂ (WLTP/NEDC homologado aproximado),
 * norma de emisiones y puntos a revisar.
 *  - fuel: 'ev' para eléctricos (kwh = consumo en kWh/100 km, battery = kWh útiles).
 *    Si falta, se deduce gasolina o diésel del texto del motor.
 *  - co2approx: el CO₂ es orientativo; usa el del V5C o el COC.
 *  - origin: UK, EU, JP, US, CN, ZA, KR, TR, MX… (país de fabricación, decide el arancel).
 */
import { MORE_MODELS, MORE_ORIGINS } from './models-more.js';

export const CATS = { ox: 'Óxido', mec: 'Mecánica', ele: 'Electrónica', doc: 'Papeles' };
export const ORIGIN_NAME = { UK: 'Reino Unido', EU: 'Unión Europea', JP: 'Japón', US: 'Estados Unidos', CN: 'China', ZA: 'Sudáfrica / Tailandia', ...MORE_ORIGINS };

const UKo = (where) => `Se fabrica en Reino Unido${where ? ' (' + where + ')' : ''}. Podría optar a preferencia arancelaria si cumple las reglas de origen.`;
const EUo = (where) => `Se fabrica en ${where} (UE). Podría optar a preferencia arancelaria si cumple las reglas de origen.`;
const JPo = 'Se fabrica en Japón: no tiene origen UK/UE, se aplica el arancel general.';

export const MODELS = [
 {id:'mx5', make:'Mazda', name:'MX-5', span:'1989–hoy', origin:'JP', originText:JPo, rust:3,
  blurb:'El gran clásico de la importación: mucho más barato en UK, pero el óxido en bajos y el volante a la derecha mandan.',
  variants:[
   {id:'na', label:'NA (1989–1997)', y:[1989,1997], engine:'1.6 / 1.8 gasolina', hp:'115–133 CV', co2:190, co2approx:true, euro:'Anterior a Euro 3', issues:[
     ['ox','Óxido en bajos, estribos (umbrales), pasos de rueda traseros y largueros delanteros. Mírala elevada, no solo por fuera.'],
     ['ox','Suelo y zona del depósito: golpea y comprueba con un imán.'],
     ['mec','Capota de lona y luneta de plástico desgastadas o rotas.'],
     ['mec','Diferencial y caja con ruidos al acelerar o soltar.'],
     ['doc','Muchos NA en UK vienen de Japón (“grey imports”): pide su historial.']]},
   {id:'nb', label:'NB (1998–2005)', y:[1998,2005], engine:'1.6 / 1.8 gasolina', hp:'110–146 CV', co2:185, co2approx:true, euro:'Euro 3–4', issues:[
     ['ox','Óxido en pasos de rueda, estribos y bajos, parecido al NA.'],
     ['mec','Manguitos y radiador de refrigeración; capota y luneta.'],
     ['doc','Con más de 20 años y sin Euro 6, la homologación es el punto crítico.']]},
   {id:'nc', label:'NC (2005–2015)', y:[2005,2015], engine:'1.8 / 2.0 gasolina', hp:'126–170 CV', co2:187, euro:'Euro 4–5', issues:[
     ['ox','Óxido en pasos de rueda traseros, estribos y bajos (menos que NA/NB, pero aparece).'],
     ['ele','En el Roadster Coupé (techo rígido retráctil), comprueba que el mecanismo funcione sin fallos.'],
     ['mec','Embrague y silentblocks de la suspensión.']]},
   {id:'nd', label:'ND (2015–hoy)', y:[2015,2026], engine:'1.5 gasolina', hp:'131 CV', co2:135, euro:'Euro 6', issues:[
     ['mec','Generación reciente y poco problemática; revisa el historial de servicio, frenos y neumáticos.'],
     ['ox','Óxido poco habitual; mira los bajos si ha vivido junto al mar.']]}
  ]},
 {id:'golf', make:'Volkswagen', name:'Golf R32 / GTI', span:'2005–2020', origin:'EU', originText:EUo('Alemania'), rust:1,
  blurb:'Los Golf deportivos cuestan mucho menos en UK que en España, sobre todo el R32.',
  variants:[
   {id:'r32', label:'Golf R32 Mk5 (2005–2008)', y:[2005,2008], engine:'3.2 VR6 gasolina', hp:'250 CV', co2:242, euro:'Euro 4', issues:[
     ['mec','Cambio DSG: aceite y filtros cada unos 60.000 km. Sin historial, riesgo de mecatrónica (reparación cara).'],
     ['mec','Tracción Haldex: aceite, filtro y bomba; pide la factura del servicio.'],
     ['mec','Motor VR6: bobinas de encendido y fugas de refrigerante.'],
     ['ele','Fallos pequeños en elevalunas y cierres.'],
     ['ox','Óxido poco habitual; revisa golpes y reparaciones.']]},
   {id:'gti7', label:'Golf GTI Mk7 (2013–2020)', y:[2013,2020], engine:'2.0 TSI gasolina', hp:'220–230 CV', co2:145, euro:'Euro 6', issues:[
     ['mec','Bomba de agua y carcasa del termostato de plástico: fugas de refrigerante.'],
     ['mec','Cambio DSG: servicio cada unos 60.000 km.'],
     ['mec','Inyección directa: carbonilla en las válvulas con uso urbano.'],
     ['ele','Si lleva suspensión adaptativa (DCC), comprueba que responda en todos los modos.']]}
  ]},
 {id:'ftype', make:'Jaguar', name:'F-Type S', span:'2013–2020', origin:'UK', originText:UKo(), rust:1,
  blurb:'Un deportivo de 340–380 CV que en UK se encuentra por mucho menos que en España.',
  variants:[
   {id:'v6s', label:'3.0 V6 compresor (2013–2020)', y:[2013,2020], engine:'3.0 V6 sobrealimentado gasolina', hp:'340–380 CV', co2:209, euro:'Euro 5–6', issues:[
     ['mec','Mantenimiento caro: frenos, neumáticos traseros y servicios.'],
     ['mec','Revisa fugas de refrigerante y estado de las correas del compresor.'],
     ['ele','Pantalla de infoentretenimiento y válvulas del escape activo.'],
     ['ox','Carrocería de aluminio: no se oxida como el acero, pero revisa corrosión en uniones y reparaciones tras golpes.'],
     ['doc','Supera los 200 g/km: cae en el tramo más alto del impuesto de matriculación.']]}
  ]},
 {id:'bmw3', make:'BMW', name:'Serie 3 320d', span:'2012–2019', origin:'EU', originText:EUo('Alemania'), rust:1,
  blurb:'Diésel muy popular en UK; la diferencia entre motor N47 y B47 es clave.',
  variants:[
   {id:'n47', label:'F30 320d N47 (2012–2014)', y:[2012,2014], engine:'2.0 diésel N47', hp:'163–184 CV', co2:125, euro:'Euro 5', issues:[
     ['mec','Cadena de distribución en la parte trasera del motor: fallo conocido y reparación muy cara. Pide la factura de revisión.'],
     ['mec','EGR y colectores de admisión con residuos.'],
     ['mec','Filtro de partículas si hace solo trayectos cortos.'],
     ['doc','Euro 5: antes de 2015 puede necesitar adaptación para matricularse en España.']]},
   {id:'b47', label:'F30 320d B47 (2014–2019)', y:[2014,2019], engine:'2.0 diésel B47', hp:'190 CV', co2:125, euro:'Euro 6', issues:[
     ['mec','Motor más moderno y con menos problemas de cadena; revisa EGR y filtro de partículas en uso urbano.'],
     ['ox','Óxido poco habitual; revisa bajos y repintados.']]}
  ]},
 {id:'mini', make:'MINI', name:'Cooper S', span:'2007–hoy', origin:'UK', originText:UKo('Oxford'), rust:2,
  blurb:'Pequeño, divertido y barato en UK. Elige bien el motor de la generación R56.',
  variants:[
   {id:'r56', label:'R56 Cooper S (2007–2013)', y:[2007,2013], engine:'1.6 turbo gasolina', hp:'175–184 CV', co2:160, euro:'Euro 4–5', issues:[
     ['mec','Motor N14 (hasta unos 2010): cadena de distribución y bomba de alta presión, fallos conocidos.'],
     ['mec','Consumo de aceite y fugas en tapa de balancines.'],
     ['mec','Bomba de agua y termostato.'],
     ['ox','Revisa bajos y pasos de rueda, según dónde haya vivido.']]},
   {id:'f56', label:'F56 Cooper S (2014–hoy)', y:[2014,2026], engine:'2.0 turbo gasolina', hp:'192 CV', co2:136, euro:'Euro 6', issues:[
     ['mec','Motor más fiable que el N14; revisa servicio y fugas de refrigerante.'],
     ['ele','Comprueba pantalla, cámaras y sensores.']]}
  ]},
 {id:'defender', make:'Land Rover', name:'Defender 2.2', span:'2007–2016', origin:'UK', originText:UKo(), rust:3,
  blurb:'El todoterreno que todo el mundo quiere; el bastidor decide si compensa.',
  variants:[
   {id:'d22', label:'Defender 2.2 TDCi (2012–2016)', y:[2012,2016], engine:'2.2 diésel', hp:'122 CV', co2:266, co2approx:true, euro:'Euro 5', issues:[
     ['ox','Corrosión en bastidor, largueros, travesaño trasero, mamparo (bulkhead) y bajos de puerta: es el punto crítico.'],
     ['mec','Fugas de aceite y de refrigerante frecuentes.'],
     ['mec','Embrague y volante bimasa con uso duro.'],
     ['doc','Muchos están matriculados como comerciales (N1) en UK: la clasificación cambia impuestos y homologación en España.'],
     ['doc','Euro 5: antes de 2015 puede necesitar adaptación para matricularse en España.']]}
  ]},
 {id:'qashqai', make:'Nissan', name:'Qashqai J11', span:'2014–2021', origin:'UK', originText:UKo('Sunderland'), rust:1,
  blurb:'Uno de los más vendidos en UK: buena oferta de segunda mano y poco óxido.',
  variants:[
   {id:'dci', label:'1.5 dCi (2014–2021)', y:[2014,2021], engine:'1.5 diésel', hp:'110 CV', co2:105, euro:'Euro 6', issues:[
     ['mec','Filtro de partículas: se obstruye con trayectos cortos.'],
     ['mec','Batería y sistema Start/Stop.'],
     ['ele','Sensores de aparcamiento y cámaras: revisa avisos en el cuadro.'],
     ['ox','Óxido poco habitual.']]},
   {id:'dig', label:'1.2 DIG-T (2014–2021)', y:[2014,2021], engine:'1.2 turbo gasolina', hp:'115 CV', co2:130, euro:'Euro 6', issues:[
     ['mec','Motor pequeño turbo: revisa consumo de aceite y ruidos de cadena.'],
     ['mec','Embrague.']]}
  ]},
 {id:'focus', make:'Ford', name:'Focus ST Mk3', span:'2012–2018', origin:'EU', originText:EUo('Alemania'), rust:1,
  blurb:'Compacto de 250 CV con muchísima oferta en UK.',
  variants:[
   {id:'st250', label:'ST 2.0 EcoBoost (2012–2018)', y:[2012,2018], engine:'2.0 turbo gasolina', hp:'250 CV', co2:169, euro:'Euro 5–6', issues:[
     ['mec','Muchos están remapeados: pregunta y exige pruebas; afecta a turbo, embrague y garantías.'],
     ['mec','Refrigeración (termostato, manguitos) y turbo.'],
     ['mec','Embrague y volante con uso deportivo.'],
     ['ox','Óxido poco habitual; revisa bajos y golpes.'],
     ['doc','Antes de 2015 puede necesitar adaptación para matricularse en España (Euro 5).']]}
  ]},
 {id:'p911', make:'Porsche', name:'911 (997)', span:'2005–2012', origin:'EU', originText:EUo('Alemania'), rust:1,
  blurb:'Un 911 en UK puede costar bastante menos; lo que importa es qué motor lleva.',
  variants:[
   {id:'p9971', label:'997.1 Carrera (2005–2008)', y:[2005,2008], engine:'3.6 bóxer gasolina', hp:'325 CV', co2:260, euro:'Euro 4', issues:[
     ['mec','Rodamiento IMS (eje intermedio): fallo conocido que puede destruir el motor. Pregunta si se ha cambiado.'],
     ['mec','Fugas del retén trasero del cigüeñal y separador aceite-aire.'],
     ['mec','Tuberías y depósito de refrigerante de plástico.'],
     ['ox','Carrocería galvanizada: óxido poco habitual.'],
     ['doc','Euro 4: la homologación en España es el punto crítico.']]},
   {id:'p9972', label:'997.2 Carrera (2009–2012)', y:[2009,2012], engine:'3.6 bóxer gasolina (inyección directa)', hp:'345 CV', co2:235, euro:'Euro 5', issues:[
     ['mec','Motor sin el problema IMS; revisa servicio y aceite de la caja PDK.'],
     ['ox','Óxido poco habitual.'],
     ['doc','Euro 5: antes de 2015 puede necesitar adaptación para matricularse en España.']]}
  ]},
 {id:'civic', make:'Honda', name:'Civic Type R FN2', span:'2007–2011', origin:'UK', originText:'Se fabricó en Reino Unido (Swindon). Podría optar a preferencia arancelaria si cumple las reglas de origen.', rust:2,
  blurb:'Deportivo atmosférico muy buscado, hecho en Inglaterra.',
  variants:[
   {id:'fn2', label:'Type R FN2 (2007–2011)', y:[2007,2011], engine:'2.0 i-VTEC gasolina', hp:'201 CV', co2:195, euro:'Euro 4', issues:[
     ['ox','Óxido en pasos de rueda traseros y zona del portón.'],
     ['mec','Fugas de aceite en la tapa de válvulas y el solenoide VTEC.'],
     ['mec','Caja y embrague con uso exigente.'],
     ['mec','Neumáticos y frenos de coste alto.'],
     ['doc','Euro 4: la homologación en España es el punto crítico.']]}
  ]},

 /* ===== Ampliación de diciembre de 2026: 29 modelos nuevos ===== */

 {id:'gt86', make:'Toyota', name:'GT86', span:'2012–2021', origin:'JP', originText:'Se fabrica en Japón (planta de Subaru en Gunma): se aplica el arancel general.', rust:1,
  blurb:'Coupé de propulsión ligero y fiable; en UK hay muchos y a buen precio.',
  variants:[
   {id:'gt86', label:'2.0 D-4S (2012–2021)', y:[2012,2021], engine:'2.0 bóxer gasolina', hp:'200 CV', co2:181, euro:'Euro 5–6', issues:[
     ['mec','Unidades de 2012–2013: comprueba que se hizo la campaña de muelles de válvula.'],
     ['mec','Ruido metálico del escape a medio régimen (protector térmico flojo): barato, pero revisa.'],
     ['mec','Embrague y bomba de combustible (campaña de 2019–2020): pide el historial del concesionario.'],
     ['ox','Óxido poco habitual; mira bajos si ha pasado inviernos con sal.']]}
  ]},
 {id:'s2000', make:'Honda', name:'S2000', span:'1999–2009', origin:'JP', originText:JPo, rust:2,
  blurb:'Roadster de 9.000 rpm que se revaloriza; en UK se encuentra con más facilidad.',
  variants:[
   {id:'ap1', label:'AP1 (1999–2003)', y:[1999,2003], engine:'2.0 VTEC gasolina', hp:'240 CV', co2:236, co2approx:true, euro:'Euro 3', issues:[
     ['ox','Óxido en pasos de rueda traseros, estribos y bajos.'],
     ['mec','Consumo de aceite: revisa el nivel, a altas vueltas gasta.'],
     ['mec','Sincronizadores de 2.ª y 3.ª y embrague.'],
     ['mec','Capota de lona y luneta (de plástico en los primeros).'],
     ['doc','Anterior a Euro 4: la homologación es el punto crítico; con 30 años puede ir por histórico.']]},
   {id:'ap2', label:'AP2 (2004–2009)', y:[2004,2009], engine:'2.0 VTEC gasolina', hp:'240 CV', co2:236, euro:'Euro 4', issues:[
     ['ox','Óxido en pasos de rueda traseros y estribos.'],
     ['mec','Desgaste de neumáticos y alineación: muy sensible a la geometría.'],
     ['mec','Fugas de la capota y desagües obstruidos.']]}
  ]},
 {id:'z370', make:'Nissan', name:'350Z / 370Z', span:'2003–2020', origin:'JP', originText:JPo, rust:2,
  blurb:'V6 atmosférico y propulsión por poco dinero en UK; ojo al consumo y al CO₂.',
  variants:[
   {id:'z350', label:'350Z (2003–2009)', y:[2003,2009], engine:'3.5 V6 gasolina', hp:'280–313 CV', co2:265, euro:'Euro 4', issues:[
     ['mec','Motor “HR” (2007–2009) y algunos “Rev-up”: consumo de aceite, revisa nivel y humo azul.'],
     ['mec','Bombín del embrague y rodamientos de rueda.'],
     ['ox','Óxido en pasos de rueda traseros y bajos.'],
     ['doc','Más de 200 g/km: tramo alto del impuesto de matriculación.']]},
   {id:'z370', label:'370Z (2009–2020)', y:[2009,2020], engine:'3.7 V6 gasolina', hp:'328–344 CV', co2:248, euro:'Euro 5–6', issues:[
     ['mec','Bombín del embrague concéntrico (CSC): fallo conocido, pedal blando.'],
     ['mec','Consumo de aceite y radiador de aceite en uso de circuito.'],
     ['ele','Bloqueo de columna de dirección (ESCL) en unidades sin campaña.']]}
  ]},
 {id:'sti', make:'Subaru', name:'Impreza WRX STI', span:'2008–2014', origin:'JP', originText:JPo, rust:2,
  blurb:'Tracción total y turbo: abundan en UK, pero muchos están modificados.',
  variants:[
   {id:'gr', label:'STI GR/GV (2008–2014)', y:[2008,2014], engine:'2.5 turbo bóxer gasolina', hp:'300 CV', co2:243, euro:'Euro 4–5', issues:[
     ['mec','Pistones (ringland) y bielas: fallos con mapas agresivos. Pide una prueba de compresión.'],
     ['mec','Junta de culata y fugas de aceite del bóxer.'],
     ['mec','Muchos remapeados o con piezas no homologadas: dificultan la ITV en España.'],
     ['ox','Óxido en pasos de rueda traseros.']]}
  ]},
 {id:'evo', make:'Mitsubishi', name:'Lancer Evolution X', span:'2008–2016', origin:'JP', originText:JPo, rust:1,
  blurb:'Último Evo; en UK salen más baratos, sobre todo los FQ-300 y FQ-330.',
  variants:[
   {id:'evox', label:'Evo X (2008–2016)', y:[2008,2016], engine:'2.0 turbo gasolina', hp:'295–440 CV', co2:256, euro:'Euro 4–5', issues:[
     ['mec','Caja de doble embrague SST: fallos caros si no tiene los cambios de aceite.'],
     ['mec','Bomba del diferencial central activo (ACD/AYC).'],
     ['mec','Modificaciones frecuentes: pide historial y factura de cada pieza.'],
     ['doc','Más de 200 g/km: tramo alto del impuesto de matriculación.']]}
  ]},
 {id:'rx8', make:'Mazda', name:'RX-8', span:'2003–2012', origin:'JP', originText:JPo, rust:3,
  blurb:'Muy barato en UK por su fama; con motor sano es un deportivo único.',
  variants:[
   {id:'rx8', label:'1.3 Renesis (2003–2012)', y:[2003,2012], engine:'1.3 rotativo gasolina', hp:'192–231 CV', co2:284, euro:'Euro 4', issues:[
     ['mec','Compresión del motor rotativo: pide una prueba específica antes de pagar. Es lo que decide.'],
     ['mec','Bobinas y bujías: un fallo de encendido destroza el catalizador.'],
     ['mec','Arranque en caliente difícil y gran consumo de aceite (es normal que consuma).'],
     ['ox','Óxido en pasos de rueda traseros y estribos, muy frecuente.'],
     ['doc','Euro 4 y más de 280 g/km: homologación y tramo alto del impuesto.']]}
  ]},
 {id:'z4', make:'BMW', name:'Z4 (E89)', span:'2009–2016', origin:'EU', originText:EUo('Alemania'), rust:1,
  blurb:'Roadster de techo duro retráctil; en UK hay muchos con buen equipamiento.',
  variants:[
   {id:'z4n20', label:'sDrive20i/28i N20 (2011–2016)', y:[2011,2016], engine:'2.0 turbo gasolina', hp:'184–245 CV', co2:159, euro:'Euro 5–6', issues:[
     ['mec','Guías de la cadena de distribución del N20 (2011–2015): escucha ruidos en frío.'],
     ['mec','Bomba de agua eléctrica y termostato.'],
     ['ele','Techo retráctil: prueba que abre y cierra entero sin avisos.']]},
   {id:'z4n54', label:'sDrive35i N54 (2009–2016)', y:[2009,2016], engine:'3.0 biturbo gasolina', hp:'306–340 CV', co2:210, euro:'Euro 5', issues:[
     ['mec','Bomba de alta presión, inyectores y wastegates del N54.'],
     ['mec','Caja DCT: cambios bruscos o avisos.'],
     ['doc','Más de 200 g/km: tramo alto del impuesto de matriculación.']]}
  ]},
 {id:'m3', make:'BMW', name:'M3 (E46 / E92)', span:'2000–2013', origin:'EU', originText:EUo('Alemania'), rust:2,
  blurb:'Iconos de BMW M con diferencias de precio enormes a favor de UK.',
  variants:[
   {id:'e46', label:'E46 M3 (2000–2006)', y:[2000,2006], engine:'3.2 6 cil. gasolina', hp:'343 CV', co2:287, euro:'Euro 3–4', issues:[
     ['mec','Grietas en el anclaje del subchasis trasero: revísalo elevado, es el punto crítico.'],
     ['mec','Cojinetes de biela y VANOS: pide facturas.'],
     ['mec','Caja SMG: bomba hidráulica cara.'],
     ['ox','Óxido en pasos de rueda y gato.'],
     ['doc','Euro 3–4: homologación crítica; con 30 años puede ir por histórico.']]},
   {id:'e92', label:'E92 M3 V8 (2007–2013)', y:[2007,2013], engine:'4.0 V8 gasolina', hp:'420 CV', co2:285, euro:'Euro 4–5', issues:[
     ['mec','Cojinetes de biela del S65: muchos se cambian preventivamente, pide la factura.'],
     ['mec','Actuadores de las mariposas: aviso de motor y modo de emergencia.'],
     ['mec','Caja DCT: aceite y comportamiento en parado.'],
     ['doc','Más de 200 g/km: tramo alto del impuesto de matriculación.']]}
  ]},
 {id:'tt', make:'Audi', name:'TT (8J)', span:'2006–2014', origin:'EU', originText:EUo('Hungría'), rust:1,
  blurb:'Coupé o roadster con buena relación precio/equipamiento en UK.',
  variants:[
   {id:'tt20', label:'2.0 TFSI (2006–2014)', y:[2006,2014], engine:'2.0 turbo gasolina', hp:'200–211 CV', co2:184, euro:'Euro 4–5', issues:[
     ['mec','Consumo de aceite (segmentos) en motores EA888 de primera y segunda generación.'],
     ['mec','Tensor de la cadena de distribución: revisa si se ha actualizado.'],
     ['mec','Cambio S tronic (DSG): mecatrónica y servicio.'],
     ['ele','Suspensión magnética (Magnetic Ride), si la lleva: busca fugas en los amortiguadores.']]},
   {id:'tts', label:'TTS 2.0 TFSI quattro (2008–2014)', y:[2008,2014], engine:'2.0 turbo gasolina', hp:'272 CV', co2:189, euro:'Euro 5', issues:[
     ['mec','Haldex: aceite y filtro de la tracción.'],
     ['mec','Consumo de aceite y cadena, como el 2.0 TFSI.']]}
  ]},
 {id:'a4', make:'Audi', name:'A4 Avant 2.0 TDI (B8)', span:'2008–2015', origin:'EU', originText:EUo('Alemania'), rust:1,
  blurb:'Familiar diésel muy común en UK, con muchos kilómetros de autopista.',
  variants:[
   {id:'b8tdi', label:'2.0 TDI (2008–2015)', y:[2008,2015], engine:'2.0 diésel', hp:'143–177 CV', co2:125, euro:'Euro 5', issues:[
     ['mec','Motores 2.0 TDI de 2008–2011: eje de la bomba de aceite (hexágono) que se desgasta. Pregunta si se ha cambiado.'],
     ['mec','Cambio multitronic (CVT) en tracción delantera: tirones y fallos. Mejor manual o quattro.'],
     ['mec','EGR y filtro de partículas.'],
     ['doc','Euro 5: antes de 2015 puede necesitar adaptación para matricularse en España.']]}
  ]},
 {id:'cclass', make:'Mercedes-Benz', name:'Clase C 220 CDI (W204)', span:'2007–2014', origin:'EU', originText:EUo('Alemania'), rust:1,
  blurb:'Berlina diésel duradera y abundante; los precios en UK son muy bajos.',
  variants:[
   {id:'w204', label:'C 220 CDI / BlueTEC (2007–2014)', y:[2007,2014], engine:'2.1 diésel', hp:'170 CV', co2:140, euro:'Euro 5', issues:[
     ['mec','Inyectores Delphi (2009–2011): campaña de sustitución; pide el justificante.'],
     ['mec','Cadena de distribución en motores con muchos kilómetros: ruido en frío.'],
     ['ox','Óxido en borde del maletero, bajos de puertas y pasos de rueda.'],
     ['doc','Euro 5: antes de 2015 puede necesitar adaptación para matricularse en España.']]}
  ]},
 {id:'slk', make:'Mercedes-Benz', name:'SLK (R171)', span:'2004–2011', origin:'EU', originText:EUo('Alemania'), rust:1,
  blurb:'Descapotable de techo duro, cómodo para todos los días.',
  variants:[
   {id:'slk200', label:'SLK 200 Kompressor (2004–2011)', y:[2004,2011], engine:'1.8 compresor gasolina', hp:'163–184 CV', co2:199, euro:'Euro 4', issues:[
     ['mec','Techo Vario: fugas del sistema hidráulico y microinterruptores.'],
     ['mec','Cadena de distribución y ruidos del compresor.'],
     ['doc','Euro 4: la homologación es el punto crítico.']]},
   {id:'slk350', label:'SLK 350 V6 (2004–2011)', y:[2004,2011], engine:'3.5 V6 gasolina', hp:'272–305 CV', co2:238, euro:'Euro 4', issues:[
     ['mec','Motor M272 de 2004–2007: engranaje del eje de equilibrado. Reparación muy cara.'],
     ['mec','Techo Vario: hidráulica y sensores.'],
     ['doc','Más de 200 g/km: tramo alto del impuesto de matriculación.']]}
  ]},
 {id:'boxster', make:'Porsche', name:'Boxster / Cayman (987)', span:'2005–2012', origin:'EU', originText:EUo('Alemania y Finlandia'), rust:1,
  blurb:'El Porsche más asequible; en UK abundan con historial completo.',
  variants:[
   {id:'9871', label:'987.1 2.7 / 3.4 (2005–2008)', y:[2005,2008], engine:'2.7 / 3.4 bóxer gasolina', hp:'245–295 CV', co2:221, euro:'Euro 4', issues:[
     ['mec','Rodamiento IMS: pregunta si se ha cambiado; un fallo destruye el motor.'],
     ['mec','Rayado de cilindros (bore scoring): humo y consumo de aceite. Pide una endoscopia.'],
     ['mec','Radiadores delanteros llenos de hojas: se pudren.'],
     ['doc','Euro 4: la homologación es el punto crítico.']]},
   {id:'9872', label:'987.2 2.9 / 3.4 DFI (2009–2012)', y:[2009,2012], engine:'2.9 / 3.4 bóxer gasolina', hp:'255–330 CV', co2:221, euro:'Euro 5', issues:[
     ['mec','Motores sin IMS; revisa servicio y caja PDK.'],
     ['doc','Euro 5: antes de 2015 puede necesitar adaptación para matricularse en España.']]}
  ]},
 {id:'lotus', make:'Lotus', name:'Elise S2', span:'2001–2021', origin:'UK', originText:UKo('Hethel'), rust:1,
  blurb:'Ligerísimo y hecho en Inglaterra; aquí casi no hay oferta.',
  variants:[
   {id:'elise', label:'S2 1.6 / 1.8 (2001–2021)', y:[2001,2021], engine:'1.6 / 1.8 gasolina (Toyota)', hp:'136–220 CV', co2:173, co2approx:true, euro:'Euro 4–6', issues:[
     ['mec','Chasis de aluminio pegado: busca daños en la parte delantera y los anclajes de suspensión.'],
     ['ox','Subchasis trasero de acero: puede oxidarse.'],
     ['mec','Carrocería de fibra (“clams”): reparaciones caras tras golpes.'],
     ['mec','Capota y juntas con filtraciones.']]}
  ]},
 {id:'discovery', make:'Land Rover', name:'Discovery 3 / 4', span:'2004–2016', origin:'UK', originText:UKo('Solihull'), rust:2,
  blurb:'Siete plazas y todoterreno de verdad; en UK cuestan la mitad.',
  variants:[
   {id:'d3', label:'Discovery 3 2.7 TDV6 (2004–2009)', y:[2004,2009], engine:'2.7 diésel V6', hp:'190 CV', co2:294, euro:'Euro 4', issues:[
     ['mec','Rotura del cigüeñal del 2.7 TDV6: avería de motor completo.'],
     ['mec','Suspensión neumática: compresor y fuelles.'],
     ['ox','Óxido en subchasis trasero y bastidor.'],
     ['doc','Muchos están como comerciales (N1): cambia impuestos y homologación.']]},
   {id:'d4', label:'Discovery 4 3.0 SDV6 (2009–2016)', y:[2009,2016], engine:'3.0 diésel V6', hp:'211–256 CV', co2:230, euro:'Euro 5', issues:[
     ['mec','Cigüeñal y cadena de la bomba de aceite del 3.0: pide historial de cambios de aceite cortos.'],
     ['mec','Suspensión neumática y frenos de estacionamiento eléctricos.'],
     ['ox','Óxido en subchasis trasero.'],
     ['doc','Muchos están como comerciales (N1): confírmalo con el gestor.']]}
  ]},
 {id:'rrs', make:'Land Rover', name:'Range Rover Sport (L320)', span:'2005–2013', origin:'UK', originText:UKo('Solihull'), rust:2,
  blurb:'Lujo y tracción total por precio de utilitario en UK; mantenimiento caro.',
  variants:[
   {id:'l320', label:'3.0 TDV6 / SDV6 (2009–2013)', y:[2009,2013], engine:'3.0 diésel V6', hp:'245–256 CV', co2:243, euro:'Euro 5', issues:[
     ['mec','Suspensión neumática: compresor, válvulas y fuelles.'],
     ['mec','Cigüeñal del 3.0: pide historial de mantenimiento.'],
     ['ele','Fallos electrónicos variados: revisa todos los mandos.'],
     ['ox','Óxido en subchasis y brazos.']]}
  ]},
 {id:'lc', make:'Toyota', name:'Land Cruiser (J150)', span:'2010–2023', origin:'JP', originText:JPo, rust:2,
  blurb:'El todoterreno indestructible: en UK cuesta mucho menos con historial oficial.',
  variants:[
   {id:'lc30', label:'3.0 D-4D (2010–2015)', y:[2010,2015], engine:'3.0 diésel', hp:'173–190 CV', co2:213, euro:'Euro 5', issues:[
     ['mec','Inyectores y juntas de inyector del 1KD: humo, ruido y dilución de aceite.'],
     ['ox','Bastidor y bajos con sal: revisa elevado.'],
     ['doc','Muchos están como comerciales (N1): cambia impuestos y homologación.']]},
   {id:'lc28', label:'2.8 D-4D (2015–2023)', y:[2015,2023], engine:'2.8 diésel', hp:'177–204 CV', co2:197, euro:'Euro 6', issues:[
     ['mec','Filtro de partículas: regeneraciones que no terminan en uso urbano.'],
     ['ox','Bastidor con sal: revísalo y pide tratamiento antióxido.']]}
  ]},
 {id:'hilux', make:'Toyota', name:'Hilux', span:'2016–hoy', origin:'ZA', originText:'Los Hilux británicos vienen de Sudáfrica o Tailandia: sin origen UK/UE, se aplica el arancel general.', rust:2,
  blurb:'Pick-up muy buscado; en UK hay muchísimos de empresa.',
  variants:[
   {id:'hilux', label:'2.4 / 2.8 D-4D (2016–hoy)', y:[2016,2026], engine:'2.4 / 2.8 diésel', hp:'150–204 CV', co2:231, co2approx:true, euro:'Euro 6', issues:[
     ['mec','Filtro de partículas del 2.8 (2019–2021): avisos y regeneraciones fallidas; campaña de Toyota.'],
     ['ox','Bastidor y caja con sal: revisa elevado.'],
     ['doc','Son vehículos N1 (comerciales): impuestos, ITV y homologación cambian. Confírmalo con el gestor antes de comprar.']]}
  ]},
 {id:'prius', make:'Toyota', name:'Prius', span:'2009–2022', origin:'JP', originText:JPo, rust:1,
  blurb:'Híbrido muy fiable con etiqueta ECO; en UK muchos vienen de taxi.',
  variants:[
   {id:'gen3', label:'Gen 3 1.8 híbrido (2009–2015)', y:[2009,2015], engine:'1.8 gasolina híbrido', hp:'136 CV', co2:89, euro:'Euro 5', issues:[
     ['mec','Enfriador de EGR obstruido: puede acabar en junta de culata. Pregunta si se ha limpiado.'],
     ['mec','Batería híbrida: pide un informe de salud en un concesionario Toyota.'],
     ['doc','Muchos fueron taxis: kilometraje alto. Mira el MOT.']]},
   {id:'gen4', label:'Gen 4 1.8 híbrido (2016–2022)', y:[2016,2022], engine:'1.8 gasolina híbrido', hp:'122 CV', co2:78, euro:'Euro 6', issues:[
     ['mec','Robo de catalizador muy común en UK: comprueba que es el original y está protegido.'],
     ['mec','Batería híbrida: pide la revisión de salud de Toyota.']]}
  ]},
 {id:'corolla', make:'Toyota', name:'Corolla Hybrid', span:'2019–hoy', origin:'UK', originText:UKo('Burnaston, Derbyshire; berlina y familiar'), rust:1,
  blurb:'Híbrido hecho en Inglaterra: con prueba de origen, sin arancel.',
  variants:[
   {id:'cor18', label:'1.8 híbrido (2019–hoy)', y:[2019,2026], engine:'1.8 gasolina híbrido', hp:'122–140 CV', co2:101, euro:'Euro 6', issues:[
     ['mec','Fiable; revisa servicio oficial (la garantía de la batería depende de él).'],
     ['mec','Robo de catalizador en UK: comprueba que es el original.'],
     ['doc','Pide al vendedor la prueba de origen UK para evitar el arancel.']]},
   {id:'cor20', label:'2.0 híbrido (2019–hoy)', y:[2019,2026], engine:'2.0 gasolina híbrido', hp:'184–196 CV', co2:110, euro:'Euro 6', issues:[
     ['mec','Fiable; revisa servicio y neumáticos.'],
     ['ele','Pantalla y asistentes: prueba que funcionan sin avisos.']]}
  ]},
 {id:'yaris', make:'Toyota', name:'Yaris Hybrid (XP210)', span:'2020–hoy', origin:'EU', originText:EUo('Francia (Valenciennes)'), rust:1,
  blurb:'Utilitario híbrido de consumo mínimo, hecho en Francia.',
  variants:[
   {id:'yh', label:'1.5 híbrido (2020–hoy)', y:[2020,2026], engine:'1.5 gasolina híbrido', hp:'116 CV', co2:92, euro:'Euro 6d', issues:[
     ['mec','Muy fiable; revisa servicio oficial y frenos.'],
     ['mec','Robo de catalizador en UK.'],
     ['doc','Si tiene menos de 6 meses o 6.000 km y viene de la UE, Hacienda lo trata como nuevo (IVA).']]}
  ]},
 {id:'fiestast', make:'Ford', name:'Fiesta ST', span:'2013–2022', origin:'EU', originText:EUo('Alemania (Colonia)'), rust:1,
  blurb:'Pequeño deportivo de referencia; en UK hay una oferta enorme.',
  variants:[
   {id:'st7', label:'Mk7 1.6 EcoBoost (2013–2017)', y:[2013,2017], engine:'1.6 turbo gasolina', hp:'182–200 CV', co2:138, euro:'Euro 5–6', issues:[
     ['mec','Fugas de refrigerante y vaso de expansión.'],
     ['mec','Muchos remapeados: pregúntalo.'],
     ['ox','Óxido poco habitual; revisa bajos.']]},
   {id:'st8', label:'Mk8 1.5 EcoBoost (2018–2022)', y:[2018,2022], engine:'1.5 turbo gasolina 3 cil.', hp:'200 CV', co2:136, euro:'Euro 6', issues:[
     ['mec','Pérdida de refrigerante: revisa nivel y humo blanco (problema conocido del 1.5 de 3 cilindros).'],
     ['mec','Embrague con uso deportivo.']]}
  ]},
 {id:'polo', make:'Volkswagen', name:'Polo GTI (AW)', span:'2018–hoy', origin:'EU', originText:EUo('España (Navarra)'), rust:1,
  blurb:'Hecho en Navarra y más barato en UK: vuelve a casa.',
  variants:[
   {id:'pologti', label:'2.0 TSI (2018–hoy)', y:[2018,2026], engine:'2.0 turbo gasolina', hp:'200–207 CV', co2:140, euro:'Euro 6', issues:[
     ['mec','Cambio DSG: servicio de aceite.'],
     ['mec','Bomba de agua y termostato.'],
     ['ele','Cuadro digital y pantalla: revisa avisos.']]}
  ]},
 {id:'octavia', make:'Škoda', name:'Octavia vRS (Mk3)', span:'2013–2020', origin:'EU', originText:EUo('República Checa'), rust:1,
  blurb:'Familiar rápido y práctico; muy común en UK.',
  variants:[
   {id:'vrstsi', label:'2.0 TSI (2013–2020)', y:[2013,2020], engine:'2.0 turbo gasolina', hp:'220–245 CV', co2:142, euro:'Euro 6', issues:[
     ['mec','Bomba de agua y carcasa de termostato con fugas.'],
     ['mec','DSG: servicio de aceite.']]},
   {id:'vrstdi', label:'2.0 TDI (2013–2020)', y:[2013,2020], engine:'2.0 diésel', hp:'184 CV', co2:119, euro:'Euro 6', issues:[
     ['mec','Filtro de partículas y EGR con uso urbano.'],
     ['doc','Afectado por el caso de emisiones solo en motores EA189 (antes de 2015): pregunta por la actualización.']]}
  ]},
 {id:'leon', make:'CUPRA / SEAT', name:'León Cupra (Mk3)', span:'2014–2020', origin:'EU', originText:EUo('España (Martorell)'), rust:1,
  blurb:'Fabricado en Martorell y más barato en UK con volante a la derecha.',
  variants:[
   {id:'cupra', label:'2.0 TSI 280–300 (2014–2020)', y:[2014,2020], engine:'2.0 turbo gasolina', hp:'280–300 CV', co2:157, euro:'Euro 6', issues:[
     ['mec','Bomba de agua y termostato: fugas de refrigerante.'],
     ['mec','DSG y diferencial autoblocante: servicio y ruidos.'],
     ['mec','Muchos remapeados: pídelo por escrito.']]}
  ]},
 {id:'i30n', make:'Hyundai', name:'i30 N', span:'2017–2024', origin:'EU', originText:EUo('República Checa'), rust:1,
  blurb:'Compacto deportivo con garantía larga, hecho en la UE.',
  variants:[
   {id:'i30n', label:'2.0 T-GDi (2017–2024)', y:[2017,2024], engine:'2.0 turbo gasolina', hp:'250–280 CV', co2:178, euro:'Euro 6', issues:[
     ['mec','Embrague del manual con uso de circuito.'],
     ['mec','Comprueba que se hizo el servicio oficial: afecta a la garantía restante.'],
     ['doc','Garantía de Hyundai: pregunta si se mantiene al matricular en España.']]}
  ]},
 {id:'xc90', make:'Volvo', name:'XC90 (II)', span:'2015–hoy', origin:'EU', originText:EUo('Suecia'), rust:1,
  blurb:'SUV de siete plazas; en UK se depreciaron mucho.',
  variants:[
   {id:'xc90d5', label:'D5 2.0 diésel (2015–2019)', y:[2015,2019], engine:'2.0 diésel', hp:'235 CV', co2:152, euro:'Euro 6', issues:[
     ['mec','Filtro de partículas y sensores de NOx.'],
     ['ele','Pantalla Sensus lenta o con fallos; actualiza el software.'],
     ['mec','Suspensión neumática si la lleva.']]},
   {id:'xc90t8', label:'T8 híbrido enchufable (2015–hoy)', y:[2015,2026], engine:'2.0 gasolina híbrido enchufable', hp:'390–455 CV', co2:63, co2approx:true, euro:'Euro 6', issues:[
     ['mec','Batería de alta tensión y cargador de a bordo: comprueba la autonomía eléctrica real.'],
     ['ele','Avisos del sistema híbrido: pide diagnóstico.']]}
  ]},
 {id:'model3', make:'Tesla', name:'Model 3', span:'2019–hoy', origin:'CN', originText:'Los Model 3 británicos vienen de EE. UU. (2019–2021) o de China (desde 2021): se aplica el arancel general.', rust:1,
  blurb:'Eléctrico con red de Superchargers en toda la ruta; en UK hay muchos de segunda mano.',
  variants:[
   {id:'m3sr', label:'Standard Range / RWD (2019–hoy)', y:[2019,2026], engine:'Eléctrico, batería de 55–60 kWh', fuel:'ev', kwh:15, battery:55, hp:'283–325 CV', co2:0, euro:'Cero emisiones', issues:[
     ['mec','Brazos superiores de la suspensión delantera: crujidos.'],
     ['ele','Degradación de la batería: pide la autonomía al 100 % en pantalla.'],
     ['ele','Bomba de calor (desde 2021): comprueba que calienta.'],
     ['doc','Aunque tiene 0 g/km y no paga matriculación, sí paga arancel e IVA desde UK.']]},
   {id:'m3lr', label:'Long Range AWD (2019–hoy)', y:[2019,2026], engine:'Eléctrico, batería de 75–79 kWh', fuel:'ev', kwh:16, battery:75, hp:'440–498 CV', co2:0, euro:'Cero emisiones', issues:[
     ['mec','Desgaste rápido de neumáticos traseros.'],
     ['ele','Degradación de la batería: pide la autonomía al 100 %.'],
     ['doc','Comprueba que la conectividad premium y el Autopilot se transfieren al cambiar de país.']]}
  ]},
 {id:'leaf', make:'Nissan', name:'Leaf (ZE1)', span:'2018–2024', origin:'UK', originText:UKo('Sunderland'), rust:1,
  blurb:'Eléctrico hecho en Inglaterra; muy barato en UK, pero su carga rápida es CHAdeMO.',
  variants:[
   {id:'leaf40', label:'40 kWh (2018–2024)', y:[2018,2024], engine:'Eléctrico, batería de 40 kWh', fuel:'ev', kwh:18, battery:36, hp:'150 CV', co2:0, euro:'Cero emisiones', issues:[
     ['ele','Carga rápida CHAdeMO: hay muy pocos puntos en Francia y España. Para el viaje, mejor transportista.'],
     ['ele','Batería sin refrigeración líquida: se calienta y carga lento tras varias cargas rápidas seguidas.'],
     ['ele','Pide el estado de salud de la batería (SoH): es lo que decide el precio.']]},
   {id:'leaf62', label:'e+ 62 kWh (2019–2024)', y:[2019,2024], engine:'Eléctrico, batería de 62 kWh', fuel:'ev', kwh:19, battery:56, hp:'217 CV', co2:0, euro:'Cero emisiones', issues:[
     ['ele','CHAdeMO: planifica la ruta, hay pocos cargadores compatibles.'],
     ['ele','Estado de salud de la batería (SoH).']]}
  ]}
];

// Fichas ampliadas (MG, clásicos, SUV, eléctricos…): ver models-more.js
MODELS.push(...MORE_MODELS);

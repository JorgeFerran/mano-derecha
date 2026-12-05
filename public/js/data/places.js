/** Ciudades, puntos de paso y rutas esquemáticas. */
function mk(arr) {
  const o = {};
  arr.forEach((a) => { o[a[0]] = { id: a[0], name: a[1], lat: a[2], lon: a[3], iata: a[4], sky: a[5] || a[4], region: a[6] || '' }; });
  return o;
}

export const SPAIN = mk([
 ['madrid','Madrid',40.42,-3.70,'MAD',null,'Madrid'],['barcelona','Barcelona',41.39,2.17,'BCN',null,'Cataluña'],['valencia','Valencia',39.47,-0.38,'VLC',null,'Comunidad Valenciana'],
 ['sevilla','Sevilla',37.39,-5.98,'SVQ',null,'Andalucía'],['zaragoza','Zaragoza',41.65,-0.88,'ZAZ',null,'Aragón'],['malaga','Málaga',36.72,-4.42,'AGP',null,'Andalucía'],
 ['murcia','Murcia',37.98,-1.13,'RMU',null,'Murcia'],['alicante','Alicante',38.35,-0.48,'ALC',null,'Comunidad Valenciana'],['bilbao','Bilbao',43.26,-2.93,'BIO',null,'País Vasco'],
 ['vitoria','Vitoria-Gasteiz',42.85,-2.67,'VIT',null,'País Vasco'],['sansebastian','San Sebastián',43.32,-1.98,'EAS',null,'País Vasco'],['pamplona','Pamplona',42.82,-1.64,'PNA',null,'Navarra'],
 ['santander','Santander',43.46,-3.80,'SDR',null,'Cantabria'],['oviedo','Oviedo / Gijón',43.36,-5.85,'OVD',null,'Asturias'],['coruna','A Coruña',43.37,-8.40,'LCG',null,'Galicia'],
 ['santiago','Santiago de Compostela',42.88,-8.54,'SCQ',null,'Galicia'],['vigo','Vigo',42.24,-8.72,'VGO',null,'Galicia'],['valladolid','Valladolid',41.65,-4.72,'VLL',null,'Castilla y León'],
 ['salamanca','Salamanca',40.97,-5.66,'SLM',null,'Castilla y León'],['burgos','Burgos',42.34,-3.70,'RGS',null,'Castilla y León'],['leon','León',42.60,-5.57,'LEN',null,'Castilla y León'],
 ['logrono','Logroño',42.47,-2.45,'RJL',null,'La Rioja'],['granada','Granada',37.18,-3.60,'GRX',null,'Andalucía'],['cordoba','Córdoba',37.89,-4.78,'ODB',null,'Andalucía'],
 ['cadiz','Cádiz',36.53,-6.29,'XRY',null,'Andalucía'],['almeria','Almería',36.84,-2.47,'LEI',null,'Andalucía'],['badajoz','Badajoz',38.88,-6.97,'BJZ',null,'Extremadura'],
 ['girona','Girona',41.98,2.82,'GRO',null,'Cataluña'],['tarragona','Tarragona',41.12,1.25,'REU',null,'Cataluña'],['castellon','Castellón',39.99,-0.04,'CDT',null,'Comunidad Valenciana'],
 ['albacete','Albacete',38.99,-1.86,'ABC',null,'Castilla-La Mancha'],['toledo','Toledo',39.86,-4.02,'MAD',null,'Castilla-La Mancha'],
 ['huesca','Huesca',42.14,-0.41,'ZAZ',null,'Aragón'],
 ['caceres','Cáceres',39.47,-6.37,'BJZ',null,'Extremadura'],['jaen','Jaén',37.77,-3.79,'GRX',null,'Andalucía']
]);

export const UKC = mk([
 ['london','Londres',51.51,-0.13,'LON'],['southampton','Southampton / Portsmouth',50.90,-1.40,'SOU'],['bristol','Bristol',51.45,-2.59,'BRS'],
 ['cardiff','Cardiff',51.48,-3.18,'CWL'],['birmingham','Birmingham',52.48,-1.90,'BHX'],['manchester','Manchester',53.48,-2.24,'MAN'],
 ['leeds','Leeds',53.80,-1.55,'LBA'],['newcastle','Newcastle',54.98,-1.62,'NCL'],['glasgow','Glasgow',55.86,-4.25,'GLA'],
 ['edinburgh','Edimburgo',55.95,-3.19,'EDI'],['liverpool','Liverpool',53.41,-2.98,'LPL'],['nottingham','Nottingham / East Midlands',52.95,-1.15,'EMA'],
 ['norwich','Norwich',52.63,1.30,'NWI'],['exeter','Exeter',50.72,-3.53,'EXT']
]);

export const DEC = mk([
 ['munich','Múnich',48.14,11.58,'MUC'],['stuttgart','Stuttgart',48.78,9.18,'STR'],['frankfurt','Fráncfort',50.11,8.68,'FRA'],
 ['cologne','Colonia',50.94,6.96,'CGN'],['dusseldorf','Düsseldorf',51.23,6.78,'DUS'],['hamburg','Hamburgo',53.55,9.99,'HAM'],
 ['berlin','Berlín',52.52,13.40,'BER'],['hannover','Hannover',52.37,9.73,'HAJ'],['nuremberg','Núremberg',49.45,11.08,'NUE'],
 ['dortmund','Dortmund',51.51,7.47,'DTM'],['leipzig','Leipzig',51.34,12.37,'LEJ'],['bremen','Bremen',53.08,8.80,'BRE'],['karlsruhe','Karlsruhe',49.01,8.40,'FKB']
]);

export const FOLK = [51.09, 1.17];
export const PT = { calais:[50.95,1.85], folk:FOLK, port:[50.80,-1.09], bilbaoPort:[43.33,-3.03], santPort:[43.46,-3.80], irun:[43.34,-1.79], jonq:[42.42,2.88], kehl:[48.57,7.80] };
export const FR_F = { calais:{irun:1.2,jonq:1.32}, kehl:{irun:1.37,jonq:1.32} };
export const PATHS = {
 'uk-irun':[['Calais',50.95,1.85],['Amiens',49.89,2.30],['París',48.86,2.35],['Orleans',47.90,1.91],['Tours',47.39,0.69],['Poitiers',46.58,0.34],['Burdeos',44.84,-0.58],['Bayona',43.49,-1.47],['Irún',43.34,-1.79]],
 'uk-jonq':[['Calais',50.95,1.85],['París',48.86,2.35],['Dijon',47.32,5.04],['Lyon',45.76,4.84],['Montpellier',43.61,3.88],['Narbona',43.18,3.00],['Perpiñán',42.70,2.90],['La Jonquera',42.42,2.88]],
 'de-irun':[['Kehl',48.57,7.80],['Dijon',47.32,5.04],['Bourges',47.08,2.40],['Limoges',45.83,1.26],['Burdeos',44.84,-0.58],['Bayona',43.49,-1.47],['Irún',43.34,-1.79]],
 'de-jonq':[['Kehl',48.57,7.80],['Dijon',47.32,5.04],['Lyon',45.76,4.84],['Montpellier',43.61,3.88],['Narbona',43.18,3.00],['Perpiñán',42.70,2.90],['La Jonquera',42.42,2.88]]
};
export const BORDER_NAME = { irun:'Irún', jonq:'La Jonquera' };
export const SPEED = { uk:80, de:110, fr:105, es:100 };
export const CNAME = { uk:'Reino Unido', de:'Alemania', fr:'Francia', es:'España' };
export const TIPS = {
  uk:'Mejor en gasolineras de supermercado (Tesco, Asda, Sainsbury’s, Morrisons).',
  de:'Evita la Autobahn: en pueblos y ciudades suele ser más barato.',
  fr:'Sal de la autopista: los hipermercados (Leclerc, Carrefour, Intermarché) suelen ser más baratos.',
  es:'Las gasolineras de bajo coste (Ballenoil, Plenergy, Petroprix) suelen ser las más baratas.'
};
export const EV_TIPS = {
  uk:'Usa redes rápidas (Tesla, Ionity, Instavolt, Gridserve) y la app Zapmap para ver precios.',
  de:'Lidl, Kaufland y Aldi Süd tienen carga rápida barata; Ionity en la Autobahn.',
  fr:'En autopista hay Ionity, Tesla y TotalEnergies; los hipermercados suelen ser más baratos.',
  es:'Busca en Electromaps: Zunder, Iberdrola, Tesla e Ionity cubren las autovías principales.'
};
export const FUEL_LINK = {
  uk:['https://www.gov.uk/guidance/access-fuel-price-data','Gasolineras en UK'], fr:['https://www.prix-carburants.gouv.fr/','Precios oficiales en Francia'],
  de:['https://www.clever-tanken.de/','Gasolineras en Alemania'], es:['https://geoportalgasolineras.es/','Geoportal oficial de gasolineras']
};

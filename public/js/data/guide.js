/** Guía de trámites por fases y documentos. */
export const PHASES = [['before','Antes de comprar'],['during','Durante la compra'],['trip','El viaje'],['after','Después de llegar']];

export const GUIDE = {
 uk:{
  before:[
   ['Comprueba que el coche se puede matricular','Antes de enamorarte de un modelo, pregunta a un gestor si ese año y motor se pueden homologar en España (normas de emisiones y COC). Con coches anteriores a 2015 hay riesgo; con 30 años o más puede haber vía de histórico.'],
   ['Calcula el coste total','En la pestaña Viaje pon el precio real: sumará arancel (10 %), IVA (21 %), matriculación, viaje y trámites. Compara con uno igual en España.'],
   ['Busca gestor y agente de aduanas','Pide presupuesto cerrado y que confirmen homologación, documentos y plazos para tu coche concreto. Desde Reino Unido la aduana es obligatoria.'],
   ['Mira el historial MOT en GOV.UK','Es gratis con la matrícula: fallos, avisos de óxido y si el kilometraje es coherente año a año.'],
   ['Haz una comprobación de historial (tipo HPI)','Descarta deuda pendiente, robo, siniestro total o cambios de kilometraje.'],
   ['Contrata una inspección independiente','Un inspector en Reino Unido (unos 250 €) revisa bajos, óxido y estado real. Imprescindible si no vas a verlo tú.'],
   ['Verifica al vendedor','Concesionario: empresa registrada, dirección real y opiniones. Particular: que el V5C esté a su nombre y con su dirección. Desconfía de precios muy por debajo de mercado.'],
   ['Pregunta por el IVA británico','Un concesionario puede venderte sin IVA británico por exportación; pregunta qué prueba de exportación te pedirá y que lo ponga en la factura.'],
   ['Reserva vuelo y alojamiento','Usa la pestaña Viaje para elegir fecha y plan. Mejor reservar con cancelación flexible hasta tener el coche cerrado.'],
   ['Contrata el seguro temporal','Debe cubrirte desde que lo recoges y en Reino Unido, Francia y España. Pregunta si necesitas carta verde o pegatina UK.'],
   ['Prepara tus documentos personales','Pasaporte o DNI, carnet de conducir, tarjeta con límite suficiente y los billetes. El pago suele ser por transferencia: avisa a tu banco del importe.']
  ],
  during:[
   ['Revisa el coche con luz de día','Bajos, estribos, pasos de rueda, suelo del maletero, arranque en frío, testigos, aire acondicionado, luces y neumáticos.'],
   ['Comprueba el VIN en tres sitios','Debe coincidir en el coche (parabrisas, pilar o motor), en el V5C y en el historial MOT. Si no coincide, no compres.'],
   ['Pide todos los papeles y las llaves','V5C original (apunta el CO₂), MOT en vigor, libro de mantenimiento, facturas de servicio, todas las llaves y el manual.'],
   ['Prueba el coche','Con seguro ya activo. Se conduce por la izquierda: si no te sientes seguro, que conduzca el vendedor y tú observas.'],
   ['Firma un contrato o factura completa','Con VIN, matrícula, kilometraje, precio, fecha y datos de ambos. Que diga el estado en que se vende y, si es exportación, que se vende sin IVA.'],
   ['Paga de forma segura','Transferencia de tu banco y después de ver el coche. Nada de efectivo en cantidades altas ni señales a desconocidos. Guarda los justificantes.'],
   ['Notifica la exportación del coche','Completa con el vendedor la parte de exportación permanente del V5C para avisar a DVLA y guarda el resto: te lo pedirán después.'],
   ['Documenta todo antes de salir','Haz fotos y vídeo del estado y del cuentakilómetros. Confirma de nuevo que el seguro está activo.']
  ],
  trip:[
   ['Lleva los originales en el coche','V5C, contrato o factura, MOT, seguro, pasaporte o DNI y carnet. Los pueden pedir en el túnel, en el ferry y en carretera.'],
   ['Equipamiento obligatorio','Chaleco reflectante al alcance, y triángulos de emergencia o la baliza V16 conectada que exige España desde 2026. Lleva también botiquín.'],
   ['Adapta los faros','Con volante a la derecha, el haz deslumbra a quien viene de frente. Usa deflectores o pegatinas específicas; en la ITV tendrás que dejarlo resuelto.'],
   ['Pegatina UK','Si la matrícula no lleva identificador UK, necesitas la pegatina UK. Compruébalo antes de cruzar.'],
   ['Velocidad','El velocímetro puede ir en mph: usa el GPS. Límites de 130 km/h en autopistas francesas, 120 km/h en España.'],
   ['Peajes en Francia','Con volante a la derecha es difícil llegar a la máquina: ten la tarjeta lista, usa un telepeaje o que un pasajero ayude.'],
   ['Zonas de bajas emisiones','Muchas ciudades francesas piden la pegatina Crit’Air. Evita entrar en centros urbanos o pídela por internet.'],
   ['Llega con margen al cruce','Túnel: presentación al menos 1 hora antes. Ferry: 45–60 minutos. Lleva el pasaporte y ten en cuenta los controles del nuevo sistema de entradas y salidas de la UE (EES).']
  ],
  after:[
   ['Contrata un agente de aduanas para el DUA','Presenta la declaración de importación en la aduana con factura, V5C, prueba de transporte y tu pasaporte. Pagas el arancel (10 %) y el IVA (21 %). Te dan el DUA sellado: lo necesitarás para todo lo demás.'],
   ['Homologación: COC o ficha reducida','Pide el COC al fabricante o la ficha técnica reducida; si no es posible, hace falta homologación individual por un ingeniero.'],
   ['Adaptaciones y ITV de matriculación','Haz las adaptaciones que pida la ITV (faros, velocímetro en km/h…). Pasa la ITV para obtener la ficha con los datos españoles.'],
   ['Impuesto de matriculación (modelo 576)','Se paga en Hacienda según el CO₂ y el valor fiscal. Tu gestor lo presenta y te da el justificante.'],
   ['Impuesto de circulación (IVTM)','Se paga en tu ayuntamiento al matricular. Guarda el justificante.'],
   ['Tasa de la DGT y matriculación','Tasa 1.1 de 99,77 € (2026) y cita previa (o gestoría). Llevas DNI, DUA, justificante del 576, ficha ITV, IVTM y la tasa. Te dan el permiso de circulación y las placas.'],
   ['Seguro anual español','Obligatorio para circular. El seguro temporal del viaje no lo sustituye.'],
   ['Cierra lo de Reino Unido','Cancela el seguro y el impuesto de circulación británicos y pide el reembolso. Guarda copias de todos los papeles ingleses.']
  ]
 },
 de:{
  before:[
   ['Calcula el coste total','En la pestaña Viaje pon el precio real. Alemania no paga arancel ni IVA al ser usado; sí paga matriculación por CO₂.'],
   ['Comprueba si es “nuevo” para el IVA','Si tiene menos de 6 meses desde su primera matriculación o menos de 6.000 km, Hacienda lo considera nuevo y pagas IVA (21 %) en España.'],
   ['Busca en portales de confianza','mobile.de y AutoScout24. Filtra por “Unfallfrei” (sin accidentes), “Scheckheftgepflegt” (mantenimiento documentado) y TÜV/HU en vigor.'],
   ['Verifica al vendedor','Concesionario: registro mercantil, dirección real y opiniones. Particular: que coincida el titular del documento con quien vende. Desconfía de ofertas demasiado buenas.'],
   ['Contrata una inspección independiente','ADAC, TÜV o DEKRA ofrecen revisiones de coche usado (orientativo: 100–250 €). Sobre todo si no vas a verlo tú.'],
   ['Confirma que tiene COC','Si no lo tiene, el fabricante emite un duplicado (la app usa 75 €). Sin COC haría falta homologación individual.'],
   ['Documentos alemanes que pedir','Zulassungsbescheinigung Teil I y Teil II (ambas), informe de la última revisión (HU/AU) y el libro de mantenimiento.'],
   ['Organiza placas temporales y seguro','El coche debe estar dado de baja en Alemania. Gestiona placas temporales de exportación y su seguro (unos 100 € según Carwow).'],
   ['Busca gestor en España','Que conozca importaciones de la UE: te confirma el IVA, la matriculación y si hace falta ITP en tu caso.'],
   ['Reserva vuelo y alojamiento','Usa la pestaña Viaje. Si no lees alemán, lleva el contrato traducido o pídele a alguien que lo revise.']
  ],
  during:[
   ['Revisa el coche con luz de día','Bajos, óxido, pasos de rueda, arranque en frío, testigos, luces y neumáticos.'],
   ['Comprueba el VIN y los documentos','El VIN debe coincidir en el coche, en la Teil I, en la Teil II y en el COC. El titular debe ser el vendedor.'],
   ['Pide todo','Teil I y Teil II originales, COC, informe HU, libro de mantenimiento, todas las llaves y manual.'],
   ['Firma un contrato completo (Kaufvertrag)','Con VIN, kilometraje, precio, fecha, datos de ambos y que conste que no ha tenido accidentes. Si es de concesionario, pide factura.'],
   ['Paga de forma segura','Transferencia después de ver el coche. Evita pagos por adelantado, Western Union y servicios de depósito que no conozcas.'],
   ['Asegura la baja y las placas','El vendedor debe dar de baja el coche (Abmeldung) y tú sales con placas temporales y seguro activos.'],
   ['Documenta todo antes de salir','Fotos y vídeo del estado y del cuentakilómetros.']
  ],
  trip:[
   ['Lleva los originales en el coche','Teil I y II, contrato o factura, seguro temporal, pasaporte o DNI y carnet.'],
   ['Equipamiento obligatorio','Alemania exige triángulo, botiquín y chaleco; en España, chaleco y baliza V16 conectada (desde 2026). Lleva todo.'],
   ['Placas temporales visibles','Colócalas bien y no las dejes caducar: las multas son por el coche, no por ti.'],
   ['Autobahn','Hay tramos sin límite y otros con límites; respeta la señalización.'],
   ['Peajes en Francia','Ten la tarjeta lista o usa telepeaje.'],
   ['Zonas de bajas emisiones','Muchas ciudades francesas piden la pegatina Crit’Air. Evita los centros urbanos o pídela por internet.']
  ],
  after:[
   ['Revisa el IVA','Usado de más de 6 meses y 6.000 km: sin IVA. Si cuenta como nuevo, 21 % de IVA.'],
   ['ITV de matriculación','Pásala con el COC o la ficha reducida. Si hay adaptaciones pendientes, hazlas antes.'],
   ['Impuesto de matriculación (modelo 576)','Se paga en Hacienda según el CO₂ y el valor fiscal. Tu gestor lo presenta.'],
   ['Impuesto de circulación (IVTM)','Se paga en tu ayuntamiento. Guarda el justificante.'],
   ['Posible ITP','Si compras a un particular, pregunta a tu gestor si aplica: las fuentes no coinciden y puede ser entre un 4 y un 8 % según la comunidad.'],
   ['Tasa de la DGT y matriculación','Tasa 1.1 de 99,77 € (2026) y cita previa. Llevas DNI, documentos alemanes, ficha ITV, 576, IVTM y la tasa. Te dan el permiso y las placas definitivas.'],
   ['Seguro anual español','Obligatorio para circular. El temporal no lo sustituye.'],
   ['Guarda copias','Del contrato, los papeles alemanes y los justificantes: son tu garantía y te ayudarán si lo vendes.']
  ]
 }
};

export const DOCS = {
 uk:['V5C original','Factura o contrato','MOT en vigor','Prueba de exportación del IVA','Seguro del viaje','Pasaporte y carnet','DUA sellado','COC o ficha reducida','Ficha ITV','Justificante del 576','Justificante del IVTM','Tasa DGT (99,77 €)'],
 de:['Teil I y Teil II','Kaufvertrag o factura','Informe HU/TÜV','COC','Placas y seguro temporal','Pasaporte o DNI y carnet','Ficha ITV','Justificante del 576','Justificante del IVTM','Tasa DGT (99,77 €)']
};

export const CHECK_UK = [
  'Mira el historial MOT en GOV.UK: fallos anteriores, avisos de óxido y kilometraje coherente.',
  'Pide el V5C original (anota el CO₂) y comprueba que está a nombre del vendedor.',
  'Contrata una comprobación de deudas, robo y siniestro total antes de pagar.',
  'Eleva el coche: bajos, estribos, largueros y suelo. Pide fotos a pie de coche si no vas tú.',
  'Pregunta al vendedor profesional si puede facturar sin IVA británico por exportación.',
  'Comprueba si hay COC o ficha técnica con homologación europea, y qué hay que adaptar al tráfico por la derecha.'
];
export const CHECK_DE = [
  'Pide el informe del TÜV y el historial de mantenimiento; comprueba el VIN y el kilometraje documentado.',
  'Comprueba que el coche tiene COC (o ficha reducida) y los documentos de matriculación alemanes en regla.',
  'Exige factura (concesionario) o contrato de compraventa completo, con VIN, precio, fecha y datos de ambas partes.',
  'Haz constar en el contrato que el coche no ha tenido accidentes (“Unfallfrei”).',
  'Contrata placas temporales con seguro para el viaje (unos 100 € por 30 días según Carwow).',
  'Si no lees alemán, traduce el contrato antes de firmar.',
  'Pregunta a tu gestor si hay ITP al comprar a un particular: las fuentes no coinciden.'
];

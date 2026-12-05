/**
 * Matrículas españolas: reconoce el formato y analiza los kilómetros de las ITV.
 * No hay un servicio público y gratuito con los datos del coche por matrícula: los
 * kilómetros salen del Informe completo de la DGT, que el usuario pide y nos copia aquí.
 */

const LETTERS = 'BCDFGHJKLMNPRSTVWXYZ'; // sin vocales, Ñ ni Q
export const PROVINCES = {
  A: 'Alicante', AB: 'Albacete', AL: 'Almería', AV: 'Ávila', B: 'Barcelona', BA: 'Badajoz', BI: 'Vizcaya', BU: 'Burgos', C: 'A Coruña',
  CA: 'Cádiz', CC: 'Cáceres', CE: 'Ceuta', CO: 'Córdoba', CR: 'Ciudad Real', CS: 'Castellón', CU: 'Cuenca', GC: 'Las Palmas', GE: 'Girona',
  GI: 'Girona', GR: 'Granada', GU: 'Guadalajara', H: 'Huelva', HU: 'Huesca', IB: 'Baleares', J: 'Jaén', L: 'Lleida', LE: 'León', LO: 'La Rioja',
  LU: 'Lugo', M: 'Madrid', MA: 'Málaga', ML: 'Melilla', MU: 'Murcia', NA: 'Navarra', O: 'Asturias', OR: 'Ourense', OU: 'Ourense', P: 'Palencia',
  PM: 'Baleares', PO: 'Pontevedra', S: 'Cantabria', SA: 'Salamanca', SE: 'Sevilla', SG: 'Segovia', SO: 'Soria', SS: 'Gipuzkoa', T: 'Tarragona',
  TE: 'Teruel', TF: 'Santa Cruz de Tenerife', TO: 'Toledo', V: 'Valencia', VA: 'Valladolid', VI: 'Álava', Z: 'Zaragoza', ZA: 'Zamora',
};

export const normEs = (s) => String(s || '').toUpperCase().replace(/[\s·.-]/g, '').replace(/^E(?=\d{4}[A-Z]{3}$)/, '');

/**
 * @returns {{ok:true, reg, display, kind:'modern'|'historic'|'provincial', province?, note} | {ok:false, error}}
 */
export function parseEsPlate(input) {
  const r = normEs(input);
  if (!r) return { ok: false, error: 'Escribe la matrícula.' };
  const lettersOk = (x) => [...x].every((c) => LETTERS.includes(c));
  let m = r.match(/^(\d{4})([A-Z]{3})$/);
  if (m) {
    if (!lettersOk(m[2])) return { ok: false, error: 'Las matrículas actuales no llevan vocales, Ñ ni Q en las letras. Revisa que esté bien escrita.' };
    return { ok: true, reg: r, display: m[1] + ' ' + m[2], kind: 'modern', note: 'Formato nacional, usado desde septiembre de 2000.' };
  }
  m = r.match(/^H(\d{4})([A-Z]{3})$/);
  if (m && lettersOk(m[2])) return { ok: true, reg: r, display: 'H ' + m[1] + ' ' + m[2], kind: 'historic', note: 'Matrícula de vehículo histórico.' };
  m = r.match(/^([A-Z]{1,2})(\d{1,6})([A-Z]{0,2})$/);
  if (m && PROVINCES[m[1]] && (m[3] ? m[2].length === 4 : true)) {
    return { ok: true, reg: r, display: m[1] + '-' + m[2] + (m[3] ? '-' + m[3] : ''), kind: 'provincial', province: PROVINCES[m[1]],
      note: 'Matrícula provincial: el coche se matriculó en ' + PROVINCES[m[1]] + ' antes de septiembre de 2000.' };
  }
  return { ok: false, error: 'No parece una matrícula española. Ejemplos: 1234 BCD, M-1234-AB o H 1234 BCD.' };
}

/**
 * Analiza las lecturas de kilómetros de las ITV (fecha + km), como las del Informe completo de la DGT.
 * Devuelve las lecturas de la más nueva a la más antigua (formato del gráfico) y los avisos.
 */
export function analyseKm(readings, today = new Date()) {
  const pts = readings.filter((x) => x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && Number.isFinite(x.km) && x.km >= 0)
    .map((x) => ({ date: x.date, km: Math.round(x.km) })).sort((a, b) => a.date.localeCompare(b.date));
  const flags = [];
  const fd = (d) => d.split('-').reverse().join('/');
  const yrs = (a, b) => (new Date(b) - new Date(a)) / (365.25 * 864e5);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (b.km + 500 < a.km) flags.push(['bad', 'Los kilómetros bajan', 'De ' + a.km.toLocaleString('es-ES') + ' km (' + fd(a.date) + ') a ' + b.km.toLocaleString('es-ES') + ' km (' + fd(b.date) + '). Puede ser un cuentakilómetros manipulado o cambiado: pide explicación y papeles.']);
    else if (yrs(a.date, b.date) > 2.5) flags.push(['mid', 'Hueco sin ITV', 'Pasaron ' + yrs(a.date, b.date).toFixed(1).replace('.', ',') + ' años entre ' + fd(a.date) + ' y ' + fd(b.date) + '. Pregunta si estuvo parado o de baja.']);
  }
  let kmYear = null;
  if (pts.length >= 2) {
    const span = yrs(pts[0].date, pts[pts.length - 1].date);
    if (span > 0.5) kmYear = Math.max(0, Math.round((pts[pts.length - 1].km - pts[0].km) / span / 100) * 100);
    if (kmYear != null && kmYear >= 0 && kmYear < 3000 && span > 2) flags.push(['mid', 'Muy pocos kilómetros al año', 'Unos ' + kmYear.toLocaleString('es-ES') + ' km/año. Puede ser real (coche de garaje), pero compruébalo con facturas de taller.']);
  }
  const last = pts[pts.length - 1];
  if (last && yrs(last.date, today) > 2.5) flags.push(['mid', 'Última lectura antigua', 'La última ITV con kilómetros es de ' + fd(last.date) + '. Lo que marque hoy no está comprobado.']);
  const level = flags.some((f) => f[0] === 'bad') ? 'bad' : flags.length ? 'mid' : 'ok';
  return { tests: pts.slice().reverse(), flags, level, kmYear, lastKm: last ? last.km : null, n: pts.length };
}

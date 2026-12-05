/** Calendario (.ics): días del viaje y recordatorios de trámites, para Google, Apple u Outlook. */
import { addDays, isoDate, fmtClock } from './engine/dates.js';

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => isoDate(d).replace(/-/g, '');
// RFC 5545: escapar \ ; , y saltos de línea, y plegar líneas largas a 75 octetos.
const escTxt = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line) {
  const out = [];
  let cur = '';
  for (const ch of line) {
    if (new TextEncoder().encode(cur + ch).length > 74) { out.push(cur); cur = ' ' + ch; } else cur += ch;
  }
  out.push(cur);
  return out.join('\r\n');
}

/** Hora local "flotante" (sin zona): el calendario la muestra tal cual, como la app. */
function dt(date, clock) {
  const c = fmtClock(clock).t.split(':');
  return ymd(date) + 'T' + pad(c[0]) + pad(c[1]) + '00';
}

/**
 * Crea el texto .ics a partir del resultado del motor (R) y el plan elegido (pl).
 * Incluye: un evento por día de viaje con sus paradas, la llegada y 4 recordatorios de trámites.
 */
export function buildIcs(R, pl, { now = new Date(), uidBase = 'manoderecha' } = {}) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const ev = [];
  const add = (o) => ev.push(o);
  const car = R.m.make + ' ' + R.m.name;

  // Agrupa la línea temporal del plan por día.
  const days = new Map();
  for (const e of pl.ev) {
    if (e.day == null) continue;
    if (!days.has(e.day)) days.set(e.day, []);
    days.get(e.day).push(e);
  }
  for (const [day, list] of days) {
    const date = addDays(R.d0, day);
    const lines = list.map((e) => (e.clock != null ? fmtClock(e.clock).t + ' · ' : '') + e.title + (e.text ? ': ' + e.text : ''));
    const first = list.find((e) => e.clock != null), last = [...list].reverse().find((e) => e.clock != null);
    const title = day === 0 ? 'Recoger el ' + car + ' en ' + R.orig.name : (list.some((e) => e.type === 'end') ? 'Llegada a ' + R.es.name + ' con el ' + car : 'Viaje con el ' + car + ' · día ' + day);
    const o = { uid: `${uidBase}-dia${day}`, summary: title, description: lines.join('\n') };
    if (first && last && last.clock > first.clock && fmtClock(first.clock).plus === fmtClock(last.clock).plus) {
      o.start = dt(addDays(date, fmtClock(first.clock).plus), first.clock);
      o.end = dt(addDays(date, fmtClock(last.clock).plus), (last.clockEnd ?? last.clock) + 0.25);
    } else { o.allDay = true; o.date = date; }
    add(o);
  }
  if (!days.size) add({ uid: `${uidBase}-entrega`, summary: 'Entrega prevista del ' + car + ' (transportista)', allDay: true, date: addDays(R.d0, 7), description: 'Fecha aproximada: confírmala con el transportista.' });

  // Recordatorios de trámites a partir de la llegada.
  const arrive = pl.arrive ? pl.arrive.date : addDays(R.d0, 7);
  const uk = R.co === 'uk';
  const tasks = [
    ...(uk ? [[-10, 'Cerrar agente de aduanas para el DUA', 'Desde Reino Unido hace falta la declaración de importación (DUA). Confirma con tu agente qué documentos necesita antes del viaje.']] : []),
    [-3, 'Revisar papeles antes de recoger el coche', uk ? 'V5C, factura, MOT, seguro temporal, pasaporte o DNI y carnet.' : 'Zulassungsbescheinigung I y II, factura, COC, seguro y matrícula de exportación.'],
    [2, 'Pedir cita de ITV de importación', 'Con la ficha técnica o el COC. La ITV comprueba que el coche cumple la homologación.'],
    [5, 'Presentar el modelo 576 (impuesto de matriculación)', 'Con el CO₂ del coche. Tu gestor puede hacerlo por ti.'],
    [12, 'Matricular el coche en la DGT', 'Tasa de matriculación, permiso de circulación y placas españolas.'],
  ];
  for (const [off, title, desc] of tasks) add({ uid: `${uidBase}-tramite${off}`, summary: title, allDay: true, date: addDays(arrive, off), description: desc + '\n\nRecordatorio sugerido por Mano Derecha: ajusta la fecha a tu caso.', alarm: true });

  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mano Derecha//Importar coche//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Importar ' + escTxt(car)];
  for (const e of ev) {
    L.push('BEGIN:VEVENT', 'UID:' + e.uid + '-' + ymd(R.d0) + '@manoderecha', 'DTSTAMP:' + stamp);
    if (e.allDay) L.push('DTSTART;VALUE=DATE:' + ymd(e.date), 'DTEND;VALUE=DATE:' + ymd(addDays(e.date, 1)));
    else L.push('DTSTART:' + e.start, 'DTEND:' + e.end);
    L.push('SUMMARY:' + escTxt(e.summary), 'DESCRIPTION:' + escTxt(e.description));
    if (e.alarm) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + escTxt(e.summary), 'TRIGGER:-PT15H', 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

/** Descarga un texto como archivo desde el navegador. */
export function downloadText(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

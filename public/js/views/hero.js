/**
 * Portada a pantalla completa con fotos de coches míticos (Wikimedia Commons, con crédito).
 * En Viaje es grande, con llamada a la acción; en las demás pestañas, una franja con el título.
 */
import { esc, $, photoUrl } from '../util.js';
import { CAR_IMAGES } from '../data/car-images.js';
import { MODELS } from '../data/models.js';

// Coches míticos para la portada, en este orden (los que tengan foto).
const ICONS = ['p911', 'etype', 'mgb', 'gtr', 'f430', 'supra', 'vantage', 'rx7', 'm3', 'defender', 'p991', 'alpinea110'];
const TAB = {
  viaje: { big: true, kicker: 'Reino Unido · Alemania → España', title: 'Importa', sub: 'Encuentra tu coche, calcula el viaje, los impuestos y los papeles al euro, y tráelo a casa.' },
  coches: { kicker: 'Fichas, fotos y precios', title: 'Coches', sub: 'Más de 170 modelos: qué revisar, cuánto cuestan y dónde encontrarlos.' },
  tramites: { kicker: 'Paso a paso', title: 'Trámites', sub: 'Del vendedor a la ITV española sin perderte.' },
  ayuda: { kicker: 'Dudas y estafas', title: 'Ayuda', sub: 'Respuestas rápidas y un asistente para lo demás.' },
  cuenta: { kicker: 'Tu garaje', title: 'Cuenta', sub: 'Tus cálculos, favoritos y avisos.' },
};
const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let timer = null, shown = 0;

function slides() {
  const name = Object.fromEntries(MODELS.map((m) => [m.id, m.make + ' ' + m.name]));
  return ICONS.filter((id) => CAR_IMAGES[id]).map((id) => ({ id, name: name[id], ...CAR_IMAGES[id] }));
}

export function renderHero(tab, compact = false) {
  const el = $('hero'); if (!el) return;
  let t = TAB[tab] || TAB.viaje; const list = slides();
  if (compact && t.big) t = { kicker: t.kicker, title: 'Tu viaje', sub: 'Ruta, costes y papeles de tu importación.' };
  clearInterval(timer);
  shown = tab === 'viaje' ? shown % Math.max(1, list.length) : (Object.keys(TAB).indexOf(tab) * 3) % Math.max(1, list.length);
  el.className = 'hero' + (t.big ? ' big' : '');
  el.innerHTML = '<div class="hslides" aria-hidden="true">' + list.map((s, i) => '<img src="' + esc(photoUrl(s.src, t.big ? 1920 : 1280)) + '" alt="" decoding="async"' + (i === shown ? ' class="on"' : ' loading="lazy"') + '>').join('') + '</div>' +
    '<div class="hshade"></div><div class="wrap hcontent"><p class="hkick">' + esc(t.kicker) + '</p><h1 class="htitle">' + esc(t.title) + '</h1><p class="hsub">' + esc(t.sub) + '</p>' +
    (t.big ? '<div class="hcta"><button type="button" class="btn" data-go="toplan"><span>Calcular mi viaje</span></button><button type="button" class="btn ghost light" data-tab="coches"><span>Ver coches</span></button></div>' : '') + '</div>' +
    (list.length ? '<p class="hcredit" id="hcredit"></p>' : '');
  credit(list);
  if (list.length > 1 && !reduce()) {
    timer = setInterval(() => {
      const imgs = el.querySelectorAll('.hslides img'); if (!imgs.length || document.hidden) return;
      imgs[shown]?.classList.remove('on'); shown = (shown + 1) % imgs.length; imgs[shown].removeAttribute('loading'); imgs[shown].classList.add('on'); credit(list);
    }, t.big ? 6500 : 9000);
  }
}

function credit(list) {
  const c = $('hcredit'), s = list[shown]; if (!c || !s) return;
  c.innerHTML = esc(s.name) + ' · Foto: ' + esc(s.author) + ' · <a href="' + esc(s.href) + '" target="_blank" rel="noopener noreferrer">' + esc(s.license) + '</a>';
}

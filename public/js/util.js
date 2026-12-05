/** Utilidades de interfaz: escapado, formato, iconos y logos. */
import { BRANDS } from './data/brands.js';
import { CAR_IMAGES } from './data/car-images.js';

export function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
export const $ = (id) => document.getElementById(id);

const fmtEUR = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export function eur(n) { return fmtEUR.format(Math.round(n)); }
export function eur2(n) { return n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 3, maximumFractionDigits: 3 }); }
export function n1(x) { return x.toFixed(1).replace('.', ','); }
export function fmtDateTime(s) {
  if (!s) return '';
  const d = new Date(String(s).replace(' ', 'T') + (String(s).includes('Z') || String(s).length <= 10 ? '' : 'Z'));
  return isNaN(d) ? s : d.toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export function fmtDate(s) {
  if (!s) return '';
  const d = new Date(String(s).slice(0, 10) + 'T12:00:00Z');
  return isNaN(d) ? s : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

const ICONS = {
  flag: '<path d="M5 21V4M5 4h12l-2.5 4 2.5 4H5"/>',
  fuel: '<path d="M4 21V5a1 1 0 011-1h7a1 1 0 011 1v16M3 21h11M13 9h2.5a1.5 1.5 0 011.5 1.5V16a1.5 1.5 0 003 0V8l-3-3"/><path d="M6.5 8h4"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  cup: '<path d="M5 8h11v6a5 5 0 01-5 5H10a5 5 0 01-5-5zM16 9h2a2 2 0 010 5h-2M8 3v2M12 3v2"/>',
  bed: '<path d="M3 19v-9M3 15h18v4M21 15v-2.5A3 3 0 0018 9.5h-7V15"/><circle cx="7" cy="12" r="1.6"/>',
  tunnel: '<path d="M3 20v-8a9 9 0 0118 0v8M3 20h18M8 20v-6a4 4 0 018 0v6"/>',
  ship: '<path d="M3 15l2 5h14l2-5zM6 15v-5h12v5M12 10V5h3"/>',
  plane: '<path d="M21 4L3 11l6 2.5L11.5 20z"/><path d="M9 13.5L21 4"/>',
  car: '<path d="M3 16v-3.5L5.5 7h13l2.5 5.5V16zM3 16v2.5M21 16v2.5"/><circle cx="7.5" cy="14.5" r="1.4"/><circle cx="16.5" cy="14.5" r="1.4"/>',
  arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
  truck: '<path d="M2 16V7h11v9M13 10h4l3 3v3h-7M2 16h2"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  pin: '<path d="M12 21s-6-5.5-6-11a6 6 0 0112 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/>',
  save: '<path d="M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
  print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/>',
  cal: '<path d="M4 6h16v15H4zM4 10h16M8 3v5M16 3v5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
  scale: '<path d="M12 3v18M5 21h14M4 8h16M7 8l-3 7h6zM17 8l-3 7h6z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0"/>',
  wifi: '<path d="M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0"/><circle cx="12" cy="19.5" r="1"/>',
};
export function ic(n, s = 22, fill = false) {
  return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
}
export const EVICON = { flight: 'plane', start: 'car', fuel: 'fuel', rest: 'cup', hotel: 'bed', cross: 'tunnel', border: 'flag', end: 'flag', ship: 'ship', carrier: 'truck' };

/* ---------- logos de marca ---------- */
/** Logo de la marca sobre una placa clara (se lee igual en tema claro y oscuro). */
export function brandLogo(make, size = 32, cls = '') {
  const b = BRANDS[make];
  const label = esc(make);
  if (!b) return '<span class="blogo mono ' + cls + '" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="' + label + '">' + esc(make.slice(0, 2).toUpperCase()) + '</span>';
  if (b.mono) {
    return '<span class="blogo ' + cls + '" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="' + label + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="' + b.hex + '"/>' +
      '<text x="12" y="12" dy=".36em" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="800" font-style="italic" font-size="' + (b.mono.length > 1 ? 10 : 13) + '" fill="#fff">' + esc(b.mono) + '</text></svg></span>';
  }
  return '<span class="blogo ' + cls + '" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="' + label + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="' + b.hex + '" d="' + b.d + '"/></svg></span>';
}

/** Miniatura de Wikimedia del ancho pedido (tamaños estándar: 330, 500, 960, 1280, 1920). */
export const photoUrl = (src, w) => String(src).replace(/\/(\d+)px-([^/]+)$/, '/' + w + 'px-$2');

/** Miniatura para las tarjetas de modelo: foto con el logo encima, o el logo si no hay foto. */
export function carThumb(m) {
  const p = CAR_IMAGES[m.id];
  return '<span class="mphoto' + (p ? '' : ' nophoto') + '">' + (p ? '<img class="carimg" src="' + esc(photoUrl(p.src, 500)) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '') + brandLogo(m.make, p ? 30 : 56) + '</span>';
}

/**
 * Foto de referencia del modelo (Wikimedia Commons) con su crédito, o un panel con el logo si no hay foto.
 * Si la imagen no carga (sin conexión), app.js cambia la figura al panel con el logo.
 */
export function carPhoto(m, cls = '') {
  const p = CAR_IMAGES[m.id];
  const fallback = '<div class="cfall">' + brandLogo(m.make, 88) + '</div>';
  if (!p) return '<figure class="carphoto nophoto ' + cls + '">' + fallback + '</figure>';
  const credit = 'Foto: ' + esc(p.author) + ' · <a href="' + esc(p.href) + '" target="_blank" rel="noopener noreferrer">' + esc(p.license || 'Wikimedia Commons') + '</a>';
  return '<figure class="carphoto ' + cls + '">' + fallback + '<img class="carimg" src="' + esc(photoUrl(p.src, cls === 'big' ? 1280 : 960)) + '" alt="' + esc(m.make + ' ' + m.name) + '" width="' + (p.w || 960) + '" height="' + (p.h || 540) + '" decoding="async" referrerpolicy="no-referrer">' +
    '<figcaption>' + credit + '</figcaption></figure>';
}

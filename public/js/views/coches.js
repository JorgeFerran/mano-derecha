/** Pestaña Coches: fichas de modelos con favoritos. */
import { state } from '../state.js';
import { esc, $, ic } from '../util.js';
import { MODELS, CATS, ORIGIN_NAME } from '../data/models.js';
import { CHECK_UK, CHECK_DE } from '../data/guide.js';
import { findModel, findVariant, energyType } from '../engine/plan.js';
import { thisYear } from '../engine/dates.js';

const FUEL_NAME = { gas: 'Gasolina', dsl: 'Diésel', ev: 'Eléctrico' };

export function renderCoches() {
  const q = state.q.trim().toLowerCase();
  const fav = new Set(state.favorites);
  const list = MODELS.filter((m) => (!q || (m.make + ' ' + m.name).toLowerCase().includes(q)) && (!state.onlyFavs || fav.has(m.id)));
  const m = findModel(state.modelId), v = findVariant(m, state.variantId), rl = ['', 'Bajo', 'Medio', 'Alto'][m.rust];
  const chk = state.country === 'uk' ? CHECK_UK : CHECK_DE;
  const isFav = fav.has(m.id);
  let h = '<div><h1 class="title d">Elige tu <em>coche</em></h1><p class="lead">' + MODELS.length + ' modelos con ficha rápida: qué revisar, riesgo de óxido y datos clave.</p></div>';
  h += '<div class="row"><div class="searchrow" style="flex:1"><label class="hint" for="q">Buscar</label><input type="search" id="q" placeholder="Marca o modelo: Mazda, Golf, Tesla…" value="' + esc(state.q) + '"></div>' +
    (state.user ? '<button type="button" class="chip" data-go="onlyfavs" aria-pressed="' + state.onlyFavs + '">' + ic('star', 14, state.onlyFavs) + ' Solo favoritos (' + state.favorites.length + ')</button>' : '') + '</div>';
  h += '<div class="models">' + (list.length ? list.map((x) => '<button type="button" class="mcard" data-model="' + x.id + '" aria-pressed="' + (x.id === state.modelId) + '"><span class="make">' + esc(x.make) + (fav.has(x.id) ? ' <span class="favdot" aria-label="Favorito">★</span>' : '') + '</span><span class="name">' + esc(x.name) + '</span><span class="small muted num">' + esc(x.span) + '</span></button>').join('') :
    '<div class="empty" style="grid-column:1/-1">' + (state.onlyFavs ? 'Aún no tienes favoritos. Marca la estrella en la ficha de un coche.' : 'No tenemos “' + esc(state.q) + '” todavía.') + '</div>') + '</div>';
  const favBtn = state.user ? '<button type="button" class="btn ghost" data-go="fav" aria-pressed="' + isFav + '"><span>' + ic('star', 18, isFav) + (isFav ? ' En favoritos' : ' Añadir a favoritos') + '</span></button>' :
    '<button type="button" class="lnkbtn" data-tab="cuenta">Inicia sesión para guardar favoritos</button>';
  h += '<div class="card"><div class="dhead"><div><p class="muted small d" style="font-style:italic">' + esc(m.make) + '</p><h2 class="d" style="font-size:2.4rem">' + esc(m.name) + '</h2><p class="muted" style="margin-top:6px;max-width:60ch">' + esc(m.blurb) + '</p></div>' +
    '<div style="display:grid;gap:10px;justify-items:start"><div class="gauge r' + m.rust + '"><span class="small"><b>Riesgo de óxido: ' + rl + '</b></span><span class="seg">' + [1, 2, 3].map((i) => '<i class="' + (i <= m.rust ? 'on' : '') + '"></i>').join('') + '</span></div>' + favBtn + '</div></div>' +
    '<div class="row" role="group" aria-label="Versión">' + m.variants.map((x) => '<button type="button" class="chip" data-variant="' + x.id + '" aria-pressed="' + (x.id === v.id) + '">' + esc(x.label) + '</button>').join('') + '</div>' +
    '<div class="specs"><div class="spec"><div class="k">Años</div><div class="v num">' + v.y[0] + '–' + (v.y[1] >= thisYear() ? 'hoy' : v.y[1]) + '</div></div><div class="spec"><div class="k">Motor</div><div class="v">' + esc(v.engine) + '</div></div><div class="spec"><div class="k">Energía</div><div class="v">' + FUEL_NAME[energyType(v)] + '</div></div><div class="spec"><div class="k">Potencia</div><div class="v num">' + esc(v.hp) + '</div></div><div class="spec"><div class="k">CO₂ ' + (v.co2approx ? 'aprox.' : '') + '</div><div class="v num">' + v.co2 + ' g/km</div></div><div class="spec"><div class="k">Norma</div><div class="v">' + esc(v.euro) + '</div></div><div class="spec"><div class="k">Origen</div><div class="v">' + (ORIGIN_NAME[m.origin] || m.origin) + '</div></div></div>' +
    '<div class="cols"><div><h3 class="d" style="font-size:1.4rem;margin-bottom:8px">Puntos a revisar</h3><ul class="issues">' + v.issues.map((it) => '<li><span class="cat ' + it[0] + '">' + CATS[it[0]] + '</span><span>' + esc(it[1]) + '</span></li>').join('') + '</ul>' +
    '<p class="unverified" style="margin-top:12px">Orientativo: recopilado de fallos conocidos del modelo, no cruzado con estadísticas de ITV británica (DVSA). Úsalo para preguntar y revisar, no como diagnóstico.</p></div>' +
    '<div><h3 class="d" style="font-size:1.4rem;margin-bottom:8px">Antes de comprar en ' + (state.country === 'uk' ? 'UK' : 'Alemania') + '</h3><ul class="check">' + chk.map((c) => '<li><span>' + esc(c) + (c.includes('MOT') ? ' <a href="https://www.gov.uk/check-mot-history" target="_blank" rel="noopener">Abrir</a>' : '') + '</span></li>').join('') + '</ul></div></div>' +
    '<div><button type="button" class="btn" data-go="usecar"><span>Calcular el viaje con este coche ' + ic('arrow', 18) + '</span></button></div></div>';
  $('v-coches').innerHTML = h;
  if (state.qFocus) { const qi = $('q'); if (qi) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); } state.qFocus = false; }
}

/** Pestaña Trámites: guía por fases con progreso (local y en la cuenta). */
import { state } from '../state.js';
import { esc, $, ic } from '../util.js';
import { PHASES, GUIDE, DOCS } from '../data/guide.js';

const countPhase = (c, p) => { let d = 0; GUIDE[c][p].forEach((x, i) => { if (state.checks[c + '-' + p + '-' + i]) d++; }); return d; };
export function guideCount(c) { return PHASES.reduce((n, p) => n + GUIDE[c][p[0]].length, 0); }
export function guideDone(c) { return PHASES.reduce((n, p) => n + countPhase(c, p[0]), 0); }

export function renderTramites() {
  const c = state.trCountry, uk = c === 'uk', ph = state.phase || 'before';
  let h = '<div><h1 class="title d">Papeles y <em>trámites</em></h1><p class="lead">Lo que tienes que hacer antes, durante y después de comprar. Marca lo que vayas haciendo' + (state.user ? ': se guarda en tu cuenta.' : '.') + '</p></div>';
  h += '<div class="tiles" role="group"><button type="button" class="tile" data-set="trCountry" data-val="uk" aria-pressed="' + uk + '"><b>Desde Reino Unido</b><span>Fuera de la UE: aduana y homologación.</span></button><button type="button" class="tile" data-set="trCountry" data-val="de" aria-pressed="' + !uk + '"><b>Desde Alemania</b><span>Dentro de la UE: menos pasos.</span></button></div>';
  h += '<div><div class="lapinfo"><span id="gtxt">' + guideDone(c) + ' de ' + guideCount(c) + ' hechos</span><span>Tu progreso</span></div><div class="lap" aria-hidden="true" id="gbar">' + PHASES.map((p) => {
    const n = GUIDE[c][p[0]].length, d = countPhase(c, p[0]);
    return '<i class="' + (d === n ? 'on' : (d > 0 ? 'cur' : '')) + '"></i>';
  }).join('') + '</div></div>';
  h += '<div class="row" role="group" aria-label="Fase">' + PHASES.map((p, i) => '<button type="button" class="chip" data-phase="' + p[0] + '" aria-pressed="' + (p[0] === ph) + '"><small>' + (i + 1) + '</small>' + p[1] + ' <small>' + countPhase(c, p[0]) + '/' + GUIDE[c][p[0]].length + '</small></button>').join('') + '</div>';
  h += '<ul class="gl">' + GUIDE[c][ph].map((x, i) => {
    const id = c + '-' + ph + '-' + i;
    return '<li><label><input type="checkbox" data-chk="' + id + '"' + (state.checks[id] ? ' checked' : '') + '><span><b>' + esc(x[0]) + '</b><span class="muted">' + esc(x[1]) + '</span></span></label></li>';
  }).join('') + '</ul>';
  const pi = PHASES.findIndex((p) => p[0] === ph);
  h += '<div class="wnav"><span>' + (pi > 0 ? '<button type="button" class="btn ghost" data-phase="' + PHASES[pi - 1][0] + '"><span>' + esc(PHASES[pi - 1][1]) + '</span></button>' : '') + '</span><span>' +
    (pi < PHASES.length - 1 ? '<button type="button" class="btn" data-phase="' + PHASES[pi + 1][0] + '"><span>' + esc(PHASES[pi + 1][1]) + ' ' + ic('arrow', 18) + '</span></button>' : '<button type="button" class="btn yellow" data-tab="ayuda"><span>Ir a Ayuda ' + ic('arrow', 18) + '</span></button>') + '</span></div>';
  h += '<div class="sec"><h3 class="d">Tu carpeta de documentos</h3><div class="card"><p class="muted small">Todo lo que acabarás reuniendo. Lleva copias de todo.</p><div class="chips">' + DOCS[c].map((x) => '<span class="plate">' + esc(x) + '</span>').join('') + '</div></div></div>';
  h += '<div class="sec"><h3 class="d">Impuestos en 30 segundos</h3><div class="twocol">' +
    (uk ? '<div class="opt"><b class="d" style="font-size:1.3rem">Arancel 10 %</b><span class="muted small">Sobre el precio más el transporte hasta la frontera de la UE. 0 % con prueba de origen UK/UE.</span></div><div class="opt"><b class="d" style="font-size:1.3rem">IVA 21 %</b><span class="muted small">Sobre el valor en aduana más el arancel.</span></div>' :
      '<div class="opt"><b class="d" style="font-size:1.3rem">Sin arancel ni IVA</b><span class="muted small">Un coche usado de la UE no los paga al traerlo (si tiene más de 6 meses y 6.000 km). Posible ITP si compras a un particular.</span></div>') +
    '<div class="opt"><b class="d" style="font-size:1.3rem">Matriculación por CO₂</b><span class="muted small">0 % hasta 120 g/km · 4,75 % hasta 159 · 9,75 % hasta 199 · 14,75 % desde 200. Varias comunidades los suben.</span></div></div></div>';
  $('v-tramites').innerHTML = h;
}

export function refreshProgress() {
  const c = state.trCountry, t = $('gtxt');
  if (t) t.textContent = guideDone(c) + ' de ' + guideCount(c) + ' hechos';
  const bar = $('gbar');
  if (bar) PHASES.forEach((p, i) => { const n = GUIDE[c][p[0]].length, d = countPhase(c, p[0]); bar.children[i].className = d === n ? 'on' : (d > 0 ? 'cur' : ''); });
  document.querySelectorAll('[data-phase].chip').forEach((ch) => {
    const p = ch.getAttribute('data-phase'), s = ch.querySelectorAll('small');
    if (s[1]) s[1].textContent = countPhase(c, p) + '/' + GUIDE[c][p].length;
  });
}

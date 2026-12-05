/** Pestaña Ayuda: asistente, preguntas frecuentes, estafas, glosario y fuentes. */
import { state } from '../state.js';
import { esc, $, ic } from '../util.js';
import { FAQ, SCAMS, PROS, GLOSS, SOURCES } from '../data/help.js';

export function renderAyuda() {
  const cats = ['Todas'].concat([...new Set(FAQ.map((x) => x[0]))]);
  let h = '<div><h1 class="title d">Preguntas y <em>soporte</em></h1><p class="lead">Respuestas rápidas sobre papeles, dinero, el coche y el viaje.</p></div>';
  h += '<div class="sec" id="ask-box">' + askBox() + '</div>';
  h += '<div class="sec"><h3 class="d">Preguntas frecuentes</h3><div class="field"><label for="faq-q">Buscar en las preguntas</label><input type="search" id="faq-q" placeholder="Ej.: COC, IVA, volante a la derecha…"></div>' +
    '<div class="row" role="group" aria-label="Categorías">' + cats.map((c) => '<button type="button" class="chip" data-faqcat="' + c + '" aria-pressed="' + (c === state.faqCat) + '">' + c + '</button>').join('') + '</div>' +
    '<div id="faq-list" style="display:grid;gap:8px">' + FAQ.map((x) => '<details class="fold faq" data-cat="' + x[0] + '" data-text="' + esc((x[1] + ' ' + x[2]).toLowerCase()) + '"><summary>' + esc(x[1]) + '<span class="sm">' + x[0] + '</span></summary><div class="in"><p>' + esc(x[2]) + '</p></div></details>').join('') + '</div>' +
    '<div class="empty" id="faq-empty" hidden>No he encontrado esa pregunta. Prueba con otra palabra.</div></div>';
  h += '<div class="sec"><h3 class="d">Señales de estafa</h3><div class="card"><ul class="issues">' + SCAMS.map((s) => '<li><span class="cat ox">Alerta</span><span>' + esc(s) + '</span></li>').join('') + '</ul></div></div>';
  h += '<div class="sec"><h3 class="d">A quién llamar</h3><div class="plans" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">' + PROS.map((p) => '<div class="opt"><b class="d" style="font-size:1.3rem">' + esc(p[0]) + '</b><span class="muted small">' + esc(p[1]) + '</span><span class="tagb" style="margin-top:4px">' + esc(p[2]) + '</span></div>').join('') + '</div></div>';
  h += '<details class="fold"><summary>Glosario<span class="sm">' + GLOSS.length + ' términos</span></summary><div class="in"><dl class="gloss">' + GLOSS.map((g) => '<div><dt>' + esc(g[0]) + '</dt><dd>' + esc(g[1]) + '</dd></div>').join('') + '</dl></div></details>';
  h += '<footer class="src"><h3 class="d" style="font-size:1.3rem;color:var(--ink)">Fuentes</h3><ul class="small">' + SOURCES.map((s) => '<li><a href="' + s[0] + '" target="_blank" rel="noopener">' + esc(s[1]) + '</a></li>').join('') + '</ul><p class="small" style="margin-top:12px">Orientativo. Antes de comprar, confirma impuestos, homologación y aduana con un gestor administrativo o un agente de aduanas.</p></footer>';
  $('v-ayuda').innerHTML = h;
  filterFaq();
}

export function filterFaq() {
  const q = ($('faq-q')?.value || '').trim().toLowerCase(), cat = state.faqCat || 'Todas';
  const re = new RegExp('(^|[^a-záéíóúñü0-9])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-záéíóúñü0-9]|$)');
  let n = 0;
  document.querySelectorAll('#faq-list .faq').forEach((d) => {
    const tx = d.getAttribute('data-text'), hit = !q || (q.length <= 3 ? re.test(tx) : tx.includes(q));
    const ok = (cat === 'Todas' || d.getAttribute('data-cat') === cat) && hit;
    d.hidden = !ok; if (ok) n++;
  });
  const em = $('faq-empty'); if (em) em.hidden = n > 0;
}

/* ---------- asistente ---------- */
const SUGGEST = ['¿Qué papeles necesito para matricular un coche de Reino Unido?', '¿Me compensa ir conduciendo o pagar un transportista?', '¿Cómo sé si mi coche se puede homologar en España?'];

/** Texto de la respuesta con un formato mínimo y seguro: párrafos, listas y negritas. */
export function formatAnswer(t) {
  const blocks = String(t).trim().split(/\n{2,}/);
  const bullet = /^\s*([-*•]|\d+[.)])\s+/;
  return blocks.map((b) => {
    const lines = b.split('\n');
    const inline = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    if (lines.every((l) => bullet.test(l))) return '<ul>' + lines.map((l) => '<li>' + inline(l.replace(bullet, '')) + '</li>').join('') + '</ul>';
    return '<p>' + lines.map(inline).join('<br>') + '</p>';
  }).join('');
}

function askBox() {
  let h = '<h3 class="d">' + ic('chat', 22) + ' Pregunta lo que quieras</h3><div class="card ask">';
  if (!state.user) return h + '<p>Un asistente con IA que conoce la importación desde Reino Unido y Alemania y puede usar tu cálculo para responderte. <button type="button" class="lnkbtn" data-tab="cuenta">Entra o crea una cuenta</button> para usarlo (es gratis).</p></div>';
  const dis = state.aBusy ? ' disabled' : '';
  h += '<form data-form="ask" novalidate style="display:grid;gap:10px"><div class="field"><label for="ask-q">Tu pregunta</label><textarea id="ask-q" name="q" rows="3" maxlength="1500" placeholder="Ej.: ¿Qué pasa si el coche no tiene COC?">' + esc(state.aQ) + '</textarea></div>' +
    '<div class="row" style="justify-content:space-between"><div class="checkrow"><input type="checkbox" id="ask-ctx"' + (state.aUseCalc ? ' checked' : '') + '><label for="ask-ctx">Usar mi cálculo actual (coche, ruta y costes)</label></div>' +
    '<button type="submit" class="btn"' + dis + '><span>' + (state.aBusy ? 'Pensando…' : 'Preguntar') + '</span></button></div></form>' +
    (!state.aAnswer && !state.aBusy ? '<div class="row">' + SUGGEST.map((q) => '<button type="button" class="chip" data-ask="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>' : '') +
    (state.aErr ? '<div class="warn bad" role="alert"><b>No se pudo</b><span>' + esc(state.aErr) + '</span></div>' : '') +
    (state.aBusy ? '<p class="muted" role="status">Buscando la mejor respuesta…</p>' : '') +
    (state.aAnswer ? '<div class="answer" role="status">' + formatAnswer(state.aAnswer) + '<p class="hint">Respuesta generada con IA: orientativa, confírmala con un gestor antes de decidir.' + (state.aRemaining != null ? ' Te quedan ' + state.aRemaining + ' preguntas hoy.' : '') + '</p></div>' : '');
  return h + '</div>';
}
export function renderAsk() { const b = $('ask-box'); if (b) b.innerHTML = askBox(); }

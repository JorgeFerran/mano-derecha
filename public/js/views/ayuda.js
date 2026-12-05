/** Pestaña Ayuda: preguntas frecuentes, estafas, glosario y fuentes. */
import { state } from '../state.js';
import { esc, $ } from '../util.js';
import { FAQ, SCAMS, PROS, GLOSS, SOURCES } from '../data/help.js';

export function renderAyuda() {
  const cats = ['Todas'].concat([...new Set(FAQ.map((x) => x[0]))]);
  let h = '<div><h1 class="title d">Preguntas y <em>soporte</em></h1><p class="lead">Respuestas rápidas sobre papeles, dinero, el coche y el viaje.</p></div>';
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

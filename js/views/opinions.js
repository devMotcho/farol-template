// Avaliações e perguntas de um prestador, numa só secção da ficha.
import { config } from '../config.js';
import { hasExamples, signedAs, threadOf } from '../core/reviews.js';
import { esc } from '../core/dom.js';
import { supportLink } from '../wiring.js';
import { recall, remember } from '../../components/page-transition/page-transition.js';
import { rating } from '../../components/rating/rating.js';
import { segmented } from '../../components/segmented/segmented.js';
const QUESTIONS = {
  list: 'Perguntas', write: 'Fazer pergunta', resume: 'Continuar pergunta', change: 'Editar pergunta', publish: 'Publicar pergunta',
  label: 'A sua pergunta', example: 'Ex.: Também atendem ao sábado?', mine: 'A sua pergunta', removed: 'Pergunta apagada.', published: 'Pergunta publicada',
  emptyTitle: 'Ainda não há perguntas', emptyText: 'Tem uma dúvida que também pode ajudar outras pessoas? Escreva-a aqui.', loading: 'A carregar perguntas…', failed: 'Não foi possível carregar as perguntas', more: 'Mostrar mais perguntas',
};
/** Marca que acompanha a vida da ficha. Ao sair da página, desliga o que estava a ouvir: senão, cada ficha aberta ficava em memória. */
customElements.define('live-part', class extends HTMLElement {
  /** start() liga e devolve a função que desliga. Define-se antes de juntar o elemento à página. */
  connectedCallback() { this.stop ??= this.start(); }
  disconnectedCallback() { this.stop?.(); this.stop = null; }
});
const TABS = [['reviews', 'Avaliações'], ['questions', 'Perguntas']];
export function opinions(l) {
  const { example, checks } = config.reviews, chosen = recall().opinioes === 'questions' ? 'questions' : 'reviews';
  const note = [hasExamples(l.id) && example, checks].filter(Boolean).join(' ');
  return `<section class="ficha-parte ficha-opinioes"><h2 tabindex="-1">Opiniões</h2><div>${segmented({ name: 'opinioes', legend: 'Ver', options: TABS, value: chosen })}${note ? `<p class="nota ficha-opinioes-nota">${esc(note)}</p>` : ''}
    ${TABS.map(([id]) => `<div data-opinioes="${id}"${id === chosen ? '' : ' hidden'}></div>`).join('')}</div></section>`;
}
/** Liga a secção e a média no topo da ficha. */
export function startOpinions(page, l) {
  const part = page.querySelector('.ficha-opinioes'), top = page.querySelector('.ficha-nota');
  const reviews = threadOf('reviews', l.id), questions = threadOf('questions', l.id);
  const options = { verified: config.reviews.verified, help: supportLink(), name: signedAs };
  const put = (id, tag, props) => part.querySelector(`[data-opinioes=${id}]`).append(Object.assign(document.createElement(tag), props));
  put('reviews', 'review-thread', { session: reviews, options });
  put('questions', 'comment-thread', { session: questions, options: { ...options, texts: QUESTIONS } });
  const show = (chosen) => {
    for (const box of part.querySelectorAll('[data-opinioes]')) box.hidden = box.dataset.opinioes !== chosen;
    remember({ opinioes: chosen });
  };
  part.querySelector('.segmentos').addEventListener('change', (e) => show(e.target.value));
  top.addEventListener('click', () => {
    part.querySelector('[value=reviews]').checked = true;
    show('reviews');
    part.scrollIntoView({ block: 'start', behavior: 'instant' });
    part.querySelector('h2').focus({ preventScroll: true });
  });
  let drawn = '';
  const refresh = () => {
    const { summary } = reviews, html = summary.count ? `<button type="button">${rating(summary)}</button>` : '';
    top.hidden = !html;
    if (drawn !== html) top.innerHTML = drawn = html;
    for (const [i, n] of [reviews.count, questions.count].entries()) part.querySelectorAll('.segmentos span')[i].textContent = n ? `${TABS[i][1]} (${n})` : TABS[i][1];
  };
  const life = document.createElement('live-part');
  life.hidden = true;
  life.start = () => { const stops = [reviews.subscribe(refresh), questions.subscribe(refresh)]; refresh(); return () => stops.forEach((stop) => stop()); };
  part.append(life);
}

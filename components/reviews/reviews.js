import '../comments/comments.js';
import { countText, decimal, grade, ratingInput, ratingText, stars } from '../rating/rating.js';
const TEXTS = {
  list: 'Avaliações', write: 'Escrever avaliação', resume: 'Continuar avaliação', change: 'Editar avaliação', publish: 'Publicar avaliação',
  label: 'Como correu?', example: 'Ex.: Chegou à hora e explicou o que ia fazer', mine: 'A sua avaliação', removed: 'Avaliação apagada.', published: 'Avaliação publicada',
  emptyTitle: 'Ainda não há avaliações', emptyText: 'Já recorreu a este serviço? A sua opinião ajuda quem vem a seguir.', loading: 'A carregar avaliações…', failed: 'Não foi possível carregar as avaliações', more: 'Mostrar mais avaliações',
};
const levelName = (n) => `${n} ${n === 1 ? 'estrela' : 'estrelas'}`;
/** Média e quantas há em cada nota. chosen: nota que está a filtrar a lista. */
export function reviewSummary({ count, average, levels }, chosen = 0) {
  if (!count) return '';
  return `<div class="avaliacoes-media"><p><strong aria-hidden="true">${decimal(average)}</strong><span class="so-leitor">${ratingText({ average, count })}</span></p>${stars(average)}<p aria-hidden="true">${countText(count)}</p></div>
    <ul class="avaliacoes-niveis" aria-label="Avaliações por nota. Escolha uma para ver só essas.">${[5, 4, 3, 2, 1].map((n) => {
    const many = levels[n - 1];
    return `<li><button type="button" data-nota="${n}" aria-pressed="${chosen === n}"${many ? '' : ' aria-disabled="true"'}><span>${levelName(n)}<span class="so-leitor">, </span></span><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect class="nivel-fundo" width="100" height="8"/><rect class="nivel-valor" width="${((many / count) * 100).toFixed(1)}" height="8"/></svg><span>${many}<span class="so-leitor"> ${many === 1 ? 'avaliação' : 'avaliações'}</span></span></button></li>`;
  }).join('')}</ul>`;
}
customElements.define('review-thread', class extends HTMLElement {
  /** De createThread({ rated: true }), definida antes de juntar o elemento à página, tal como options. */
  session = null;
  /** As mesmas de <comment-thread>, menos fields e badge. */
  options = {};
  connectedCallback() {
    this.level = 0;
    this.innerHTML = '<div class="avaliacoes-resumo"></div>';
    this.thread = Object.assign(document.createElement('comment-thread'), { session: this.session, options: {
      textRequired: false, ...this.options, texts: { ...TEXTS, ...this.options.texts },
      fields: [{ spec: { name: 'rating', label: 'A sua nota', type: 'choice', required: true, missing: 'Escolha uma nota, de 1 a 5 estrelas.' }, draw: (value, id) => ratingInput({ name: 'rating', label: 'A sua nota', value, id }) }],
      badge: (e) => (e.rating ? grade(e.rating) : ''),
    } });
    this.append(this.thread);
    this.leave = this.session.subscribe(() => this.draw());
    this.onclick = (e) => {
      const button = e.target.closest('[data-nota]');
      if (button && button.getAttribute('aria-disabled') !== 'true') this.show(Number(button.dataset.nota) === this.level ? 0 : Number(button.dataset.nota));
    };
    this.draw();
  }
  disconnectedCallback() { this.leave?.(); }
  /** Mostra só as avaliações com esta nota. 0 mostra todas. */
  show(level) {
    this.level = level;
    this.draw();
    const line = () => `${countText(this.session.summary.levels[level - 1])} com ${levelName(level)}.`;
    this.thread.filter = level ? { keep: (e) => e.rating === level, get text() { return line(); }, clear: () => this.show(0) } : null;
  }
  draw() {
    const box = this.firstElementChild, html = this.session.state === 'pronto' ? reviewSummary(this.session.summary, this.level) : '';
    if (this.html === html) return;
    const on = box.contains(document.activeElement) ? document.activeElement.dataset.nota : '';
    box.innerHTML = this.html = html;
    if (on) box.querySelector(`[data-nota="${on}"]`)?.focus({ preventScroll: true });
  }
});

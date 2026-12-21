import { announce, esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { rating } from '../rating/rating.js';
import { statusTag } from '../tag/tag.js';
/** price: { before?, value }, por exemplo “desde” e “35 €”. Sem preço, não mostra nada. */
export const priceTag = (price) => (price ? `<p class="preco">${price.before ? `${esc(price.before)} ` : ''}<strong>${esc(price.value)}</strong></p>` : '');
/** Liga um botão de guardar. save: { name, active, toggle, link? }. link, { label, href }, aparece no aviso depois de guardar. toggle() troca e devolve { active, persisted }; persisted é falso se não ficou gravado. */
export function bindSave(button, { id, name, active: saved, toggle, link }) {
  button.setAttribute('aria-pressed', !!saved);
  if (id) button.dataset.guarda = id; // Para acertar todos os botões do mesmo registo, com markSaved().
  button.onclick = () => {
    const { active, persisted } = toggle();
    button.setAttribute('aria-pressed', active);
    announce((active ? `${name} guardado` : `${name} removido dos guardados`) + (persisted ? '' : ' só até fechar a página'), active ? link : null);
  };
}
/** Acerta os botões de guardar que estão na página, por exemplo depois de uma mudança noutro separador do navegador. */
export function markSaved(ids) {
  for (const button of document.querySelectorAll('[data-guarda]')) button.setAttribute('aria-pressed', ids.includes(button.dataset.guarda));
}
/**
 * HTML do cartão. Omite o que não existe. O nome é a ligação; em CSS estende-se ao cartão todo.
 * listing: { id, name, href, summary?, image?, detail?: { icon, text }, status?: { open, text }, reviews?: { average, count }, price?, action?: { label, href, hint? }, save? }.
 * image é HTML de confiança, por exemplo uma ilustração.
 */
export function cardHtml({ name, href, summary, image, detail, status, price, action, save, reviews }) {
  const state = status ? statusTag(status) : '';
  return `<article class="servico"><div class="servico-imagem">${image ?? ''}</div>
      <div class="servico-corpo"><h3><a href="${esc(href)}">${esc(name)}</a></h3>${summary ? `<p class="servico-resumo">${esc(summary)}</p>` : ''}
        ${detail?.text ? `<p class="servico-local">${icon(detail.icon)}<span>${esc(detail.text)}</span></p>` : ''}${state ? `<p class="servico-estado">${state}</p>` : ''}${reviews?.count ? `<p class="servico-nota">${rating(reviews)}</p>` : ''}</div>
      <div class="servico-lado">${priceTag(price)}${action ? `<a class="botao botao-contorno" href="${esc(action.href)}" aria-label="${esc(action.hint ?? `${action.label}: ${name}`)}">${esc(action.label)}</a>` : ''}</div>
      ${save ? `<button type="button" class="botao-icone guardar" aria-label="Guardar ${esc(name)}">${icon('guardar')}</button>` : ''}</article>`;
}
customElements.define('listing-card', class extends HTMLElement {
  set listing(l) {
    this.dataset.id = l.id; // Para as páginas reencontrarem o cartão, por exemplo ao repor o foco.
    this.innerHTML = cardHtml(l);
    if (l.save) bindSave(this.querySelector('.guardar'), { name: l.name, ...l.save });
  }
});
/** O contentor é uma .lista: em linhas, ou em colunas com .lista-grelha. */
export function renderCards(container, listings) {
  container.replaceChildren(...listings.map((l) => Object.assign(document.createElement('listing-card'), { listing: l })));
}

// O cartão pequeno que abre por cima do mapa.
import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { bindSave, priceTag } from '../listing-card/listing-card.js';
import { rating } from '../rating/rating.js';
/** Recebe o mesmo que <listing-card> e devolve um elemento. Sem as ações da página do registo: a ligação leva lá. image é HTML de confiança. */
export function mapCard({ id, name, href, image, detail, reviews, price, save }) {
  const card = document.createElement('article');
  card.className = 'cartao-mapa';
  card.innerHTML = `<div class="cartao-mapa-imagem">${image ?? ''}</div><div class="cartao-mapa-corpo"><h3><a href="${esc(href)}">${esc(name)}</a></h3>
    ${detail?.text ? `<p class="cartao-mapa-detalhe">${esc(detail.text)}</p>` : ''}<div class="cartao-mapa-fim">${priceTag(price)}${reviews?.count ? rating(reviews) : ''}</div></div>
    ${save ? `<button type="button" class="botao-icone guardar" aria-label="Guardar ${esc(name)}">${icon('guardar')}</button>` : ''}`;
  if (save) bindSave(card.querySelector('.guardar'), { id, name, ...save });
  return card;
}

import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
/** link: { label, href }, a saída para falar com uma pessoa. data-tapa-flutuante esconde o botão flutuante, que faz o mesmo. */
export const helpBanner = (title, text, link) => `<section class="ajuda" data-revelar data-tapa-flutuante><div><h2>${esc(title)}</h2><p>${esc(text)}</p></div><div class="ajuda-acoes"><button type="button" class="botao" data-abrir="assistente">${icon('assistente')}Abrir assistente</button>${link ? `<a class="botao botao-contorno" href="${esc(link.href)}">${esc(link.label)}</a>` : ''}</div></section>`;

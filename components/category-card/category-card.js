import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { categoryScene } from '../illustration/illustration.js';
/** category: { id, name, href, icon?, total? }. id escolhe a ilustração; sem ela, mostra o ícone. total é um texto, como “4 lojas”. */
export const categoryCard = (c) => `<a class="cartao" href="${esc(c.href)}">${categoryScene(c.id) || `<span class="cartao-icone">${icon(c.icon)}</span>`}<strong>${esc(c.name)}</strong>${c.total ? `<span class="cartao-fim">${esc(c.total)} ${icon('seta')}</span>` : ''}</a>`;
export const categoryGrid = (categories) => `<ul class="cartoes" data-desvanecer="x">${categories.map((c) => `<li>${categoryCard(c)}</li>`).join('')}</ul>`;

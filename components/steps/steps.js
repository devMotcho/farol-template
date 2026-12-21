import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
/** items: [[ícone, título, texto]]. A ordem tem significado. content, opcional, continua a secção e é HTML de confiança. */
export const steps = (title, items, content = '') => `<section class="passos faixa faixa-suave"><div class="contentor"><h2>${esc(title)}</h2><ol data-revelar="lista">${items.map(([i, t, d]) => `<li><span>${icon(i)}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join('')}</ol>${content}</div></section>`;

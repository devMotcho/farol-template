import { esc } from '../../js/core/dom.js';
import { heroScene } from '../illustration/illustration.js';
/** content assenta sobre a margem inferior, por exemplo <search-box>. */
export const hero = (title, text, content = '') => `<section class="abertura"><div class="contentor"><h1>${esc(title)}</h1><p>${esc(text)}</p>${heroScene()}</div></section>${content ? `<div class="contentor caixa-lugar">${content}</div>` : ''}`;

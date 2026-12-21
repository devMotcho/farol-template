import { esc } from '../../js/core/dom.js';
import { heroScene } from '../illustration/illustration.js';
/** Topo das páginas interiores, com o farol. */
export const pageBand = (title, text) => `<section class="faixa-topo"><div class="contentor"><div class="faixa-texto"><h1 tabindex="-1">${esc(title)}</h1><p>${esc(text)}</p></div>${heroScene('cena-faixa')}</div></section>`;

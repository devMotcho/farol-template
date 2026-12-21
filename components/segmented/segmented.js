import { esc } from '../../js/core/dom.js';
/** options: [[valor, texto]]. Usa botões de rádio nativos dentro de um formulário. */
export const segmented = ({ name, legend, options, value }) => `<fieldset class="segmentos"><legend>${esc(legend)}</legend>${options.map(([id, text]) => `<label><input type="radio" name="${esc(name)}" value="${esc(id)}"${id === value ? ' checked' : ''}><span>${esc(text)}</span></label>`).join('')}</fieldset>`;

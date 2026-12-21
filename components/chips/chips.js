import { esc } from '../../js/core/dom.js';
/** items: [[nome, valor, texto]]. */
export const chips = (label, items) => `<div class="rapidos" data-desvanecer="x" role="group" aria-label="${esc(label)}">${items.map(([name, value, text]) => `<button type="button" data-nome="${esc(name)}" data-valor="${esc(value)}" aria-pressed="false">${esc(text)}</button>`).join('')}</div>`;
/** Marca como ativos os botões que correspondem aos valores atuais. */
export function syncChips(group, values) {
  group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', values[b.dataset.nome] === b.dataset.valor));
}

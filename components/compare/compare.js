import { esc } from '../../js/core/dom.js';
const EMPTY = 'Não indicado';
const cell = (value) => [value].flat().filter(Boolean).map((v) => `<span>${esc(v)}</span>`).join('') || `<span class="comparar-vazio">${EMPTY}</span>`;
/**
 * Tabela lado a lado. items: [{ name, href?, image?, action? }]; rows: [{ name, values }], um valor por item.
 * Um valor é um texto ou uma lista de textos. image é HTML de confiança, por exemplo uma ilustração.
 */
export function compare({ label, items, rows }) {
  const column = (i) => `comparar-c${i}`, line = (i) => `comparar-l${i}`;
  return `<div class="comparar" data-desvanecer="x" role="region" tabindex="0" aria-label="${esc(label)}"><table><caption class="so-leitor">${esc(label)}</caption>
    <thead><tr>${items.map((x, i) => `<th scope="col" id="${column(i)}">${x.image ? `<span class="comparar-imagem">${x.image}</span>` : ''}${x.href ? `<a href="${esc(x.href)}">${esc(x.name)}</a>` : esc(x.name)}</th>`).join('')}</tr></thead>
    ${rows.map((r, n) => `<tbody><tr><th class="comparar-linha" scope="rowgroup" colspan="${items.length}" id="${line(n)}"><span>${esc(r.name)}</span></th></tr>
      <tr>${items.map((_, i) => `<td headers="${column(i)} ${line(n)}">${cell(r.values[i])}</td>`).join('')}</tr></tbody>`).join('')}
    ${items.some((x) => x.action) ? `<tfoot><tr>${items.map((x, i) => `<td headers="${column(i)}">${x.action ? `<a class="botao botao-contorno" href="${esc(x.action.href)}" aria-label="${esc(`${x.action.label}: ${x.name}`)}">${esc(x.action.label)}</a>` : ''}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`;
}

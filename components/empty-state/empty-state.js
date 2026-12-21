import { esc } from '../../js/core/dom.js';
/** action: { label, href } cria uma ligação; { label } cria um botão. */
export function emptyState({ title, text, action, level = 3 }) {
  const control = !action ? '' : action.href ? `<a class="botao" href="${esc(action.href)}">${esc(action.label)}</a>` : `<button type="button" class="botao">${esc(action.label)}</button>`;
  return `<div class="vazio"><h${level}>${esc(title)}</h${level}><p>${esc(text)}</p>${control}</div>`;
}

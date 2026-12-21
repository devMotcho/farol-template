import { esc } from '../../js/core/dom.js';
import { brandMark } from '../illustration/illustration.js';
import { icon } from '../../js/core/icons.js';
/** Cabeçalho comum. O id deve ser o mesmo do aria-labelledby do <dialog>. */
export const panelHeader = ({ id, title, note = '', image = '', logo = false }) => `<header class="painel-topo">${logo ? brandMark() : image ? `<img src="${esc(image)}" width="42" height="42" alt="">` : ''}<div><h2 id="${esc(id)}">${esc(title)}</h2>${note ? `<p class="nota">${esc(note)}</p>` : ''}</div><button type="button" class="botao-icone" data-fechar aria-label="Fechar">${icon('fechar')}</button></header>`;
/** Fecha ao tocar fora do painel ou num botão [data-fechar], mas não no espaço vazio interior. */
export function closeOnBackdrop(dialog) {
  dialog.addEventListener('click', (e) => {
    const r = dialog.getBoundingClientRect();
    const outside = e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    if (outside || e.target.closest('[data-fechar]')) dialog.close();
  });
}

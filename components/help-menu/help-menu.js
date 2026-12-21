import { icon } from '../../js/core/icons.js';
import { esc } from '../../js/core/dom.js';
import { statusTag } from '../tag/tag.js';
/**
 * <help-menu>: um botão que abre as formas de contacto.
 * options: { label, title, id?, hours?, status?, options: [{ icon, label, note?, href?, open? }] }.
 * status() devolve { open, text } e é pedido ao abrir, para estar sempre certo. Cada opção tem href, ou open com o nome de um painel (evento abrir:nome).
 * id é a página de apoio: com ela aberta, o botão fica marcado como página atual.
 */
let made = 0;
customElements.define('help-menu', class extends HTMLElement {
  set options({ label, title, id, hours, status, options }) {
    const row = (o) => {
      const inside = `${icon(o.icon)}<span><strong>${esc(o.label)}</strong>${o.note ? `<small>${esc(o.note)}</small>` : ''}</span>`;
      return `<li>${o.open ? `<button type="button" data-abrir="${esc(o.open)}">${inside}</button>` : `<a href="${esc(o.href)}">${inside}</a>`}</li>`;
    };
    const key = `ajuda-${made += 1}`;
    this.innerHTML = `<button type="button" class="ajuda-botao"${id === undefined ? '' : ` data-rota="${esc(id)}"`} popovertarget="${key}">${icon('apoio')}<span class="nav-texto" data-texto="${esc(label)}">${esc(label)}</span>${icon('baixo')}</button>
      <div class="ajuda-painel" id="${key}" popover role="group" aria-labelledby="${key}-titulo"><div class="ajuda-topo"><p id="${key}-titulo"><strong>${esc(title)}</strong></p><p class="ajuda-estado"></p>${hours ? `<p class="ajuda-horas">${esc(hours)}</p>` : ''}</div><ul>${options.map(row).join('')}</ul></div>`;
    const panel = this.querySelector('.ajuda-painel');
    panel.addEventListener('beforetoggle', (e) => { if (e.newState === 'open' && status) this.querySelector('.ajuda-estado').innerHTML = statusTag(status()) || ''; });
    // Escolher fecha, mesmo que a página seja a mesma.
    panel.addEventListener('click', (e) => { if (e.target.closest('a,button')) panel.hidePopover(); });
  }
});

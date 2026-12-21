import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { plainClick } from '../page-transition/page-transition.js';
import { closeOnBackdrop, panelHeader } from '../panel/panel.js';
/** Decide se um arrasto para a esquerda fecha a sidebar: um terço do caminho, ou um gesto rápido. Função pura. */
export const shouldClose = ({ moved, width, time }) => moved > width / 3 || (moved > 30 && moved / Math.max(time, 1) > 0.5);
const row = ({ href, label, icon: ico }, current) => `<li><a href="${esc(href)}"${current ? ' aria-current="page"' : ''}>${icon(ico)}<span>${esc(label)}</span></a></li>`;
/**
 * menu: { title, links: [{ id, label, href, icon }], more?, actions?: [{ open, label, icon }] }.
 * more() é pedida ao abrir e devolve outro grupo, { title, links }, ou uma promessa dele. actions abrem outros painéis.
 */
customElements.define('side-nav', class extends HTMLElement {
  set menu(menu) {
    this.content = menu;
    this.innerHTML = `<dialog class="sidebar" aria-labelledby="sidebar-titulo">${panelHeader({ id: 'sidebar-titulo', title: menu.title, logo: true })}<nav class="sidebar-corpo" aria-label="Menu" data-desvanecer="y"></nav></dialog>`;
    this.dialog = this.querySelector('dialog');
    closeOnBackdrop(this.dialog);
    this.swipe();
  }
  connectedCallback() {
    document.addEventListener('abrir:menu', () => this.open());
    document.addEventListener('rota', (e) => { this.route = e.detail; });
    // Avisa a passagem de página que a escolha veio daqui. Na página atual, basta fechar.
    this.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (a) {
        if (!plainClick(e)) return;
        if (a.href !== location.href) return document.dispatchEvent(new CustomEvent('menu:escolha', { detail: a.hash || a.href }));
        e.preventDefault();
        this.dialog.close();
      } else if (e.target.closest('[data-abrir]')) this.dialog.close();
    });
  }
  async open() {
    if (!this.content) return;
    const { links, actions = [] } = this.content, more = await this.content.more?.();
    this.querySelector('nav').innerHTML = `<ul>${links.map((l) => row(l, l.id === this.route)).join('')}</ul>
      ${more?.links.length ? `<h3>${esc(more.title)}</h3><ul>${more.links.map((l) => row(l)).join('')}</ul>` : ''}
      ${actions.length ? `<ul class="sidebar-fim">${actions.map((a) => `<li><button type="button" data-abrir="${esc(a.open)}">${icon(a.icon)}<span>${esc(a.label)}</span></button></li>`).join('')}</ul>` : ''}`;
    this.dialog.showModal();
  }
  /** O painel segue o dedo e só fecha se o gesto for decidido. */
  swipe() {
    const d = this.dialog;
    let start = null;
    const end = (e) => {
      if (!start) return;
      const moved = start.x - e.clientX, close = e.type === 'pointerup' && start.active && shouldClose({ moved, width: d.offsetWidth, time: e.timeStamp - start.time });
      start = null;
      d.classList.remove('a-arrastar');
      d.style.translate = '';
      if (close) d.close();
    };
    d.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') start = { x: e.clientX, time: e.timeStamp }; });
    d.addEventListener('pointermove', (e) => {
      if (!start) return;
      const moved = start.x - e.clientX;
      if (!start.active && moved > 10) { start.active = true; d.classList.add('a-arrastar'); d.setPointerCapture(e.pointerId); }
      if (start.active) d.style.translate = `${-Math.max(0, moved)}px 0`;
    });
    d.addEventListener('pointerup', end);
    d.addEventListener('pointercancel', end);
  }
});

import { icon } from '../../js/core/icons.js';
import { esc } from '../../js/core/dom.js';
import '../help-menu/help-menu.js';
import { brandMark } from '../illustration/illustration.js';
/**
 * As três peças recebem o mesmo objeto, em menu:
 * { brand: { name, tagline? }, home, links: [{ id, label, href, icon, counter? }], support?: { label, href, menu? },
 *   sidebar?, assistant?, theme?, footer?: { title, hours?, phone?, email?, legal?: [{ label, href }] } }.
 * sidebar, assistant e theme ligam os botões que abrem esses painéis: sidebar é o texto do botão, os outros o nome do painel. Sem texto, o botão não aparece.
 * support.menu são as opções de <help-menu>. Com ele, o cabeçalho mostra o menu de apoio em vez da ligação e do botão do assistente, e a página com o mesmo id sai do centro.
 * count põe o número nos links com counter. O evento “rota”, no document, traz em detail o id da página atual.
 */
const link = (l, withIcon) => `<a href="${esc(l.href)}" data-rota="${esc(l.id)}">${withIcon ? icon(l.icon) : ''}<span class="nav-texto" data-texto="${esc(l.label)}">${esc(l.label)}</span>${l.counter ? '<b class="contador" hidden></b>' : ''}</a>`;
const opener = (name, label, cls) => (label ? `<button class="${cls}" data-abrir="${name}" aria-label="${esc(label)}">${icon(name)}</button>` : '');
const assistantLabel = (name) => name && `Abrir ${name.toLowerCase()}`;
class Bar extends HTMLElement {
  connectedCallback() {
    this.onRoute = (e) => { this.querySelectorAll('[data-rota]').forEach((a) => (a.dataset.rota === e.detail ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'))); };
    document.addEventListener('rota', this.onRoute);
  }
  disconnectedCallback() { document.removeEventListener('rota', this.onRoute); }
  set count(n) { this.querySelectorAll('.contador').forEach((b) => { b.hidden = !n; b.textContent = n; }); }
}
customElements.define('app-header', class extends Bar {
  set menu({ brand, home, links, support, sidebar, assistant, theme }) {
    const help = support?.menu, centre = help ? links.filter((l) => l.id !== help.id) : links;
    this.innerHTML = `<header class="topo"><div class="contentor topo-linha">
      <div class="topo-marca">${sidebar ? `<button class="botao-icone topo-menu" data-abrir="menu" aria-label="${esc(sidebar)}" aria-haspopup="dialog">${icon('menu')}</button>` : ''}
      <a class="marca" href="${esc(home)}" aria-label="${esc(brand.name)}, início">${brandMark()}<span>${esc(brand.name)}</span></a></div>
      <nav class="nav-topo" aria-label="Principal">${centre.map((l) => link(l)).join('')}</nav>
      <div class="topo-acoes">${help ? '' : opener('assistente', assistantLabel(assistant), 'botao-icone topo-assistente')}${opener('tema', theme, 'botao-icone')}
      ${help ? '<help-menu></help-menu>' : support ? `<a class="botao botao-contorno topo-pedido" href="${esc(support.href)}">${esc(support.label)}</a>` : ''}</div></div></header>`;
    if (help) this.querySelector('help-menu').options = help;
  }
});
customElements.define('app-tabbar', class extends Bar {
  set menu({ links, assistant }) {
    const tabs = links.map((l) => link(l, true));
    // O assistente fica ao centro, ao alcance do polegar.
    if (assistant) tabs.splice(Math.floor(links.length / 2), 0, `<button data-abrir="assistente">${icon('assistente')}<span>${esc(assistant)}</span></button>`);
    this.innerHTML = `<nav class="abas" aria-label="Navegação móvel">${tabs.join('')}</nav>`;
  }
});
customElements.define('app-footer', class extends Bar {
  set menu({ brand, links, support, assistant, footer = {} }) {
    const { title = '', hours = '', phone, email, legal = [] } = footer;
    this.innerHTML = `<footer class="rodape"><div class="contentor"><div><strong>${esc(brand.name)}</strong><p>${esc(brand.tagline)}</p></div>
      <nav aria-label="Rodapé"><strong>Explorar</strong>${links.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('')}</nav>
      <div><strong>${esc(title)}</strong><p>${esc(hours)}</p>${phone ? `<a href="tel:${esc(phone.replace(/\s/g, ''))}">${esc(phone)}</a>` : ''}${email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}${support ? `<a href="${esc(support.href)}">${esc(support.label)}</a>` : ''}</div></div>${legal.length ? `<nav class="contentor legal" aria-label="Informação legal">${legal.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('')}</nav>` : ''}</footer>
      ${opener('assistente', assistantLabel(assistant), 'flutuante')}`;
  }
  // Esconde o botão flutuante quando a página já mostra a mesma ação, num elemento com data-tapa-flutuante.
  connectedCallback() {
    super.connectedCallback();
    this.watcher = new IntersectionObserver((list) => this.querySelector('.flutuante')?.toggleAttribute('hidden', list.at(-1).isIntersecting));
    this.onPage = () => {
      this.watcher.disconnect();
      this.querySelector('.flutuante')?.removeAttribute('hidden');
      const same = document.querySelector('[data-tapa-flutuante]');
      if (same) this.watcher.observe(same);
    };
    document.addEventListener('rota', this.onPage);
  }
  disconnectedCallback() { super.disconnectedCallback(); this.watcher.disconnect(); document.removeEventListener('rota', this.onPage); }
});
document.addEventListener('click', (e) => {
  const name = e.target.closest('[data-abrir]')?.dataset.abrir;
  if (name) document.dispatchEvent(new CustomEvent(`abrir:${name}`));
});

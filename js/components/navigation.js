import { config } from '../config.js';
import { icon } from '../core/icons.js';
import { esc } from '../core/dom.js';
import { store } from '../core/store.js';
const LINKS = [['', 'Início', 'inicio'], ['pesquisar', 'Pesquisar', 'pesquisar'], ['guardados', 'Guardados', 'guardar'], ['apoio', 'Apoio', 'apoio']];
const link = ([path, label, ico], withIcon) => `<a href="#/${path}" data-rota="${path}">${withIcon ? icon(ico) : ''}<span>${label}</span>${path === 'guardados' ? '<b class="contador" hidden></b>' : ''}</a>`;
function sync(el) {
  const mark = (path) => el.querySelectorAll('[data-rota]').forEach((a) => a.dataset.rota === path ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const count = (ids) => el.querySelectorAll('.contador').forEach((b) => { b.hidden = !ids.length; b.textContent = ids.length; });
  document.addEventListener('rota', (e) => mark(e.detail));
  store.on('saved', count);
  count(store.saved());
}
customElements.define('app-header', class extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<header class="topo"><div class="contentor topo-linha">
      <a class="marca" href="#/" aria-label="${esc(config.brand.name)}, início"><img src="assets/icon.svg" width="34" height="34" alt=""><span>${esc(config.brand.name)}</span></a>
      <nav class="nav-topo" aria-label="Principal">${LINKS.map((l) => link(l)).join('')}</nav>
      <div class="topo-acoes"><button class="botao-icone" data-abrir="tema" aria-label="Aparência">${icon('tema')}</button>
      <a class="botao topo-pedido" href="#/apoio">Fazer um pedido</a></div></div></header>`;
    sync(this);
  }
});
customElements.define('app-tabbar', class extends HTMLElement {
  connectedCallback() {
    const tabs = LINKS.map((l) => link(l, true));
    tabs.splice(2, 0, `<button data-abrir="assistente">${icon('assistente')}<span>Assistente</span></button>`);
    this.innerHTML = `<nav class="abas" aria-label="Navegação móvel">${tabs.join('')}</nav>`;
    sync(this);
  }
});
customElements.define('app-footer', class extends HTMLElement {
  connectedCallback() {
    const { phone, email, hours } = config.support;
    this.innerHTML = `<footer class="rodape"><div class="contentor"><div><strong>${esc(config.brand.name)}</strong><p>${esc(config.brand.tagline)}</p></div>
      <nav aria-label="Rodapé"><strong>Explorar</strong>${LINKS.map(([p, l]) => `<a href="#/${p}">${l}</a>`).join('')}</nav>
      <div><strong>Apoio ao cliente</strong><p>${esc(hours)}</p>${phone ? `<a href="tel:${esc(phone.replace(/\s/g, ''))}">${esc(phone)}</a>` : ''}${email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}<a href="#/apoio">Fazer um pedido</a></div></div>${config.legal.length ? `<nav class="contentor legal" aria-label="Informação legal">${config.legal.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('')}</nav>` : ''}</footer>
      <button class="flutuante" data-abrir="assistente" aria-label="Abrir assistente">${icon('assistente')}</button>`;
    // Esconde o botão quando a página já mostra a mesma ação.
    const button = this.querySelector('.flutuante');
    const watcher = new IntersectionObserver(([e]) => { button.hidden = e.isIntersecting; });
    document.addEventListener('rota', () => { watcher.disconnect(); button.hidden = false; const help = document.querySelector('.ajuda'); if (help) watcher.observe(help); });
  }
});
document.addEventListener('click', (e) => {
  const name = e.target.closest('[data-abrir]')?.dataset.abrir;
  if (name) document.dispatchEvent(new CustomEvent(`abrir:${name}`));
});

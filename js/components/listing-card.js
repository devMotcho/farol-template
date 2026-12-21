import { category, district, town } from '../core/data.js';
import { esc, announce } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { categoryScene } from '../core/illustrations.js';
import { openStatus } from '../core/search.js';
import { store } from '../core/store.js';
export const MODES = { presencial: 'No local', domicilio: 'Ao domicílio', online: 'Online' };
export const placeOf = (l) => [...new Set([town(l.town).name, district(l.district).name])].join(', ');
export const statusTag = (l) => { const s = openStatus(l); return `<span class="estado${s.open ? ' aberto' : ''}">${esc(s.text)}</span>`; };
export const modeTags = (l) => l.modes.map((m) => `<span class="etiqueta">${esc(MODES[m] ?? m)}</span>`).join('');
/** Liga um botão de guardar a um serviço. */
export function bindSave(button, l) {
  button.setAttribute('aria-pressed', store.saved().includes(l.id));
  button.onclick = () => {
    const { active, persisted } = store.toggleSaved(l.id);
    button.setAttribute('aria-pressed', active);
    announce((active ? `${l.name} guardado` : `${l.name} removido dos guardados`) + (persisted ? '' : ' só até fechar a página'));
  };
}
customElements.define('listing-card', class extends HTMLElement {
  set listing(l) {
    this.innerHTML = `<article class="servico"><div class="servico-imagem">${categoryScene(l.category) || icon(category(l.category).icon)}</div>
      <div class="servico-corpo"><h3><a href="#/servico/${encodeURIComponent(l.id)}">${esc(l.name)}</a></h3><p>${esc(l.summary)}</p>
        <p class="servico-local">${icon('local')}<span>${esc(placeOf(l))}${l.distance !== undefined ? ` · cerca de ${Math.round(l.distance)} km` : ''}</span></p><p class="servico-meta">${statusTag(l)}${modeTags(l)}</p></div>
      <div class="servico-lado"><p>desde <strong>${esc(l.priceFrom)} €</strong></p><a class="botao botao-contorno" href="#/apoio?servico=${encodeURIComponent(l.id)}">Pedir contacto</a></div>
      <button class="botao-icone guardar" aria-label="Guardar ${esc(l.name)}">${icon('guardar')}</button></article>`;
    bindSave(this.querySelector('.guardar'), l);
  }
});
export function renderListings(container, listings) {
  container.replaceChildren(...listings.map((l) => { const el = document.createElement('listing-card'); el.listing = l; return el; }));
}

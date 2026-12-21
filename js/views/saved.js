import { data } from '../core/data.js';
import { esc } from '../core/dom.js';
import { categoryScene } from '../core/illustrations.js';
import { store } from '../core/store.js';
import { renderListings } from '../components/listing-card.js';
import { pageBand } from '../components/page-band.js';
export const savedView = { title: 'Guardados', render(root) {
  const ids = store.saved(), items = data.listings.filter((l) => ids.includes(l.id));
  root.innerHTML = `${pageBand('Guardados', 'Os serviços que quer comparar, neste dispositivo.')}<div class="contentor pagina"><h2 class="so-leitor">Lista</h2><div class="lista"></div></div>`;
  const list = root.querySelector('.lista');
  if (items.length) return renderListings(list, items);
  list.innerHTML = `<div class="vazio"><h3>Ainda não guardou serviços</h3><p>Use o marcador em cada serviço para o encontrar aqui. Pode começar por uma destas áreas.</p></div>
    <ul class="cartoes">${data.taxonomy.categories.slice(0, 3).map((c) => `<li><a class="cartao" href="#/pesquisar?cat=${esc(c.id)}">${categoryScene(c.id)}<strong>${esc(c.name)}</strong></a></li>`).join('')}</ul>`;
} };

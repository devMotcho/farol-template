import { config } from './config.js';
import { startTheme } from './core/theme.js';
import { loadData } from './core/data.js';
import './components/navigation.js';
import './components/search-box.js';
import './components/filter-form.js';
import './components/listing-card.js';
import './components/theme-panel.js';
import './components/assistant-panel.js';
import './components/support-form.js';
import { homeView } from './views/home.js';
import { listingView } from './views/listing.js';
import { searchView } from './views/search.js';
import { savedView } from './views/saved.js';
import { supportView } from './views/support.js';

const routes = { '': homeView, pesquisar: searchView, servico: listingView, guardados: savedView, apoio: supportView };
const main = document.querySelector('#conteudo');
let first = true;

async function render() {
  const [fullPath, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [path, id = ''] = fullPath.split('/');
  const view = Object.hasOwn(routes, path) ? routes[path] : homeView;
  try {
    await loadData();
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    document.title = `${view.title} · ${config.brand.name}`;
    main.replaceChildren();
    view.render(main, query, decodeURIComponent(id));
    document.dispatchEvent(new CustomEvent('rota', { detail: path === 'servico' ? 'pesquisar' : path }));
    if (!first) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
    first = false;
  } catch (error) {
    console.error(error);
    main.innerHTML = '<div class="contentor vazio"><h1>Não foi possível abrir a página</h1><p>Verifique a ligação e tente novamente.</p><button class="botao" id="repetir">Tentar novamente</button></div>';
    main.querySelector('#repetir').onclick = render;
  }
}
startTheme();
addEventListener('hashchange', render);
document.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (link?.matches('.saltar')) { e.preventDefault(); main.focus(); }
  // Tocar na página atual volta a abri-la, por exemplo depois de guardar um pedido.
  else if (link?.getAttribute('href')?.startsWith('#/') && link.hash === location.hash) render();
});
render();
if ('serviceWorker' in navigator && !window.Capacitor && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) navigator.serviceWorker.register('sw.js').catch(console.warn);

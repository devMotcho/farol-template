import { startTheme } from './core/theme.js';
import { loadData } from './core/data.js';
import { leaveNotice } from './core/dom.js';
import '../components/index.js';
import { startScrollFade } from '../components/scroll-fade/scroll-fade.js';
import { changePage, lastWins, plainClick, trackHistory } from '../components/page-transition/page-transition.js';
import { startReveal } from '../components/reveal/reveal.js';
import { emptyState } from '../components/empty-state/empty-state.js';
import { isInternal, NAMES, ORDER, PAGES, readRoute, to } from './routes.js';
import { setTitle, startShell } from './wiring.js';
import { homeView } from './views/home.js';
import { listingView } from './views/listing.js';
import { searchView } from './views/search.js';
import { savedView } from './views/saved.js';
import { contactView, supportView } from './views/support.js';
import { assistantView } from './views/assistant.js';

const LOST_PAGE = { title: 'Página não encontrada' };
const lostView = { render(root) {
  root.innerHTML = `<div class="contentor">${emptyState({ level: 1, title: LOST_PAGE.title, text: 'O endereço pode estar incompleto ou ter mudado.', action: { label: 'Ir para o início', href: to.home() } })}</div>`;
} };
/** Uma vista por página de js/routes.js. */
const views = { [NAMES.home]: homeView, [NAMES.search]: searchView, [NAMES.listing]: listingView, [NAMES.contact]: contactView, [NAMES.saved]: savedView, [NAMES.support]: supportView, [NAMES.assistant]: assistantView };
const main = document.querySelector('#conteudo');
const ask = lastWins();
const pages = trackHistory({ order: ORDER, home: to.home() });
const address = () => readRoute(location.hash);
let asked = null; // Último destino pedido, mesmo que ainda não esteja à vista.
let drawn = null; // A página à vista: { name, id }.
let started = false; // Já há uma página à vista.
let chosen = {}; // Última escolha na sidebar.

/** move: { kind, top }, dado por trackHistory(). */
async function render(move) {
  const isLast = ask();
  const { name, id, query } = address();
  const page = PAGES.find((p) => p.name === name) ?? LOST_PAGE, view = views[name] ?? lostView;
  asked = name;
  drawn = null;
  const draw = (fill) => {
    if (!isLast()) return;
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    leaveNotice();
    setTitle(page.title);
    main.replaceChildren();
    const tab = fill() ?? page.under ?? name; // Uma vista pode dizer que separador fica aceso.
    document.dispatchEvent(new CustomEvent('rota', { detail: tab }));
    scrollTo({ top: move.top, behavior: 'instant' });
    pages.drawn();
    drawn = { name, id };
    if (move !== pages.start) main.focus({ preventScroll: true });
    started = true;
  };
  try {
    if (view !== lostView) await loadData();
    if (isLast()) await changePage(started ? move.kind : '', () => draw(() => view.render(main, query, id)));
  } catch (error) {
    console.error(error);
    draw(() => {
      main.innerHTML = `<div class="contentor">${emptyState({ level: 1, title: 'Não foi possível abrir a página', text: 'Verifique a ligação e tente novamente.', action: { label: 'Tentar novamente' } })}</div>`;
      main.querySelector('button').onclick = () => render({ ...move, kind: '' });
    });
  }
}

/** Avisa quando há uma versão nova. Só recarrega se a pessoa pedir, para não perder um formulário a meio. */
async function startOffline() {
  const sw = navigator.serviceWorker, box = document.querySelector('#aviso');
  let updating = false, controlled = !!sw.controller;
  const reg = await sw.register('sw.js');
  const offer = () => {
    const button = (label, style, onclick) => Object.assign(document.createElement('button'), { type: 'button', className: `botao ${style}`, textContent: label, onclick });
    const accept = button('Atualizar', '', () => { updating = true; reg.waiting ? reg.waiting.postMessage('atualizar') : location.reload(); });
    const later = button('Depois', 'botao-contorno', () => { watcher.disconnect(); box.classList.remove('visivel'); });
    const actions = document.createElement('div');
    actions.append(accept, ' ', later);
    actions.className = 'aviso-acoes';
    const show = () => {
      if (box.classList.contains('visivel')) return;
      box.replaceChildren('Nova versão disponível', actions);
      box.classList.add('visivel');
    };
    // Outro aviso pode ocupar o lugar; este volta quando ele acabar.
    const watcher = new MutationObserver(show);
    watcher.observe(box, { attributeFilter: ['class'] });
    show();
  };
  const follow = (worker) => worker?.addEventListener('statechange', () => { if (worker.state === 'installed' && sw.controller) offer(); });
  if (reg.waiting && sw.controller) offer();
  follow(reg.installing);
  reg.addEventListener('updatefound', () => follow(reg.installing));
  sw.addEventListener('controllerchange', () => {
    if (updating) location.reload();
    else if (controlled) offer(); // Atualizado noutro separador do navegador.
    controlled = true;
  });
  // Uma app instalada pode ficar aberta dias sem recarregar.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
}

startTheme();
startShell();
startScrollFade({ footer: 'app-footer' });
startReveal(main);
// popstate, e não hashchange: também avisa quando duas entradas seguidas têm o mesmo endereço.
addEventListener('popstate', (e) => {
  const move = pages.visit({ from: asked, to: address().name, menu: chosen.hash === location.hash && performance.now() < chosen.until });
  chosen = {};
  // A mesma página, vista de mais perto, como uma imagem aberta: não se redesenha.
  const { name, id, query } = address();
  if (drawn?.name === name && drawn.id === id && views[name]?.follow?.(main, query)) { pages.drawn(); return; }
  // Alguns navegadores já animam o gesto de voltar; nesse caso não se anima duas vezes.
  render(e.hasUAVisualTransition ? { ...move, kind: '' } : move);
});
// Com prazo, para uma escolha que não chegou a navegar não mudar a passagem seguinte.
document.addEventListener('menu:escolha', (e) => { chosen = { hash: e.detail, until: performance.now() + 1000 }; });
document.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (!link || !plainClick(e)) return;
  if (link.matches('.saltar')) { e.preventDefault(); main.focus(); }
  else if (isInternal(link.getAttribute('href')) && link.hash === location.hash) {
    e.preventDefault(); // Seguir o mesmo endereço apagava o estado desta entrada do histórico.
    // Tocar na página atual volta a abri-la, por exemplo depois de guardar um pedido.
    if (!link.closest('dialog')) render({ kind: '', top: 0 });
  }
});
render(pages.start);
if ('serviceWorker' in navigator && !window.Capacitor && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) startOffline().catch(console.warn);

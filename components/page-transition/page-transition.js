import { calm } from '../reveal/reveal.js';
const INVERSE = { direita: 'esquerda', esquerda: 'direita', entrar: 'sair', sair: 'entrar', menu: 'menu-volta' };
const PLACES = 'passagem:lugares';
/**
 * Escolhe o movimento. Função pura.
 * menu: veio da sidebar · entrar/sair: detalhe · direita/esquerda: lado de onde entra o separador · '': sem movimento.
 * order: nomes dos separadores, pela ordem da barra. O que não está lá é um detalhe.
 * Ao voltar, é o inverso de entered, o movimento com que se entrou na página que se deixa.
 */
export function transitionKind({ from, to, order, back = false, menu = false, entered }) {
  if (back) return INVERSE[entered ?? transitionKind({ from: to, to: from, order })] ?? '';
  if (menu) return 'menu';
  const tab = order.includes(to);
  if (from === to) return tab ? '' : 'entrar';
  if (!tab) return 'entrar';
  if (!order.includes(from)) return 'sair';
  return order.indexOf(to) > order.indexOf(from) ? 'direita' : 'esquerda';
}
/** Cada pedido recebe uma função que diz se ainda é o último. */
export function lastWins() {
  let last = 0;
  return () => { const mine = ++last; return () => mine === last; };
}
/** Um clique que abre noutro separador ou janela não muda esta página. */
export const plainClick = (e) => !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
/** Troca o conteúdo com update() e anima a passagem. Sem suporte ou com movimento reduzido, troca logo. */
export async function changePage(kind, update) {
  const root = document.documentElement;
  if (!kind || calm() || !document.startViewTransition) { changePage.current?.skipTransition(); update(); return; }
  root.dataset.passagem = kind;
  // Com um painel ou a sidebar abertos, move-se o ecrã inteiro, incluindo as barras.
  root.toggleAttribute('data-passagem-inteira', kind.startsWith('menu') || !!document.querySelector('dialog[open]'));
  const passage = document.startViewTransition(update);
  changePage.current = passage;
  passage.ready.catch(() => {}); // Interrompida por outra troca: o conteúdo muda na mesma.
  // Fica ligado antes de esperar, para limpar também quando update() falha.
  passage.finished.catch(() => {}).finally(() => {
    if (changePage.current !== passage) return;
    changePage.current = null;
    delete root.dataset.passagem;
    root.removeAttribute('data-passagem-inteira');
  });
  await passage.updateCallbackDone;
}
/** O que a página guardou nesta entrada do histórico. */
export const recall = () => history.state ?? {};
/** Junta dados a esta entrada do histórico, por exemplo quantos itens estão à vista. */
export function remember(patch) {
  const { pagina, passagem, ...own } = patch; // Reservados para trackHistory().
  history.replaceState({ ...history.state, ...own }, '');
}
function readPlaces() {
  try { return Object.fromEntries(Object.entries(JSON.parse(sessionStorage.getItem(PLACES)) ?? {}).filter(([, y]) => Number.isFinite(y))); }
  catch { return {}; }
}
/**
 * Segue o histórico: como se entrou em cada página e onde estava o scroll, mesmo depois de recarregar.
 * order: como em transitionKind() · home: endereço a dar à entrada sem nenhum.
 * start: scroll inicial · visit(): a chamar em cada popstate · drawn(): a chamar quando a página já está à vista.
 */
export function trackHistory({ order, home }) {
  history.scrollRestoration = 'manual';
  const places = readPlaces();
  // Sem estado, é uma visita nova no mesmo separador do navegador: não reutiliza os lugares da anterior.
  let index = history.state?.pagina ?? Math.max(-1, ...Object.keys(places)) + 1;
  let entered = history.state?.passagem ?? '';
  let shown = null;
  // Só guarda se a página à vista for a desta entrada; ao voltar depressa, pode ainda ser a anterior.
  const save = () => {
    if (shown === index) places[index] = scrollY;
    try { sessionStorage.setItem(PLACES, JSON.stringify(places)); } catch { /* Sem armazenamento, vale só até recarregar. */ }
  };
  const mark = (url) => history.replaceState({ ...history.state, pagina: index, passagem: entered }, '', url);
  mark(location.hash ? undefined : home);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  return {
    start: { kind: '', top: places[index] ?? 0 },
    drawn() { shown = index; },
    visit({ from, to, menu }) {
      save();
      const { pagina: known, passagem } = recall();
      if (known === undefined) {
        index += 1;
        entered = transitionKind({ from, to, order, menu });
        Object.keys(places).filter((k) => k >= index).forEach((k) => delete places[k]);
        mark();
        return { kind: entered, top: 0 };
      }
      const kind = known < index ? transitionKind({ from, to, order, back: true, entered }) : known > index ? passagem ?? '' : '';
      index = known;
      entered = passagem ?? '';
      return { kind, top: places[index] ?? 0 };
    },
  };
}

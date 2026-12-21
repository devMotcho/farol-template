// O fio entre as páginas do percurso: lista → ficha → pedido, e o caminho de volta.
import { esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { isInternal } from '../routes.js';
import { plainClick, recall, remember } from '../../components/page-transition/page-transition.js';

/** Adia uma ação até parar de ser pedida. now() faz já o que estiver à espera; cancel() desiste. */
export function later(fn, ms) {
  let timer = 0;
  const run = () => { timer = 0; fn(); };
  const ask = () => { clearTimeout(timer); timer = setTimeout(run, ms); };
  ask.now = () => { if (timer) { clearTimeout(timer); run(); } };
  ask.cancel = () => { clearTimeout(timer); timer = 0; };
  return ask;
}
/** Quantas páginas recuar até à lista de onde se veio. 0: não veio de uma lista. Função pura. */
export function stepsBack({ pagina, origem } = {}) {
  const steps = (origem?.pagina ?? NaN) - pagina;
  return steps < 0 ? steps : 0;
}

let trail = null; // Última ligação seguida a partir de uma página do percurso.
/** Lembra-se da ligação tocada dentro de area. list(): { nome, hash }, se area for uma lista à qual se quer voltar. */
export function leaveTrail(area, list) {
  area.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!isInternal(link?.getAttribute('href')) || !plainClick(e)) return;
    const { pagina, origem } = recall();
    remember({ foco: link.getAttribute('href') });
    trail = { to: link.hash, from: pagina, anterior: location.hash, origem: list ? { pagina, ...list() } : origem };
  });
}
/** De onde se veio: { origem, anterior }. origem é a lista, { pagina, nome, hash }; anterior é o endereço da página de trás. */
export function arrival() {
  // Só conta se esta página for mesmo a seguinte; fica no histórico, para sobreviver a recarregar.
  if (trail && trail.to === location.hash && recall().pagina === trail.from + 1) remember({ origem: trail.origem, anterior: trail.anterior });
  trail = null;
  const { origem, anterior } = recall();
  return { origem, anterior };
}
/** Ligação para trás: { nome, hash, steps }. Com steps recua no histórico, o que repõe filtros, scroll e foco. */
export function backLink({ nome, hash, steps = 0 }, style = 'voltar') {
  return `<a class="${style}" href="${esc(hash)}" data-recuar="${steps}">${style === 'voltar' ? icon('seta') : ''}<span>${esc(nome)}</span></a>`;
}
/** Liga as ligações criadas por backLink() dentro de area. */
export function startBack(area) {
  area.addEventListener('click', (e) => {
    const link = e.target.closest('[data-recuar]'), steps = Number(link?.dataset.recuar);
    if (steps && plainClick(e)) { e.preventDefault(); history.go(steps); }
  });
}
/** Ao voltar, devolve o foco à ligação que se tinha aberto. Corre depois de a página pôr o scroll no sítio. */
export function restoreFocus(area) {
  const { foco } = recall();
  if (foco) queueMicrotask(() => {
    const link = [...area.querySelectorAll('a')].find((a) => a.getAttribute('href') === foco);
    const box = link?.getBoundingClientRect();
    if (box?.height && box.bottom > 0 && box.top < innerHeight) link.focus({ preventScroll: true });
  });
}

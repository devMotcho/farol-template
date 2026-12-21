import { config } from '../config.js';
import { data } from '../core/data.js';
import { esc } from '../core/dom.js';
import { openStatus, weekSummary } from '../core/hours.js';
import { ratingOf } from '../core/reviews.js';
import { MODES } from '../core/search.js';
import { store } from '../core/store.js';
import { to } from '../routes.js';
import { categoryLinks, placeOf, priceTag, renderListings, setTitle } from '../wiring.js';
import { compare } from '../../components/compare/compare.js';
import { emptyState } from '../../components/empty-state/empty-state.js';
import { countText, decimal } from '../../components/rating/rating.js';
import { specialtyScene } from '../../components/illustration/illustration.js';
import { pageBand } from '../../components/page-band/page-band.js';
import { recall, remember } from '../../components/page-transition/page-transition.js';
import { arrival, backLink, leaveTrail, restoreFocus, startBack } from './journey.js';
const MOST = 3; // Mais do que isto não cabe lado a lado.
const plain = (html) => html.replace(/<[^>]*>/g, '');
/** O que se compara, pela ordem em que costuma pesar na decisão. Função pura. */
export function compareData(items, now = new Date()) {
  const grades = new Map(items.map((l) => [l, ratingOf(l.id)])), rated = items.some((l) => grades.get(l).count);
  const grade = (l) => { const { average, count } = grades.get(l); return count ? [`${decimal(average)} de 5`, countText(count)] : 'Sem avaliações'; };
  const trade = (l) => data.taxonomy.specialties.find((s) => s.id === l.specialty)?.name;
  return {
    label: `Comparação de ${items.length} prestadores`,
    items: items.map((l) => ({ name: l.name, href: to.listing(l.id), image: specialtyScene(l.specialty, l.category), action: { label: config.contact.action, href: to.contact(l.id) } })),
    rows: [
      ['Preço', (l) => plain(priceTag(l))], ...(rated ? [['Avaliações', grade]] : []), ['Agora', (l) => openStatus(l, now).text], ['Horário', (l) => weekSummary(l)],
      ['Zona', (l) => placeOf(l)], ['Atendimento', (l) => (l.modes ?? []).map((m) => MODES[m] ?? m)], ['Especialidade', trade],
    ].map(([name, value]) => ({ name, values: items.map(value) })),
  };
}
const savedItems = () => { const ids = store.saved(); return data.listings.filter((l) => ids.includes(l.id)); };

function comparison(root, items) {
  const { anterior } = arrival();
  setTitle(`Comparar ${items.length} prestadores`);
  root.innerHTML = `<div class="contentor comparacao">${backLink({ nome: 'Voltar aos guardados', hash: to.saved(), steps: anterior === to.saved() ? -1 : 0 })}
    <h1 tabindex="-1">Comparar ${items.length} prestadores</h1>${compare(compareData(items))}<p class="nota">Os preços são valores de partida. O valor final é combinado com cada prestador.</p></div>`;
  const page = root.firstElementChild;
  startBack(page);
  leaveTrail(page, () => ({ nome: 'Voltar à comparação', hash: location.hash }));
  restoreFocus(page);
}

export const savedView = { render(root, query) {
  const asked = (new URLSearchParams(query).get('comparar') ?? '').split(','), two = data.listings.filter((l) => asked.includes(l.id)).slice(0, MOST);
  if (two.length > 1) return comparison(root, two);
  const items = savedItems();
  root.innerHTML = `${pageBand('Guardados', 'Escolha dois ou três para comparar lado a lado.')}<div class="guardados-pagina"><div class="contentor pagina"><h2 class="so-leitor">Lista</h2><ul class="guardados"></ul><div class="guardados-vazio"></div></div>
    <div class="barra-acao" hidden><div class="contentor"><p role="status"></p><button type="button" class="ligacao">Limpar</button><a class="botao">Comparar</a></div></div></div>`;
  const list = root.querySelector('.guardados'), bar = root.querySelector('.barra-acao'), page = root.querySelector('.guardados-pagina'), empty = root.querySelector('.guardados-vazio');
  let chosen = (recall().comparar ?? []).filter((id) => items.some((l) => l.id === id));

  const refresh = () => {
    const n = chosen.length, saved = store.saved(), [button] = bar.querySelectorAll('.botao');
    const status = bar.querySelector('p'), text = n === 1 ? 'Escolha mais um.' : `${n} escolhidos${n === MOST ? ' (máximo)' : ''}`;
    bar.hidden = !n;
    if (status.textContent !== text) status.textContent = text;
    // Sem href, uma ligação não se pode seguir: é o estado indisponível.
    if (n > 1) { button.href = to.compare(chosen); button.removeAttribute('aria-disabled'); }
    else { button.removeAttribute('href'); button.setAttribute('role', 'link'); button.setAttribute('aria-disabled', 'true'); }
    list.querySelectorAll('input').forEach((box) => { box.checked = chosen.includes(box.value); box.disabled = n === MOST && !box.checked; });
    list.classList.toggle('sem-escolha', saved.length < 2);
    empty.innerHTML = saved.length ? '' : emptyState({ title: list.children.length ? 'A lista ficou vazia' : 'Ainda não guardou serviços', text: 'Use o marcador em cada serviço para o encontrar aqui. Pode começar por uma destas áreas.' }) + categoryLinks(data.taxonomy.categories.slice(0, 3));
  };
  const choose = (ids) => { chosen = ids; remember({ comparar: chosen }); refresh(); };
  /** Desenha um guardado, ou o aviso que ocupa o lugar de um que foi retirado. */
  const draw = (row, l, saved) => {
    row.className = saved ? 'guardado' : 'guardado-retirado';
    if (!saved) {
      row.innerHTML = `<p>${esc(l.name)} saiu dos guardados.</p><button type="button" class="botao botao-contorno">Anular</button>`;
      row.querySelector('button').onclick = () => { store.toggleSaved(l.id); draw(row, l, true); refresh(); row.querySelector('.guardar')?.focus(); };
      return;
    }
    row.innerHTML = `<div class="lista"></div><label class="opcao"><input type="checkbox" value="${esc(l.id)}">Comparar<span class="so-leitor"> ${esc(l.name)}</span></label>`;
    renderListings(row.querySelector('.lista'), [l]);
  };
  for (const l of items) { const row = document.createElement('li'); row.dataset.guardado = l.id; draw(row, l, true); list.append(row); }

  const stop = store.on('saved', (ids) => {
    if (!list.isConnected) return stop();
    for (const row of list.querySelectorAll('.guardado')) {
      if (ids.includes(row.dataset.guardado)) continue;
      const focused = row.contains(document.activeElement);
      draw(row, items.find((l) => l.id === row.dataset.guardado), false);
      if (focused) row.querySelector('button').focus({ preventScroll: true });
      choose(chosen.filter((id) => id !== row.dataset.guardado));
    }
  });
  list.addEventListener('change', (e) => choose(e.target.checked ? [...chosen, e.target.value] : chosen.filter((id) => id !== e.target.value)));
  bar.querySelector('button').onclick = () => { choose([]); list.querySelector('input')?.focus(); };
  leaveTrail(page, () => ({ nome: 'Voltar aos guardados', hash: to.saved() }));
  refresh();
  restoreFocus(page);
} };

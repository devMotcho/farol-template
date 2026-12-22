import { data } from '../core/data.js';
import { esc, options } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { activeFilters, checkFilters, dropFilter, fromQuery, inZone, nearest, ORDERS, parseQuery, searchListings, toQuery } from '../core/search.js';
import { rankings } from '../core/reviews.js';
import { to } from '../routes.js';
import { categoryLinks, FLAGS, renderListings, startFilterForm, supportLink } from '../wiring.js';
import { chips, syncChips } from '../../components/chips/chips.js';
import { heroScene } from '../../components/illustration/illustration.js';
import { recall, remember } from '../../components/page-transition/page-transition.js';
import { closeOnBackdrop, panelHeader } from '../../components/panel/panel.js';
import { later, leaveTrail, restoreFocus } from './journey.js';
import { placeHint, searchMap } from './search-map.js';
const PAGE = 12;
const QUICK = FLAGS.map(([name, text]) => [name, '1', text]);
const CLEAR = { cat: '', distrito: '', concelho: '', modo: '', aberto: '', perto: '', zona: '' };
const PHONE = '(min-height: 26em) and (max-width: 56.25em) and ((max-width: 34.99em) or (min-height: 31.01em) or (orientation: portrait)), (min-height: 26em) and (max-width: 64em) and (orientation: portrait)';
const SHORT = '(max-width: 34.99em) and (max-height: 25.99em)'; // Sem folha: o mapa e, a seguir, a lista. // Como em css/percurso.css: o mapa fica por cima e a lista é uma folha.
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const list = (items) => new Intl.ListFormat('pt', { type: 'conjunction' }).format(items);
const address = (filters) => to.search(toQuery(filters));
let origin = null; // Só em memória: a localização nunca é guardada.
const locate = () => new Promise((ok, fail) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), fail, { timeout: 10000 }) : fail());

/** Explica porque não há resultados certos e o que fazer. A ação depende da causa. */
export function noResults(filters, near, taxonomy) {
  const [only] = near.ignored.length === 1 ? near.ignored : [];
  const link = (label, f) => `<a class="botao botao-contorno" href="${esc(address(f))}">${esc(label)}</a>`;
  const box = (title, text, actions = '') => `<div class="sem-certos"><h3>${esc(title)}</h3><p>${esc(text)}</p>${actions && `<div class="sem-certos-acoes">${actions}</div>`}</div>`;
  if (!near.items.length) {
    const some = activeFilters(filters, taxonomy).length, help = supportLink();
    return box(filters.q ? `Nada encontrado para “${filters.q}”` : 'Nada encontrado', filters.q ? 'Confirme como está escrito, use menos palavras ou escolha uma área.' : 'Retire um filtro para ver mais opções.',
      `${some ? '<button type="button" class="botao botao-contorno" data-limpar-tudo>Limpar filtros</button>' : ''}<a class="ligacao" href="${help.href}">${esc(help.label)}</a>`) + (filters.q ? categoryLinks(taxonomy.categories) : '');
  }
  const count = plural(near.items.length, 'prestador corresponde', 'prestadores correspondem');
  if (only?.kind === 'aberto') return box('Ninguém está aberto agora', `${count} ao resto do pedido. Estão pela ordem em que abrem.`, link('Ver quem abre a seguir', near.filters));
  if (only?.kind === 'mapa') return box('Ninguém nesta zona do mapa', `${count} fora dela. Estão do mais perto para o mais longe.`, link('Mostrar os mais próximos', near.filters));
  if (only?.kind === 'zona' || only?.kind === 'concelho') {
    // Cada zona com resultados é um passo seguinte; nenhuma é escolhida pela pessoa.
    const zones = taxonomy.districts.map((d) => [d, near.items.filter((l) => l.district === d.id).length]).filter(([, n]) => n);
    return box(`Sem resultados ${only.where}`, `Há noutras zonas: ${list(zones.map(([d, n]) => `${n} ${inZone(d)}`))}.${Number.isFinite(near.items[0].distance) ? ' Estão do mais perto para o mais longe.' : ''}`,
      zones.slice(0, 4).map(([d]) => link(`Ver ${inZone(d)}`, { ...near.filters, distrito: d.id })).join(''));
  }
  const without = `Mostramos os mais próximos, sem contar com ${list(near.ignored.map((x) => x.text + (x.where ? ` (${x.where})` : '')))}.`;
  if (only?.kind === 'assunto') return box(`Ninguém oferece ${only.text} por agora`, `Mostramos quem trabalha em ${taxonomy.categories.find((c) => c.id === near.filters.cat).name}.`);
  if (only?.kind === 'modo') return box(`Sem resultados com atendimento ${only.text}`, `${count} com outra forma de atendimento.`, link('Ver qualquer atendimento', near.filters));
  if (only?.kind === 'cat') return box(`Sem resultados em ${only.text}`, `${count} noutros serviços.`, link('Procurar em todos os serviços', near.filters));
  return box(filters.q ? `Sem resultados certos para “${filters.q}”` : 'Sem resultados certos', without, only ? link(`Procurar só “${near.filters.q}”`, near.filters) : '');
}

export const searchView = { render(root, query) {
  const page = recall().pagina;
  let filters = checkFilters(fromQuery(query), data.taxonomy).filters, limit = recall().limite ?? PAGE;
  root.innerHTML = `<section class="procura"><div class="contentor"><div class="procura-texto"><h1 id="procura-titulo" tabindex="-1">Que serviço procura?</h1>
      <form class="procura-campo" role="search">${icon('pesquisar')}<input type="search" name="q" aria-labelledby="procura-titulo" value="${esc(filters.q)}" placeholder="Ex.: canalizador em Lisboa" enterkeyhint="search" autocomplete="off" maxlength="120"><button type="button" class="botao-icone" aria-label="Apagar o texto" hidden>${icon('fechar')}</button></form></div>${heroScene('cena-faixa')}</div></section>
    <div class="contentor pesquisa"><aside class="filtros-lado" aria-labelledby="filtros-lado-titulo"><h2 id="filtros-lado-titulo">Filtros</h2></aside>
    <pull-sheet><section class="resultados" aria-labelledby="total">
      <div class="pesquisa-barra"><button type="button" class="botao botao-suave abrir-filtros" aria-haspopup="dialog">${icon('filtros')}<span>Filtros</span></button>${chips('Filtros rápidos', QUICK)}<button type="button" class="botao botao-contorno ver-mapa">${icon('mapa')}<span></span></button></div>
      <div class="pesquisa-topo"><h2 class="total" id="total" tabindex="-1"></h2><span class="so-leitor" role="status" data-total></span><label class="ordenar"><span>Ordenar</span><select>${options(Object.entries(ORDERS).map(([id, name]) => ({ id, name })), filters.ordem, 'Sugestão')}</select></label></div>
      <p class="nota onde" role="status"></p><div class="ativos" role="group" aria-label="Filtros ativos"></div>
      <div class="explica"></div><div class="lista"></div><button type="button" class="botao botao-contorno mais" hidden>Mostrar mais</button></section></pull-sheet>
    <section class="pesquisa-mapa" aria-label="Mapa" hidden></section><button type="button" class="botao trocar-vista"></button>
    <dialog class="painel folha" aria-labelledby="filtros-titulo">${panelHeader({ id: 'filtros-titulo', title: 'Filtros' })}<div class="painel-corpo" data-desvanecer="y"></div><button type="button" class="botao mostrar" data-fechar></button></dialog></div>`;
  const $ = (s) => root.querySelector(s);
  const form = document.createElement('filter-form'), sheet = $('dialog'), cards = $('.lista'), aside = $('aside'), more = $('.mais'), field = $('.procura-campo input'), active = $('.ativos'), where = $('.onde');
  const here = root.firstElementChild; // Deixa de estar na página quando se muda de página.
  aside.append(form);
  startFilterForm(form, filters);
  const results = $('.pesquisa'), band = $('.procura'), folha = $('pull-sheet'), mapBox = $('.pesquisa-mapa'), swap = $('.trocar-vista'), phone = matchMedia(PHONE);
  let map = null, near = null;

  // O endereço espera por uma pausa na escrita: o Safari bloqueia muitas mudanças seguidas.
  const save = later(() => { if (recall().pagina === page) history.replaceState({ ...history.state, limite: limit, foco: '' }, '', address(filters)); }, 400);
  // Quem ouve a página só ouve o total quando para de escrever.
  const announce = later(() => { if (here.isConnected) $('[data-total]').textContent = $('.total').textContent; }, 500);
  const show = () => {
    const scoreOf = filters.ordem === 'avaliacao' ? rankings() : undefined;
    const found = searchListings(data.listings, filters, data.taxonomy, { origin, scoreOf });
    near = found.length ? null : nearest(data.listings, filters, data.taxonomy, { origin, scoreOf });
    const items = near?.items ?? found, total = plural(items.length, 'resultado', 'resultados');
    $('.total').textContent = !near ? total : items.length ? `${items.length} ${items.length === 1 ? 'aproximado' : 'aproximados'}` : 'Sem resultados';
    announce();
    $('.mostrar').textContent = !near ? `Ver ${total}` : items.length ? 'Ver os mais próximos' : 'Fechar';
    $('.ordenar').hidden = !!near || items.length < 2;
    $('.ordenar option').textContent = filters.perto && origin ? 'Mais perto' : 'Sugestão';
    $('.procura-campo button').hidden = !field.value;
    // “Aberto agora” e “Perto de mim” já têm o seu botão, que mostra se estão ligados.
    const on = activeFilters(filters, data.taxonomy).filter(({ key }) => !QUICK.some(([k]) => k === key));
    $('.abrir-filtros span').textContent = on.length ? `Filtros (${on.length})` : 'Filtros';
    active.innerHTML = on.map(({ key, label }) => `<button type="button" data-retirar="${key}" aria-label="${esc(label)}, retirar filtro">${esc(label)}${icon('fechar')}</button>`).join('')
      + (on.length || filters.aberto || filters.perto ? '<button type="button" class="ligacao" data-limpar-tudo>Limpar</button>' : '');
    syncChips($('.rapidos'), filters);
    more.hidden = items.length <= limit;
    $('.explica').innerHTML = near ? noResults(filters, near, data.taxonomy) : '';
    cards.classList.toggle('aproximados', !!near);
    renderListings(cards, items.slice(0, limit));
    if (filters.mapa) map?.show(filters, items, !!near);
    if (near && near.ignored.every((x) => ['palavras', 'assunto'].includes(x.kind))) hintSoon();
  };
  /** O que se escreveu pode ser uma freguesia, ou uma morada. Os nomes só se carregam se for preciso. */
  const hintSoon = later(() => { const asked = filters, lost = [...(near?.ignored ?? []).map((x) => x.text).join(' ').matchAll(/“([^”]+)”/g)].map(([, w]) => w); placeHint(asked, lost).then((html) => { if (html && here.isConnected && asked === filters) $('.explica').innerHTML = html; }).catch((e) => console.warn('Sítios:', e.message)); }, 350);
  /** Põe a página com ou sem mapa. O mapa fica no endereço, por isso voltar e partilhar funcionam. */
  const layout = () => {
    const on = !!filters.mapa;
    for (const el of [results, band]) el.classList.toggle('com-mapa', on);
    cards.classList.toggle('lista-grelha', on);
    mapBox.hidden = !on;
    $('.ver-mapa span').textContent = on ? 'Esconder mapa' : 'Mostrar mapa';
    if (on && !map) {
      map = searchMap(mapBox, { search: (patch) => { field.value = patch.q; change(patch); }, point: (ids) => cards.querySelectorAll('listing-card').forEach((c) => c.classList.toggle('apontado', ids.includes(c.dataset.id))) });
      // Um ponto escondido pela folha não pode ficar com o foco.
      mapBox.addEventListener('focusin', () => { if (folha.active && folha.level === 'alta') folha.level = 'meia'; });
    }
    folha.active = on && phone.matches;
    if (map) map.element.setAttribute('gestos', matchMedia(SHORT).matches ? 'pagina' : 'lado');
    mapBox.style.setProperty('--folha', `${folha.active ? folha.height : 0}px`);
    if (map) map.element.inset = { top: matchMedia('(min-width: 56.26em)').matches ? 48 : 0, bottom: folha.active ? folha.height : 0 };
    swapLabel();
  };
  const swapLabel = () => { const toList = filters.mapa && folha.level !== 'alta'; swap.innerHTML = `${icon(toList ? 'lista' : 'mapa')}<span>${toList ? 'Lista' : 'Mapa'}</span>`; };
  const toggleMap = () => { change({ mapa: filters.mapa ? '' : '1' }, { redraw: false }); };

  /** Muda filtros. typing: ainda está a escrever, por isso o endereço pode esperar. */
  const change = (patch, { typing = false, redraw = true } = {}) => {
    const before = filters, places = patch.distrito || patch.concelho || (patch.q !== undefined && parseQuery(patch.q, data.taxonomy).places.length);
    filters = { ...filters, ...patch };
    // Escolher um sítio substitui a zona do mapa.
    if (places && !patch.zona && ['q', 'distrito', 'concelho'].some((k) => filters[k] !== before[k])) filters.zona = '';
    if (filters.mapa !== before.mapa) layout();
    else limit = PAGE;
    if (redraw) form.value = filters;
    save();
    if (!typing) save.now();
    if (patch.perto === '') where.textContent = '';
    show();
    if (patch.perto && !origin) useLocation();
  };
  const useLocation = async () => {
    const chip = $('[data-nome=perto]');
    chip.setAttribute('aria-busy', 'true');
    where.textContent = 'A procurar a sua localização…';
    try {
      origin = await locate();
      if (here.isConnected) { where.textContent = filters.perto ? 'Do mais perto para o mais longe. A localização não é guardada.' : ''; show(); }
    } catch (e) {
      if (!here.isConnected || !filters.perto) return;
      change({ perto: '' });
      where.textContent = `${e?.code === 1 ? 'O navegador não deu acesso à localização.' : 'Não foi possível encontrar a sua localização.'} Escolha antes um distrito, nos filtros.`;
    } finally { chip.removeAttribute('aria-busy'); }
  };

  field.addEventListener('input', () => change({ q: field.value }, { typing: true, redraw: false }));
  field.addEventListener('change', () => save.now());
  $('.procura-campo').onsubmit = (e) => { e.preventDefault(); save.now(); $('.total').focus({ preventScroll: true }); $('.pesquisa').scrollIntoView({ block: 'nearest' }); };
  $('.procura-campo button').onclick = () => { field.value = ''; change({ q: '' }); field.focus(); };
  form.addEventListener('filtros', (e) => change(e.detail, { redraw: false }));
  $('.ordenar select').onchange = (e) => change({ ordem: e.target.value }, { redraw: false });
  $('.rapidos').onclick = (e) => {
    const { nome, valor } = e.target.dataset;
    if (nome) change({ [nome]: filters[nome] ? '' : valor }, { redraw: false });
  };
  $('.resultados').addEventListener('click', (e) => {
    const { retirar } = e.target.closest('[data-retirar]')?.dataset ?? {};
    if (retirar) change(dropFilter(filters, retirar));
    else if (e.target.closest('[data-limpar-tudo]')) change(CLEAR);
    else return;
    // O botão tocado desapareceu: o foco passa para o seguinte, ou para o total.
    (active.querySelector('button') ?? $('.total')).focus({ preventScroll: true });
  });
  $('.ver-mapa').onclick = () => { toggleMap(); if (scrollY > results.offsetTop) scrollTo({ top: 0, behavior: 'instant' }); };
  swap.onclick = () => {
    if (!filters.mapa) { toggleMap(); folha.level = 'meia'; scrollTo({ top: 0, behavior: 'instant' }); } else folha.level = folha.level === 'alta' ? 'meia' : 'alta';
    // A meia altura este botão desaparece: o foco passa para a pega, que faz o mesmo.
    if (!swap.checkVisibility()) folha.handle.focus({ preventScroll: true });
  };
  folha.addEventListener('altura', ({ detail }) => {
    swapLabel();
    if (!folha.active || recall().pagina !== page) return;
    remember({ folha: folha.getAttribute('altura') });
    if (detail.level === 'alta') return;
    mapBox.style.setProperty('--folha', `${detail.height}px`);
    if (map) map.element.inset = { bottom: detail.height };
  });
  mapBox.addEventListener('escolher', (e) => { if (folha.active && e.detail.by === 'pessoa') folha.level = 'baixa'; });
  // Por um evento da folha, e não pela janela: ao mudar de página, nada segura esta.
  let wasPhone = phone.matches, wasShort = matchMedia(SHORT).matches;
  folha.addEventListener('tamanho', () => { const short = matchMedia(SHORT).matches; if (phone.matches !== wasPhone || short !== wasShort) { wasPhone = phone.matches; wasShort = short; layout(); } });
  const cardAt = (e) => map?.highlight(e.target.closest('listing-card')?.dataset.id ?? null);
  for (const name of ['pointerover', 'focusin']) cards.addEventListener(name, cardAt);
  for (const name of ['pointerleave', 'focusout']) cards.addEventListener(name, () => map?.highlight(null));
  more.onclick = () => { const next = limit; limit += PAGE; remember({ limite: limit }); show(); cards.children[next]?.querySelector('a').focus(); };
  // O mesmo formulário muda de sítio: não há dois estados para sincronizar.
  $('.abrir-filtros').onclick = () => { $('.painel-corpo').append(form); sheet.showModal(); };
  sheet.addEventListener('close', () => aside.append(form));
  closeOnBackdrop(sheet);
  $('.resultados').addEventListener('click', () => save.now(), true);
  for (const area of [$('.resultados'), mapBox]) leaveTrail(area, () => ({ nome: 'Voltar aos resultados', hash: address(filters) }));
  if (recall().folha) folha.level = recall().folha;
  layout();
  show();
  restoreFocus(cards);
  if (filters.perto && !origin) useLocation();
  else if (filters.perto) where.textContent = 'Do mais perto para o mais longe. A localização não é guardada.';
} };

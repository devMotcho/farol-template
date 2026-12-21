import { data } from '../core/data.js';
import { announce, closeOnBackdrop, options } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { fromQuery, toQuery, searchListings } from '../core/search.js';
import { renderListings } from '../components/listing-card.js';
import { pageBand } from '../components/page-band.js';
const PAGE = 12;
const QUICK = [['aberto', '1', 'Aberto agora'], ['perto', '1', 'Perto de mim'], ['modo', 'domicilio', 'Ao domicílio'], ['modo', 'online', 'Online']];
let origin = null; // Só em memória: a localização nunca é guardada.
const locate = () => new Promise((ok, fail) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), fail, { timeout: 10000 }) : fail());
/** Garante que o concelho pertence ao distrito indicado no endereço. */
function clean(f) {
  const d = data.taxonomy.districts.find((x) => x.towns.some((t) => t.id === f.concelho));
  if (!d || (f.distrito && f.distrito !== d.id)) return { ...f, concelho: '' };
  return { ...f, distrito: d.id };
}
export const searchView = { title: 'Pesquisar', render(root, query) {
  let filters = clean(fromQuery(query)), limit = PAGE;
  root.innerHTML = `${pageBand('Serviços', 'Filtre por zona, horário e forma de atendimento.')}<div class="contentor pesquisa">
    <div class="pesquisa-topo"><p class="total" role="status"></p><button class="botao botao-contorno abrir-filtros">${icon('filtros')}<span>Filtros</span></button>
      <label class="ordenar"><span>Ordenar</span><select>${options([{ id: 'preco', name: 'Preço mais baixo' }, { id: 'nome', name: 'Nome' }], filters.ordem, 'Sugestão')}</select></label>
      <div class="rapidos" role="group" aria-label="Filtros rápidos">${QUICK.map(([n, v, l]) => `<button data-nome="${n}" data-valor="${v}">${l}</button>`).join('')}</div></div>
    <aside class="filtros-lado" aria-label="Filtros"></aside><section class="resultados"><h2 class="so-leitor">Resultados</h2><div class="lista"></div><button class="botao botao-contorno mais" hidden>Mostrar mais</button></section>
    <dialog class="painel folha" aria-labelledby="filtros-titulo"><header class="painel-topo"><h2 id="filtros-titulo">Filtros</h2><button class="botao-icone" data-fechar aria-label="Fechar">${icon('fechar')}</button></header><div class="painel-corpo"></div><button class="botao mostrar" data-fechar></button></dialog></div>`;
  const $ = (s) => root.querySelector(s);
  const form = document.createElement('filter-form'), sheet = $('dialog'), list = $('.lista'), aside = $('aside'), more = $('.mais');
  aside.append(form); form.value = filters;
  const save = () => { const q = toQuery(filters); history.replaceState(null, '', `#/pesquisar${q ? `?${q}` : ''}`); };
  const show = () => {
    const found = searchListings(data.listings, filters, data.taxonomy, { origin });
    const total = `${found.length} ${found.length === 1 ? 'resultado' : 'resultados'}`;
    $('.total').textContent = total;
    $('.mostrar').textContent = found.length ? `Ver ${total}` : 'Sem resultados';
    const active = Object.entries(filters).filter(([k, v]) => v && k !== 'ordem').length;
    $('.abrir-filtros span').textContent = active ? `Filtros (${active})` : 'Filtros';
    root.querySelectorAll('.rapidos button').forEach((b) => b.setAttribute('aria-pressed', filters[b.dataset.nome] === b.dataset.valor));
    more.hidden = found.length <= limit;
    if (found.length) return renderListings(list, found.slice(0, limit));
    list.innerHTML = '<div class="vazio"><h3>Nada encontrado com estes filtros</h3><p>Experimente outra zona ou retire um filtro.</p><button class="botao">Limpar filtros</button></div>';
    list.querySelector('button').onclick = () => { form.querySelector('[data-limpar]').click(); $('h1').focus(); };
  };
  const useLocation = async () => {
    try { origin = await locate(); if (root.contains(form)) show(); }
    catch {
      if (!root.contains(form)) return;
      filters.perto = ''; form.querySelector('[name=perto]').checked = false; save(); show();
      const text = 'Não foi possível obter a localização.';
      sheet.open ? form.error(text) : announce(text);
    }
  };
  form.addEventListener('filtros', (e) => { filters = { ...e.detail, ordem: filters.ordem }; limit = PAGE; save(); show(); if (filters.perto && !origin) useLocation(); });
  $('.ordenar select').onchange = (e) => { filters.ordem = e.target.value; save(); show(); };
  $('.rapidos').onclick = (e) => {
    const { nome, valor } = e.target.dataset;
    if (!nome) return;
    const field = form.querySelector(`[name=${nome}]`);
    if (field.type === 'checkbox') field.checked = !field.checked; else field.value = field.value === valor ? '' : valor;
    field.dispatchEvent(new Event('input', { bubbles: true }));
  };
  more.onclick = () => { const next = limit; limit += PAGE; show(); list.children[next]?.querySelector('a').focus(); };
  // O mesmo formulário muda de sítio: não há dois estados para sincronizar.
  $('.abrir-filtros').onclick = () => { $('.painel-corpo').append(form); sheet.showModal(); };
  sheet.addEventListener('close', () => aside.append(form));
  closeOnBackdrop(sheet);
  show();
  if (filters.perto && !origin) useLocation();
} };

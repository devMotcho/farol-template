// O mapa da página Pesquisar: o que mostra, para onde olha e como se liga à lista.
import { config } from '../config.js';
import { data, loadPlaces } from '../core/data.js';
import { esc } from '../core/dom.js';
import { geocodeAddress } from '../core/geocode.js';
import { boundsFromText, boundsOf, boundsToText, distanceKm, joinBounds } from '../core/geo.js';
import { inZone, parseQuery, pointOf, toQuery, withoutPlaces } from '../core/search.js';
import { to } from '../routes.js';
import { mapPointOf, startMap } from '../wiring.js';
import { recall, remember } from '../../components/page-transition/page-transition.js';
let follow = false; // “Atualizar ao mover o mapa”: vale até fechar a página.

/** Códigos dos concelhos escolhidos, nos filtros ou no texto. Vazio: o país todo. Função pura. */
export function areaCodes(filters, taxonomy) {
  const places = filters.distrito || filters.concelho ? [filters] : parseQuery(filters.q, taxonomy).places;
  return places.flatMap((p) => (taxonomy.districts.find((d) => d.id === p.distrito)?.towns ?? []).filter((t) => !p.concelho || t.id === p.concelho).map((t) => t.code)).filter(Boolean);
}
/**
 * box: onde fica o mapa · search(patch): muda os filtros · point(ids): realça cartões da lista.
 * Devolve { show(filters, items, near), highlight(id), element }.
 */
export function searchMap(box, { search, point }) {
  box.innerHTML = `<area-map gestos="lado"></area-map><div class="mapa-acoes"><button type="button" class="botao mapa-procurar" hidden>Procurar nesta zona</button>
      <label class="mapa-seguir"><input type="checkbox"${follow ? ' checked' : ''}><span>Atualizar ao mover o mapa</span></label></div>
    <div class="mapa-espera" role="status" tabindex="-1"><p>A abrir o mapa…</p></div>`;
  const map = box.querySelector('area-map'), again = box.querySelector('.mapa-procurar'), wait = box.querySelector('.mapa-espera');
  const page = recall().pagina, keep = (patch) => { if (recall().pagina === page) remember(patch); }; // Ao mudar de página, o histórico já é da outra.
  const size = () => `${map.clientWidth}x${map.clientHeight}`;
  let state = 'fechado', last = null, looking = '', filters = {}, shown = new Map();
  const searchHere = () => {
    const zona = boundsToText(map.bounds);
    again.hidden = true;
    looking = `zona ${zona}`; // Já é o que se vê: não é preciso mexer no mapa.
    search({ zona, distrito: '', concelho: '', q: withoutPlaces(filters.q, data.taxonomy) });
  };
  const open = async () => {
    // Quem tocou em “Tentar novamente” não fica sem foco quando o botão desaparece.
    const retry = wait.contains(document.activeElement);
    state = 'a abrir';
    wait.hidden = false;
    if (retry) wait.focus({ preventScroll: true });
    wait.innerHTML = '<p>A abrir o mapa…</p>';
    try {
      await startMap(map);
      if (!map.isConnected) return;
      state = 'aberto';
      const { ponto } = recall();
      if (wait.contains(document.activeElement)) map.stage.focus({ preventScroll: true });
      wait.hidden = true;
      if (last) draw(...last);
      if (ponto && shown.has(ponto)) map.select(ponto);
    } catch (e) {
      console.warn('Mapa:', e.message);
      state = 'fechado';
      wait.innerHTML = '<p>Não foi possível abrir o mapa. A lista tem os mesmos resultados.</p><button type="button" class="botao botao-contorno">Tentar novamente</button>';
      wait.querySelector('button').onclick = open;
      if (document.activeElement === wait) wait.querySelector('button').focus({ preventScroll: true });
    }
  };
  const look = (codes, points, near) => {
    const zone = boundsFromText(filters.zona), area = codes.length && map.boundsOfShapes(codes);
    if (zone) return map.fit(zone, { exact: true });
    if (area) {
      // Sem ninguém na zona, mostra também os mais próximos dela.
      const middle = { lat: (area.south + area.north) / 2, lng: (area.west + area.east) / 2 };
      const close = near ? boundsOf(points.toSorted((a, b) => distanceKm(middle, a) - distanceKm(middle, b)).slice(0, 2)) : null;
      return map.fit(close ? joinBounds([area, close]) : area);
    }
    map.fit(boundsOf(points));
  };
  function draw(next, items, near) {
    const codes = areaCodes(next, data.taxonomy), points = items.map(mapPointOf).filter(Boolean);
    filters = next;
    shown = new Map(items.map((l) => [l.id, l]));
    map.area = next.zona ? [] : codes;
    map.points = points;
    const wanted = next.zona ? `zona ${next.zona}` : codes.length ? `area ${codes}${near ? ' perto' : ''}` : `pontos ${points.map((p) => p.id).sort()}`;
    if (wanted === looking) return;
    const { vista } = recall(), first = !looking;
    looking = wanted;
    again.hidden = true;
    look(codes, points, near);
    // A vista guardada é a que estava, seja qual for o motivo. Noutro tamanho de ecrã, só vale a que a pessoa escolheu.
    if (first && vista && (vista.moved || vista.size === size())) map.restore(vista, { moved: vista.moved });
    else keep({ vista: null });
  }
  map.addEventListener('parar', ({ detail: { place, moved } }) => keep({ vista: { ...place, moved, size: size() } }));
  map.addEventListener('mover', () => {
    if (follow) searchHere(); else again.hidden = false;
  });
  map.addEventListener('centrar', () => { again.hidden = true; });
  map.addEventListener('ampliar', (e) => box.parentElement.classList.toggle('so-mapa', e.detail.on));
  map.addEventListener('apontar', (e) => point(e.detail.ids));
  map.addEventListener('escolher', (e) => {
    const at = pointOf(shown.get(e.detail.id), data.taxonomy);
    map.circles = at?.radius ? [at] : [];
    keep({ ponto: e.detail.id });
  });
  map.addEventListener('fechar', () => { map.circles = []; if (map.isConnected) keep({ ponto: null }); });
  again.onclick = () => { searchHere(); map.stage.focus({ preventScroll: true }); };
  box.querySelector('input').onchange = (e) => { follow = e.target.checked; if (follow && !again.hidden) searchHere(); };
  return {
    element: map,
    show(...args) { last = args; if (state === 'aberto') draw(...args); else if (state === 'fechado') open(); },
    highlight(id) { if (state === 'aberto') map.highlight = id; },
  };
}
const address = (filters) => to.search(toQuery(filters));
/** “canalizador em Izeda”: Izeda é uma freguesia. Diz em que concelho fica e leva lá. Devolve HTML, ou vazio. */
export async function placeHint(filters, lost = []) {
  const text = String(filters.q ?? '').trim();
  let [, what = '', where = text] = text.match(/^(.*?)(?:^|\s)(?:em|no|na|nos|nas)\s+(.+)$/i) ?? [];
  const towns = data.taxonomy.districts.flatMap((d) => d.towns.map((t) => ({ ...t, distrito: d.id })));
  const { geocoder } = await loadPlaces();
  if (where === text) {
    // “torneira Izeda”: sem “em”, só conta um nome completo, no fim, e que não diga nada ao resto da pesquisa.
    const said = text.split(/\s+/), from = said.findIndex((w, i) => i > 0 && lost.includes(w) && geocoder.exact(said.slice(i).join(' ')).length);
    if (from > 0) { what = said.slice(0, from).join(' '); where = said.slice(from).join(' '); }
  }
  const known = geocoder.exact(where), found = (known.length || where === text ? known : geocoder.search(where)).filter((p) => p.town).slice(0, 4);
  const link = (label, patch) => `<a class="botao botao-contorno" href="${esc(address({ ...filters, q: what.trim(), zona: '', ...patch }))}">${esc(label)}</a>`;
  const box = (title, note, links) => `<div class="sem-certos"><h3>${esc(title)}</h3><p>${esc(note)}</p><div class="sem-certos-acoes">${links}</div></div>`;
  if (found.length) {
    // Paredes é um concelho e uma freguesia desse concelho: é um sítio só. O concelho vem primeiro.
    const homes = new Map();
    for (const p of found) { const home = towns.find((t) => t.code === p.town); if (home && !homes.has(home.id)) homes.set(home.id, { ...p, home }); }
    const own = [...homes.values()], [one] = own;
    if (!one) return '';
    const go = own.map((p) => link(`Ver ${inZone(p.home)}`, { distrito: p.home.distrito, concelho: p.home.id })).join('');
    if (own.length > 1) return box(`Há mais do que um sítio chamado ${one.name}`, `${own.map((p) => p.label).join(' · ')}. Escolha o concelho.`, go);
    return box(one.kind === 'concelho' ? `${one.name} é um concelho` : `${one.name} fica no concelho de ${one.home.name}`, 'A pesquisa faz-se por concelho.', go);
  }
  const [exact] = await geocodeAddress(where, { endpoint: config.map.endpoint });
  if (!exact) return '';
  const zona = boundsToText({ south: exact.lat - .05, west: exact.lng - .07, north: exact.lat + .05, east: exact.lng + .07 });
  return box(exact.name, exact.approx ? 'Localização aproximada.' : 'Morada encontrada.', link('Ver perto desta morada', { zona, distrito: '', concelho: '', mapa: '1' }));
}

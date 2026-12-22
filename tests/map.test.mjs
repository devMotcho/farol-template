// Mapa: formas, projeção, sobreposição e nomes de sítios. Só contas, sem navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as geo from '../js/core/geo.js';
import { createGeocoder, geocodeAddress } from '../js/core/geocode.js';
import { activeFilters, checkFilters, fromQuery, nearest, parseQuery, pointOf, searchListings, toQuery, withoutPlaces } from '../js/core/search.js';
import { normalizeData } from '../js/core/data.js';
import { followGestures } from '../components/map/map-gestures.js';
// Prestadores e categorias fixos, para a lógica não depender dos dados do negócio. Os limites são os do site.
const load = (f, folder = 'tests/dados') => JSON.parse(readFileSync(new URL(`../${folder}/${f}.json`, import.meta.url)));
const raw = load('mapa/concelhos', 'data'), places = load('mapa/localidades', 'data'), tax = load('taxonomy');
const { listings } = normalizeData({ listings: load('listings'), taxonomy: tax });
const { arcs, shapes, borders } = geo.readTopology(raw), geocoder = createGeocoder(places);
const close = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} ≠ ${b}`);
const BRAGANCA = { lat: 41.806, lng: -6.757 }, SIZE = { width: 800, height: 600 };

test('projeção: ida e volta, e a escala conhecida do equador', () => {
  for (const p of [BRAGANCA, { lat: 32.65, lng: -16.91 }, { lat: 0, lng: 0 }]) { const q = geo.unproject(geo.project(p)); close(q.lat, p.lat); close(q.lng, p.lng); }
  assert.deepEqual(geo.project({ lat: 0, lng: 0 }), { x: 0.5, y: 0.5 });
  close(geo.metresPerPixel(0, 0), 156543.03, 0.01);
});
test('ampliar não mexe no ponto do rato', () => {
  const view = geo.fitBounds({ south: 41, west: -7.5, north: 42, east: -6.2 }, SIZE), at = { x: 123, y: 456 };
  const before = geo.toWorld(view, at), after = geo.toWorld(geo.zoomAround(view, view.zoom + 2.3, at), at);
  close(before.x, after.x, 1e-12); close(before.y, after.y, 1e-12);
  const moved = geo.toScreen(geo.pan(view, 30, -20), geo.toWorld(view, at));
  close(moved.x, 153); close(moved.y, 436);
});
test('enquadrar: cabe tudo, dentro das margens', () => {
  const b = { south: 41, west: -7.5, north: 42, east: -6.2 }, padding = { top: 40, bottom: 200, left: 10, right: 60 }, view = geo.fitBounds(b, SIZE, { padding });
  const a = geo.toScreen(view, geo.project({ lat: b.north, lng: b.west })), z = geo.toScreen(view, geo.project({ lat: b.south, lng: b.east }));
  assert.ok(a.x >= 9.9 && a.y >= 39.9 && z.x <= 740.1 && z.y <= 400.1, JSON.stringify([a, z]));
  const seen = geo.boundsOfView(view, padding);
  assert.ok(seen.south <= b.south + 1e-9 && seen.north >= b.north - 1e-9 && seen.west <= b.west + 1e-9 && seen.east >= b.east - 1e-9);
  // Um só ponto não amplia sem fim.
  assert.equal(geo.fitBounds(geo.boundsOf([BRAGANCA]), SIZE, { max: 12 }).zoom, 12);
});
test('a vista fica dentro do país e a passagem começa e acaba no sítio certo', () => {
  const view = geo.keepInside({ ...SIZE, x: 0, y: 0, zoom: 99 }, { south: 30, west: -32, north: 43, east: -6 }, [4, 14]);
  assert.equal(view.zoom, 14);
  close(geo.unproject(view).lat, 43); close(geo.unproject(view).lng, -32);
  const to = { ...view, zoom: 6, x: 0.45, y: 0.4 };
  for (const [t, end] of [[0, view], [1, to]]) { const m = geo.between(view, to, t); close(m.x, end.x); close(m.y, end.y); close(m.zoom, end.zoom); }
});
test('limites no endereço: vão e voltam, e o que não faz sentido é recusado', () => {
  const b = { south: 41.2, west: -7.31, north: 41.95, east: -6.19 };
  assert.equal(geo.boundsToText(b), '41.2,-7.31,41.95,-6.19');
  assert.deepEqual(geo.boundsFromText(geo.boundsToText(b)), b);
  for (const t of ['', null, '1,2,3', '41,-7,40,-6', '41,-6,42,-7', 'a,b,c,d', '41,-7,99,-6', '1e1,2,3,4', '<img>,1,2,3', '41,-7,42,-6,1']) assert.equal(geo.boundsFromText(t), null, String(t));
});
test('distância e pontos válidos', () => {
  close(geo.distanceKm({ lat: 38.72, lng: -9.14 }, { lat: 41.15, lng: -8.61 }), 274, 3);
  assert.ok(!geo.isPoint({ lat: '41', lng: -6 }) && !geo.isPoint({ lat: 91, lng: 0 }) && !geo.isPoint(null) && geo.isPoint(BRAGANCA));
});

test('os 308 concelhos leem-se, com fronteiras entre distritos', () => {
  assert.equal(shapes.length, 308);
  assert.equal(new Set(shapes.map((s) => s.group)).size, 29);
  const count = (k) => borders.filter((b) => b.kind === k).length;
  assert.ok(count('exterior') > 50 && count('grupo') > 100 && count('interior') > 300);
  assert.equal(borders.length, arcs.length);
});
test('cada localidade cai no seu concelho', () => {
  const wrong = places.concelhos.filter(([id, , , lat, lng]) => geo.shapeAt(shapes, { lat, lng })?.id !== id).map((c) => c[1]);
  assert.ok(wrong.length <= 3, wrong.join(', ')); // Limites simplificados: uma sede junto à margem pode falhar.
  assert.equal(geo.shapeAt(shapes, BRAGANCA).name, 'Bragança');
  assert.equal(geo.shapeAt(shapes, { lat: 41.65, lng: -5.9 }), null, 'Espanha');
  assert.equal(geo.shapeAt(shapes, { lat: 38, lng: -12 }), null, 'mar');
});
test('o contorno de um distrito não tem as fronteiras de dentro', () => {
  const own = shapes.filter((s) => s.group === 'Bragança'), outline = new Set(geo.outlineOf(own)), kind = new Map(borders.map((b) => [b.arc, b.kind]));
  assert.equal(own.length, 12);
  assert.ok(outline.size && [...outline].every((a) => kind.get(a) !== 'interior'));
});
test('simplificar guarda as pontas e nunca foge mais do que o permitido', () => {
  const arc = arcs.reduce((a, b) => (b.length > a.length ? b : a)), by = 1e-5, less = geo.simplify(arc, by);
  assert.ok(less.length < arc.length / 2);
  assert.deepEqual([...less.slice(0, 2), ...less.slice(-2)], [...arc.slice(0, 2), ...arc.slice(-2)]);
  assert.equal(geo.simplify(arc.slice(0, 4), 1).length, 4);
});
test('partir um troço pela terra vizinha separa costa e fronteira', () => {
  const runs = geo.splitBy(Float64Array.from([0, 0, 1, 0, 2, 0, 3, 0]), [Float64Array.from([1.2, -1, 9, -1, 9, 1, 1.2, 1])]);
  assert.deepEqual(runs.map((r) => [r.inside, [...r.points]]), [[false, [0, 0, 1, 0]], [true, [1, 0, 2, 0, 3, 0]]]);
});

const box = (id, x, y = 0) => ({ id, x, y, w: 50, h: 30 });
const mark = (id, x, y = 0, n = 1) => ({ ...box(id, x, y), items: Array.from({ length: n }, (_, i) => `${id}${i}`) });
test('marcas: nada fica por baixo de outra, e juntas têm todos os resultados', () => {
  // 28 pontos como os do distrito de Bragança: muitos na cidade, os outros espalhados.
  const items = Array.from({ length: 28 }, (_, i) => mark(`p${i}`, i < 12 ? 300 + (i * 7) % 23 : (i * 97) % 640, i < 12 ? 80 + (i * 5) % 17 : (i * 61) % 560, i % 9 === 0 ? 2 : 1));
  const marks = geo.clusterPoints(items), all = marks.flatMap((m) => m.items);
  assert.equal(all.length, items.flatMap((i) => i.items).length);
  assert.equal(new Set(all).size, all.length);
  for (const a of marks) for (const b of marks) if (a !== b) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2, `${a.id} toca em ${b.id}`);
  assert.ok(marks.some((m) => m.items.length === 1), 'os preços ficam onde cabem');
  // Mover o mapa não muda nada.
  assert.deepEqual(geo.clusterPoints(items.map((i) => ({ ...i, x: i.x + 1234, y: i.y - 77 }))).map((m) => m.items.length), marks.map((m) => m.items.length));
});
test('pontos no mesmo sítio juntam-se, pela ordem', () => {
  const g = geo.groupPoints([{ id: 1, lat: 41.8, lng: -6.76 }, { id: 2, lat: 41.9, lng: -6.7 }, { id: 3, lat: 41.80001, lng: -6.76 }, { id: 4 }]);
  assert.deepEqual(g.map((x) => x.items.map((i) => i.id)), [[1, 3], [2]]);
});
test('nomes no mapa não se tapam e desviam-se dos preços', () => {
  const shown = geo.placeNames([box('a', 0), box('b', 10), box('c', 100)], { avoid: [box('x', 100)], shifts: [0, -40] });
  assert.deepEqual(shown.map((s) => [s.id, s.y]), [['a', 0], ['b', -40], ['c', -40]]);
  assert.deepEqual(geo.placeNames([box('a', 0), box('b', 10)]).map((s) => s.id), ['a']);
  // Ao lado, quando acima e abaixo não dá.
  const [beside] = geo.placeNames([box('a', 0)], { avoid: [box('x', 0)], side: 60 });
  assert.ok(Math.abs(beside.x - box('a', 0).x) >= 30);
});
test('um sítio na água, junto à costa, é do concelho mais próximo', () => {
  const calheta = places.concelhos.find((c) => c[1] === 'Calheta de São Jorge'), point = { lat: calheta[3], lng: calheta[4] };
  assert.equal(geocoder.reverse(point, shapes)?.name, 'Calheta de São Jorge');
  for (const [, name, , lat, lng] of places.concelhos) assert.ok(geocoder.reverse({ lat, lng }, shapes), name);
  assert.equal(geocoder.reverse({ lat: 38, lng: -12 }, shapes), null, 'mar alto');
});
test('a escala usa números redondos', () => {
  for (const m of [3, 47, 950]) { const s = geo.scaleBar(m); assert.ok(s.width <= 90 && s.width > 30 && /^[125]0*$/.test(String(s.metres)), JSON.stringify(s)); }
});

const labels = (q, o) => geocoder.search(q, o).map((p) => p.label);
test('nomes de sítios: sem acentos, e os repetidos explicam-se', () => {
  assert.equal(geocoder.search('mirandela')[0].town, '0407');
  assert.deepEqual(labels('LAGOA').slice(0, 2), ['Lagoa, Faro', 'Lagoa, Ilha de São Miguel']);
  assert.equal(geocoder.search('Lagoa, São Miguel')[0].district, 'Ilha de São Miguel');
  assert.deepEqual(labels('braganca').slice(0, 2), ['Bragança', 'Distrito de Bragança']);
  assert.deepEqual(labels('Rio de Onor'), ['Aveleda e Rio de Onor, Bragança']);
  assert.equal(geocoder.search('Madeira')[0].label, 'Ilha da Madeira');
  assert.ok(labels('Vilar').length > 1 && new Set(labels('Vilar')).size === labels('Vilar').length);
  assert.ok(geocoder.search('Bragança').every((p) => p.approx));
});
test('um engano só se corrige quando é seguro', () => {
  assert.equal(labels('Mirandella')[0], 'Mirandela');
  assert.equal(labels('Bargança')[0], 'Bragança');
  for (const q of ['xpto', 'canalizador', 'Moar', '', 'a', null]) assert.deepEqual(labels(q), [], String(q));
  assert.deepEqual(geocoder.exact('mirande'), []);
});
test('de coordenadas para concelho', () => {
  assert.deepEqual([geocoder.reverse(BRAGANCA, shapes).name, geocoder.reverse(BRAGANCA, shapes).approx], ['Bragança', false]);
  assert.equal(geocoder.reverse({ lat: 41.65, lng: -5.9 }, shapes), null);
  assert.equal(geocoder.reverse(BRAGANCA).approx, true);
});
test('morada exata: só com servidor, no corpo do pedido, e uma falha não estraga a página', async () => {
  let asked;
  const get = async (url, o) => { asked = [url, o.method, o.body]; return { ok: true, json: async () => ({ results: [{ name: 'Rua A, 1', lat: 41.8, lng: -6.7, exact: true }, { name: 'sem sítio' }] }) }; };
  assert.deepEqual(await geocodeAddress('Rua A 1', { get }), []);
  assert.equal(asked, undefined);
  assert.deepEqual((await geocodeAddress(' Rua A 1 ', { endpoint: '/g', get })).map((r) => [r.name, r.approx]), [['Rua A, 1', false]]);
  assert.deepEqual(asked, ['/g', 'POST', '{"q":"Rua A 1"}']);
  assert.deepEqual(await geocodeAddress('x', { endpoint: '/g', get: async () => { throw new Error('rede'); } }), []);
});

const zones = (q) => parseQuery(q, tax).places.map((p) => p.concelho || p.distrito), words = (q) => parseQuery(q, tax).words;
test('zonas: todos os distritos, ilhas e concelhos, com ids e códigos certos', () => {
  const towns = tax.districts.flatMap((d) => d.towns);
  assert.deepEqual([tax.districts.length, towns.length, new Set(towns.map((t) => t.id)).size], [29, 308, 308]);
  assert.deepEqual(towns.map((t) => t.code).sort(), shapes.map((s) => s.id).sort());
  for (const d of tax.districts) for (const t of d.towns) assert.equal(shapes.find((s) => s.id === t.code).group, d.name, t.name);
});
test('uma palavra do dia a dia não se confunde com um concelho', () => {
  for (const q of ['pintar paredes', 'cópia de chaves', 'tomar conta do cão', 'caminha para cão', 'guarda de animais', 'velas para festa', 'mesa em madeira', 'madeira', 'cuidar da horta', 'reparar tábua', 'mesa redondo', 'retirar espinho do cão', 'paredes', 'limpeza de lagos', 'batalha de som', 'ponte', 'sever', 'mesão']) assert.deepEqual(zones(q), [], q);
  assert.deepEqual(words('pintar paredes'), ['pintar', 'paredes']);
});
test('com a preposição, ou o nome completo, já é um concelho', () => {
  for (const [q, z] of [['canalizador em Mirandela', 'mirandela'], ['pintor em paredes', 'paredes'], ['canalizador na guarda', 'guarda'], ['eletricista em chaves', 'chaves'], ['Tomar', 'tomar'], ['festas em Mesão Frio', 'mesao-frio'], ['canalizador em Sever do Vouga', 'sever-do-vouga'], ['pintor em Mira', 'mira'], ['pintor em Alvito', 'alvito'], ['pintor em Monforte', 'monforte'], ['pintor em Moura', 'moura'], ['pintor em Vagos', 'vagos'], ['pintor em Nelas', 'nelas'], ['pintor em Ponte de Lima', 'ponte-de-lima'], ['pintor na Madeira', 'madeira'], ['Canalizador Chaves', 'chaves'], ['canalizador em Macedo', 'macedo-de-cavaleiros']]) assert.deepEqual(zones(q), [z], q);
  assert.deepEqual(zones('pintor em Lagoa').sort(), ['lagoa', 'lagoa-sao-miguel']);
  assert.deepEqual(zones('pintor em Lagoa, Faro'), ['lagoa']);
  assert.deepEqual(zones('pintor em Lagoa, Ilha de São Miguel'), ['lagoa-sao-miguel']);
});
test('retirar a zona do texto guarda o resto', () => {
  assert.equal(withoutPlaces('canalizador em Mirandela', tax), 'canalizador');
  assert.equal(withoutPlaces('Explicações online no Porto e em Braga', tax), 'Explicações online');
  assert.equal(withoutPlaces('pintar paredes', tax), 'pintar paredes');
});

test('os dados do site: cada prestador tem um sítio válido, dentro do seu concelho', () => {
  const { taxonomy, listings: own } = normalizeData({ listings: load('listings', 'data'), taxonomy: load('taxonomy', 'data') });
  const code = new Map(taxonomy.districts.flatMap((d) => d.towns.map((t) => [t.id, t.code])));
  for (const l of own) {
    const at = pointOf(l, taxonomy);
    if (!at) continue; // Sem coordenadas nem concelho, não aparece no mapa.
    assert.ok(geo.isPoint(at), l.name);
    // Arredondado a cerca de 1 km, um ponto junto ao limite pode cair do outro lado.
    if (code.get(l.town)) assert.ok(geo.shapeNear(shapes.filter((s) => s.id === code.get(l.town)), at, l.exact ? .2 : 2), `${l.name} fora de ${l.town}`);
  }
});
test('privacidade: só é exato quem o pede; o resto é arredondado', () => {
  const towns = { districts: [{ id: 'd', name: 'D', towns: [{ id: 't', name: 'T', lat: 41.5, lng: -7.5 }] }] };
  const own = normalizeData({ taxonomy: towns, listings: [{ id: '1', name: 'A', town: 't', lat: 41.80561, lng: -6.75449 }, { id: '2', name: 'B', lat: 41.80561, lng: -6.75449, exact: true }, { id: '3', name: 'C', town: 't' }, { id: '4', name: 'D', lat: 200, lng: 'x', exact: true }] }).listings;
  const at = own.map((l) => pointOf(l, towns));
  assert.deepEqual(at[0], { lat: 41.81, lng: -6.75, exact: false, radius: 1000 });
  assert.deepEqual(at[1], { lat: 41.80561, lng: -6.75449, exact: true, radius: 0 });
  assert.deepEqual([at[2].lat, at[2].exact, at[2].radius > 1000], [41.5, false, true]);
  assert.equal(at[3], null);
});
test('procurar numa zona do mapa: filtra, tem nome e fica no endereço', () => {
  const f = fromQuery('zona=41.7,-6.9,41.9,-6.6&mapa=1&cat=casa');
  assert.deepEqual(fromQuery(toQuery(f)), f);
  assert.deepEqual(searchListings(listings, f, tax).map((l) => l.name).sort(), ['Cano da Serra', 'Casa Arrumada', 'Lume Elétrico']);
  assert.deepEqual(activeFilters(f, tax).map((x) => x.key), ['cat', 'zona']);
  assert.deepEqual(checkFilters(fromQuery('zona=9,9,1,1&mapa=sim'), tax).invalid.sort(), ['mapa', 'zona']);
});
test('zona vazia: diz que é da zona e mostra primeiro os mais próximos', () => {
  const near = nearest(listings, fromQuery('q=canalizador&zona=41.45,-6.6,41.55,-6.4'), tax);
  assert.deepEqual(near.ignored.map((x) => x.kind), ['mapa']);
  assert.equal(near.filters.zona, '');
  assert.deepEqual(near.items.slice(0, 2).map((l) => l.name), ['Água Vai', 'Cano da Serra']);
});
test('pesquisa: percebe o problema, e não só o nome da profissão', () => {
  const first = (q) => searchListings(listings, fromQuery(toQuery({ q })), tax)[0]?.specialty;
  for (const [q, specialty] of [['torneira a pingar', 'canalizacao'], ['pinga', 'canalizacao'], ['cano entupido', 'canalizacao'], ['sanita entupida', 'canalizacao'], ['torneira avariada', 'canalizacao'], ['sem luz', 'eletricidade'], ['luz', 'eletricidade'], ['tomada queimada', 'eletricidade'], ['ecrã partido', 'telemoveis'], ['não tenho internet', 'redes'], ['computador lento', 'computadores'], ['furo na bicicleta', 'oficina-bicicletas'], ['carro avariado', 'oficina-auto'], ['passear o cão', 'passeios'], ['trabalhos de casa', 'estudo']]) assert.equal(first(q), specialty, q);
  assert.ok(searchListings(listings, fromQuery('q=avariada'), tax).length);
});
test('sem ninguém no concelho pedido: os mais próximos primeiro, com a distância até lá', () => {
  const near = nearest(listings, fromQuery('q=torneira em Mirandela'), tax);
  assert.ok(near.items.length && near.items.every((l) => l.from === 'de Mirandela' && Number.isFinite(l.distance)));
  assert.deepEqual(near.items.map((l) => l.distance), near.items.map((l) => l.distance).toSorted((a, b) => a - b));
  close(near.items[0].distance, geo.distanceKm(tax.districts.flatMap((d) => d.towns).find((t) => t.id === 'mirandela'), pointOf(near.items[0], tax)));
  // Quem pediu “Perto de mim” vê a distância até si.
  const own = nearest(listings, fromQuery('q=torneira em Mirandela&perto=1'), tax, { origin: { lat: 38.7, lng: -9.1 } });
  assert.ok(own.items.every((l) => l.from === undefined));
});
test('“pintura em paredes” é um pedido em Paredes, e não duas palavras', () => {
  const near = nearest(listings, fromQuery('q=pintura em paredes'), tax);
  assert.deepEqual(near.ignored.map((x) => [x.kind, x.where]), [['zona', 'em Paredes']]);
  assert.ok(near.items.every((l) => l.from === 'de Paredes'));
});
test('gestos: levantar um de três dedos continua a ampliar com os outros dois', (t) => {
  const on = {}, listen = (name, fn) => { on[name] = fn; }, said = [];
  Object.assign(globalThis, { addEventListener: listen, removeEventListener() {} });
  t.after(() => { delete globalThis.addEventListener; delete globalThis.removeEventListener; });
  const area = { addEventListener: listen, removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0 }), setPointerCapture() {}, toggleAttribute() {}, removeAttribute() {}, contains: () => true };
  followGestures(area, { skip: '.x', free: () => true, on: { grab() {}, end() {}, move() {}, throw() {}, tap() {}, zoom: (by) => said.push(by) } });
  const send = (type, pointerId, clientX, clientY = 0) => on[type]({ type, pointerId, clientX, clientY, pointerType: 'touch', button: 0, buttons: 1, timeStamp: 0, target: { closest: () => null } });
  send('pointerdown', 1, 0); send('pointerdown', 2, 100); send('pointerdown', 3, 50, 80);
  send('pointerup', 1, 0);
  const jump = said.length;
  send('pointermove', 2, 100);
  assert.equal(said.length, jump + 1);
  close(said.at(-1), 0); // Os dois que ficam não saltam.
  send('pointermove', 2, 180);
  assert.ok(said.at(-1) > .3);
});
test('pesquisa: "a luz foi abaixo" aproxima-se de um eletricista, e não de quem se chama Luz', () => {
  const found = nearest(listings, fromQuery('q=a luz foi abaixo'), tax);
  assert.equal(found.items[0].specialty, 'eletricidade');
  assert.equal(searchListings(listings, fromQuery('q=luz de sala'), tax)[0].name, 'Luz de Sala', 'o nome completo continua a encontrar a pessoa');
});

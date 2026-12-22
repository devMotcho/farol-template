import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as search from '../js/core/search.js';
import * as dataModule from '../js/core/data.js';
import { localReply } from '../js/core/assistant-engine.js';
import { contrast, readableBrand } from '../js/core/color.js';
globalThis.HTMLElement ??= class {};
globalThis.customElements ??= { define() {} };
const { searchListings, fromQuery, toQuery, isOpen, openStatus } = search;
/** Dados fixos: a lógica não depende do que o negócio puser em data/. */
const load = (f, folder = 'tests/dados') => JSON.parse(readFileSync(new URL(`../${folder}/${f}.json`, import.meta.url)));
/** Os dados do site. Aqui só se confirma a forma. */
const live = (f) => load(f, 'data');
const listings = load('listings'), tax = load('taxonomy');
const find = (f, o) => searchListings(listings, f, tax, o);
const names = (q) => find({ q }).map((x) => x.name);
const same = (q, expected) => assert.deepEqual(names(q).sort(), [...expected].sort(), q);
/** Hora de Lisboa. Em dezembro coincide com UTC; 21 de dezembro de 2026 é segunda-feira. */
const at = (day, time) => new Date(`2026-12-${day}T${time}:00Z`);

test('pesquisa ignora acentos e maiúsculas', () => assert.equal(names('LICAO')[0], 'Lição Aberta'));
test('filtros combinam-se', () => assert.deepEqual(find({ cat: 'casa', distrito: 'lisboa' }).map((x) => x.name), ['Torneira Certa', 'Cano Direito', 'Luz Certa']));
test('filtros sobrevivem ao URL', () => { const f = fromQuery('q=a%26b&cat=casa'); assert.equal(f.q, 'a&b'); assert.deepEqual(fromQuery(toQuery(f)), f); });
test('perto ordena por distância', () => assert.equal(find({ perto: '1' }, { origin: { lat: 41.15, lng: -8.61 } })[0].town, 'porto'));
test('ordenação por preço', () => { const p = find({ ordem: 'preco' }).map((x) => x.priceFrom); assert.deepEqual(p, [...p].sort((a, b) => a - b)); });

test('pesquisa encontra profissões', () => {
  same('canalizador', ['Cano Direito', 'Cano da Serra', 'Torneira Certa', 'Água Vai']);
  same('canalizador em Lisboa', ['Cano Direito', 'Torneira Certa']);
  same('Preciso de um canalizador em Lisboa', ['Cano Direito', 'Torneira Certa']);
  same('canalizador em Bragança', ['Cano da Serra', 'Água Vai']);
  same('canalizador em Mogadouro', ['Água Vai']);
  same('eletricista', ['Fio Terra', 'Luz Certa', 'Lume Elétrico', 'Ferro e Fio']);
  same('pintor', ['Parede Nova', 'Tinta Fresca']);
  same('fotógrafo', ['Luz de Sala', 'Retrato ao Frio']);
  same('telemóvel', ['Ecrã Inteiro', 'Vidro Novo']);
  same('carro', ['Roda Viva', 'Chave Catorze', 'Planalto Motor']);
  same('professor', find({ cat: 'aulas' }).map((x) => x.name));
  same('professora', names('professor'));
  same('apoio escolar em Braga', ['Caderno Azul']);
  same('explicações online', find({ cat: 'aulas', modo: 'online' }).map((x) => x.name));
});
test('pesquisa não promete o que ninguém oferece', () => {
  for (const q of ['veterinário', 'canalizador em Braga', 'canalizador em Aveiro', 'cabeleireiro']) same(q, []);
});
test('pesquisa compara inícios de palavras e plurais', () => {
  for (const q of ['cão', 'cães', 'caes']) { assert.ok(names(q).includes('Casota Feliz'), q); assert.ok(!names(q).includes('Torneira Certa'), q); }
  same('canaliz', names('canalizador'));
  same('bicicleta', ['Pedal Norte', 'Quilómetro Zero', 'Volta e Meia', 'Roda do Miradouro']);
  same('animal', names('animais'));
  assert.ok(!names('casa').includes('Casota Feliz'));
});
test('zonas escritas na pesquisa', () => {
  same('serviços em Lisboa', names('Lisboa'));
  same('Lisboa', find({ distrito: 'lisboa' }).map((x) => x.name));
  same('Sintra, Lisboa', ['Bit a Bit']);
  same('Vila Nova de Gaia', ['Rede Fina', 'Bigodes']);
  same('bicicletas em Porto e Loulé', ['Pedal Norte', 'Quilómetro Zero']);
  assert.ok(names('lisb').includes('Torneira Certa'));
});
test('ordem: nome, palavras próprias e só depois resumo ou categoria', () => {
  const t = { categories: [{ id: 'c', name: 'Violino' }], districts: [] };
  const l = [{ id: 'd', name: 'D', category: 'c' }, { id: 'r', name: 'R', summary: 'Violino' }, { id: 'k', name: 'K', keywords: ['violino'] }, { id: 'n', name: 'Violino' }];
  assert.deepEqual(searchListings(l, { q: 'violinos' }, t).map((x) => x.id), ['n', 'k', 'd', 'r']);
});
test('cada especialidade dos dados existe, com ilustração', async () => {
  const { specialtyScenes } = await import('../components/illustration/specialties.js');
  const { specialties } = live('taxonomy');
  for (const l of live('listings').filter((x) => x.specialty)) {
    const s = specialties.find((x) => x.id === l.specialty);
    assert.equal(s?.category, l.category, l.name);
    assert.ok(specialtyScenes[s.id], s.id);
  }
});
test('nome com uma localidade continua a ser encontrado', () => {
  const l = [{ id: 'x', name: 'Padaria Lisboa', district: 'porto' }];
  assert.equal(searchListings(l, { q: 'padaria lisboa' }, tax).length, 1);
});
test('filtros inválidos são identificados', () => {
  const r = search.checkFilters(fromQuery('q=gato&cat=zzz&distrito=lisboa&concelho=braga&modo=voar&aberto=sim&ordem=preco'), tax);
  assert.deepEqual(r.invalid.sort(), ['aberto', 'cat', 'concelho', 'modo']);
  assert.deepEqual(r.filters, fromQuery('q=gato&distrito=lisboa&ordem=preco'));
  assert.equal(search.checkFilters(fromQuery('concelho=sintra'), tax).filters.distrito, 'lisboa');
});

const reply = (m) => localReply(m, tax, listings);
const opened = (m, i = 0) => find(fromQuery(reply(m).actions[i].href.split('?')[1])).map((x) => x.name);
test('assistente e pesquisa dão a mesma resposta', () => {
  for (const q of ['canalizador', 'Preciso de um canalizador em Lisboa', 'eletricista', 'pintor', 'professor', 'fotógrafo', 'telemóvel', 'carro', 'cão', 'explicador em Guimarães', 'Explicações online', 'apoio escolar em Braga', 'Casamento', 'aulas em Porto e Coimbra']) {
    assert.ok(names(q).length, q);
    assert.deepEqual(opened(q), names(q), q);
    assert.match(reply(q).text, new RegExp(`^Encontrei ${names(q).length} `), q);
  }
});
test('assistente diz quando não há', () => {
  const r = reply('canalizador em Braga');
  assert.match(r.text, /^Não encontrei “canalizador” em Braga/);
  assert.deepEqual(opened('canalizador em Braga'), names('canalizador'));
  assert.match(reply('eletricista no Porto').text, /no Porto/);
  assert.match(reply('explicador em Sintra, Lisboa').text, /^Não encontrei “explicador” em Sintra/);
  assert.match(reply('veterinário').text, /^Não encontrei “veterinário”/);
  assert.match(reply('veterinário').actions[0].href, /cat=animais/);
  assert.match(reply('canalizador em Aveiro').text, /^Não encontrei “canalizador” em Aveiro/);
  assert.match(reply('cabeleireiro em Lisboa').text, /^Não encontrei “cabeleireiro” em Lisboa/);
});
test('assistente ignora só o que não reconhece', () => {
  assert.deepEqual(opened('aulas para duas pessoas'), names('aulas'));
  assert.deepEqual(opened('festa temática'), names('festa'));
  assert.deepEqual(opened('quanto custa um pintor'), names('pintor'));
});
test('assistente encaminha para apoio e ajuda', () => {
  for (const q of ['quero falar com uma pessoa', 'apoio', 'Falar com o apoio', 'apoio ao cliente', 'preciso de apoio']) assert.equal(reply(q).actions[0].href, '#/apoio', q);
  assert.match(reply('mudar a cor').text, /aparência/);
  assert.match(reply('onde estão os guardados').actions[0].href, /guardados/);
  assert.match(reply('preços').text, /desde/);
  assert.match(reply('xpto').text, /Não percebi/);
});

const week = { hours: { days: [1, 2], from: 9, to: 18 } };
const split = { hours: [{ days: [1, 2, 3, 4, 5], from: '09:30', to: '13:00' }, { days: [1, 2, 3, 4, 5], from: '14:30', to: '19:00' }] };
const night = { hours: [{ days: [5, 6], from: '20:00', to: '02:00' }] };
const text = (l, day, time) => openStatus(l, at(day, time)).text;
test('horário respeita dia e hora de fecho', () => {
  assert.equal(isOpen(week, at(21, '17:59')), true);
  assert.equal(isOpen(week, at(21, '18:00')), false);
  assert.equal(isOpen(week, at(20, '12:00')), false);
});
test('estado indica a próxima abertura', () => {
  assert.equal(text(week, 21, '08:00'), 'Abre às 9h');
  assert.equal(text(week, 21, '19:00'), 'Abre amanhã às 9h');
  assert.equal(text(week, 22, '19:00'), 'Abre segunda às 9h');
});
test('horário com pausa e minutos', () => {
  assert.equal(text(split, 21, '09:29'), 'Abre às 9h30');
  assert.equal(text(split, 21, '10:00'), 'Aberto até às 13h');
  assert.equal(text(split, 21, '13:00'), 'Abre às 14h30');
  assert.equal(text(split, 21, '15:00'), 'Aberto até às 19h');
});
test('horário depois da meia-noite', () => {
  assert.equal(text(night, 25, '23:00'), 'Aberto até às 2h');
  assert.equal(text(night, 26, '01:59'), 'Aberto até às 2h');
  assert.equal(text(night, 26, '02:00'), 'Abre às 20h');
  assert.equal(text(night, 27, '01:00'), 'Aberto até às 2h'); // Sábado à noite passa para domingo, o início da semana.
  assert.equal(text(night, 25, '01:00'), 'Abre às 20h');
  assert.equal(text({ hours: { days: [1], from: 9, to: 1 } }, 21, '10:00'), 'Aberto até à 1h');
  assert.equal(text({ hours: { days: [1], from: 9, to: 24 } }, 21, '10:00'), 'Aberto até à meia-noite');
});
test('horário contínuo', () => {
  assert.equal(text({ hours: { days: [0, 1, 2, 3, 4, 5, 6], from: 0, to: 24 } }, 21, '10:00'), 'Aberto 24 horas');
  assert.equal(text({ hours: [{ days: [1], from: 9, to: 24 }, { days: [2], from: 0, to: 3 }] }, 21, '10:00'), 'Aberto até às 3h');
});
test('horário usa o fuso do prestador', () => {
  const now = new Date('2026-07-06T08:30:00Z'); // Segunda-feira: 9h30 em Lisboa, 8h30 nos Açores.
  assert.equal(openStatus(week, now).text, 'Aberto até às 18h');
  assert.equal(openStatus({ ...week, timeZone: 'Atlantic/Azores' }, now).text, 'Abre às 9h');
  assert.equal(openStatus({ ...week, timeZone: 'Lua/Mar' }, now).text, 'Aberto até às 18h');
});
test('horário em falta ou inválido não aparece', () => {
  for (const hours of [undefined, null, {}, [], 'x', { days: [1], from: '9:75', to: 18 }, { days: [9], from: 9, to: 18 }, { days: [1], from: 9 }]) {
    assert.deepEqual(openStatus({ hours }, at(21, '10:00')), { open: false, text: '' });
    assert.equal(isOpen({ hours }, at(21, '10:00')), false);
  }
});
test('tabela de horário', async () => {
  const { dayHours } = await import('../js/core/hours.js');
  assert.deepEqual(dayHours(split, 1), ['9h30 às 13h', '14h30 às 19h']);
  assert.deepEqual(dayHours(night, 6), ['20h às 2h']);
  assert.deepEqual(dayHours(week, 0), []);
});

const partial = [{ id: 'a', name: 'Só Nome' }, { id: 'b', name: 'Torto', category: 'nada', district: 'nada', town: 'nada', modes: 'online', priceFrom: 'abc', hours: 'sempre', phone: 912345678 }, { id: 3, name: 'Com Preço', category: 'casa', town: 'sintra', priceFrom: '15' }];
const clean = (raw) => {
  const warn = console.warn, warnings = [];
  console.warn = (...a) => warnings.push(a.join(' '));
  try { return { ...dataModule.normalizeData(raw), warnings }; } finally { console.warn = warn; }
};
test('dados incompletos são normalizados', () => {
  const d = clean({ listings: [...partial, { name: 'Sem id' }, { id: 'z' }, null], taxonomy: tax, faq: [{ q: 'P', a: 'R' }, { q: 'P' }], partners: [{ name: 'N' }, {}] });
  assert.deepEqual(d.listings.map((l) => l.id), ['a', 'b', '3']);
  assert.equal(d.warnings.length, 1);
  assert.deepEqual([d.listings[1].category, d.listings[1].district, d.listings[1].modes, d.listings[1].priceFrom, d.listings[1].phone], ['', '', [], null, '912345678']);
  assert.deepEqual([d.listings[2].district, d.listings[2].priceFrom], ['lisboa', 15]);
  assert.deepEqual([d.faq.length, d.partners.length], [1, 1]);
  assert.equal(clean({ listings: live('listings'), taxonomy: live('taxonomy'), faq: live('faq'), partners: live('partners') }).warnings.length, 0);
});
test('listas vazias ou em falta não falham', () => {
  for (const raw of [{}, { listings: null, taxonomy: null, faq: null, partners: null }, { listings: [], taxonomy: {}, faq: [], partners: [] }]) {
    const d = clean(raw);
    assert.deepEqual([d.listings, d.faq, d.partners, d.taxonomy], [[], [], [], { categories: [], specialties: [], districts: [] }]);
    assert.deepEqual(searchListings(d.listings, { q: 'canalizador em Lisboa' }, d.taxonomy), []);
    assert.ok(localReply('canalizador em Lisboa', d.taxonomy, d.listings).text);
  }
});
test('pesquisa, páginas e cartões aceitam dados incompletos', async () => {
  const d = clean({ listings: partial, taxonomy: tax });
  Object.assign(dataModule.data, { listings: d.listings, taxonomy: d.taxonomy });
  for (const l of [partial, d.listings]) {
    const get = (f, o) => searchListings(l, f, tax, o).map((x) => String(x.id));
    assert.equal(get({ ordem: 'preco' }).length, 3);
    if (l === d.listings) assert.equal(get({ ordem: 'preco' })[0], '3');
    assert.deepEqual(get({ aberto: '1' }), []);
    assert.deepEqual(get({ q: 'nome' }), ['a']);
    const near = searchListings(l, { perto: '1' }, tax, { origin: { lat: 38, lng: -9 } });
    assert.equal(String(near[0].id), '3');
    assert.ok(near.every((x) => x.distance === undefined || Number.isFinite(x.distance)));
  }
  const { cardHtml } = await import('../components/listing-card/listing-card.js');
  const { cardOf, placeOf } = await import('../js/wiring.js');
  const { homeFacts, serviceSlides } = await import('../js/views/home.js');
  assert.equal(placeOf(d.listings[0]), '');
  const html = [...d.listings, ...partial].map((l) => cardHtml(cardOf(l))).join('') + JSON.stringify([homeFacts(d), serviceSlides(d)]);
  assert.doesNotMatch(html, /NaN|undefined|null|Infinity|desde <strong> /);
  assert.equal((html.match(/desde <strong>/g) ?? []).length, 2);
});

/** O que não pode estar num ficheiro público, por prestador. */
const exposed = (list) => list.filter((l) => l.exact !== true).flatMap((l) => [
  ...['lat', 'lng'].filter((k) => Math.abs(Number(l[k]) * 100 - Math.round(Number(l[k]) * 100)) > 1e-6).map((k) => `${l.name}: ${k} ${l[k]} tem mais de 2 casas decimais`),
  ...(String(l.address ?? '').trim() ? [`${l.name}: tem morada`] : []),
]);
test('data/listings.json não expõe onde fica quem não pediu para mostrar a morada', () => {
  assert.equal(exposed([{ name: 'A', lat: 41.8061, lng: -6.76 }, { name: 'B', address: 'Rua X, 1' }, { name: 'C', lat: 41.81, lng: -6.76 }, { name: 'D', exact: true, lat: 41.80612, lng: -6.75, address: 'Rua X' }, { name: 'E' }]).length, 2);
  assert.deepEqual(exposed(live('listings')), [], 'Este ficheiro é público: qualquer pessoa o abre, mesmo que a página não mostre tudo. Arredonde as coordenadas a 2 casas e retire a morada. Se o prestador quiser mostrar o sítio certo, ponha "exact": true.');
});
test('a morada só passa para as páginas com exact', () => {
  const of = (l) => clean({ listings: [{ id: 'a', name: 'A', address: 'Rua X, 1', ...l }], taxonomy: tax }).listings[0].address;
  assert.deepEqual([of({ lat: 38.7, lng: -9.1 }), of({ exact: false }), of({ exact: 'sim' }), of({ exact: true }), of({ exact: true, lat: 38.71234, lng: -9.1 })], ['', '', '', 'Rua X, 1', 'Rua X, 1']);
});
test('a primeira pintura usa a aparência de defaults', async () => {
  const { config } = await import('../js/config.js'), { THEMES } = await import('../js/core/theme.js');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), [tag] = html.match(/<html[^>]*>/);
  for (const k of ['theme', 'mode', 'radius', 'text']) assert.ok(tag.includes(`data-${k}="${config.defaults[k]}"`), `Em index.html, <html> tem de ter data-${k}="${config.defaults[k]}", como em defaults, no js/config.js. Senão, a página abre com outra aparência e muda a seguir.`);
  const color = config.defaults.brandColor || THEMES.find((t) => t.id === config.defaults.theme).colors[0];
  assert.ok(html.includes(`<meta name="theme-color" content="${color}">`), `Em index.html, theme-color tem de ser ${color}, a cor do tema de defaults.`);
});

test('cor personalizada fica legível', () => { assert.ok(contrast(readableBrand('#ffff00'), '#ffffff') >= 7); assert.equal(readableBrand('red'), ''); });
test('ficheiros offline existem', () => { const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8'); for (const [, f] of sw.matchAll(/'\.\/([^']+)'/g)) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f); });

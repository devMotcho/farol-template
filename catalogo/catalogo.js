import '../components/index.js';
import { config } from '../js/config.js';
import { homeFacts, serviceSlides } from '../js/views/home.js';
import { appCard } from '../components/app-card/app-card.js';
import { socialLinks } from '../components/social-links/social-links.js';
import { accordion } from '../components/accordion/accordion.js';
import { chips } from '../components/chips/chips.js';
import { compare } from '../components/compare/compare.js';
import { emptyState } from '../components/empty-state/empty-state.js';
import { field, requiredNote, watchFields } from '../components/field/field.js';
import { helpBanner } from '../components/help-banner/help-banner.js';
import { hero } from '../components/hero/hero.js';
import { brandMark, categoryScene, sceneSet } from '../components/illustration/illustration.js';
import { pageBand } from '../components/page-band/page-band.js';
import { changePage } from '../components/page-transition/page-transition.js';
import { calm } from '../components/reveal/reveal.js';
import { startScrollFade } from '../components/scroll-fade/scroll-fade.js';
import { grade, rating, ratingInput } from '../components/rating/rating.js';
import { segmented } from '../components/segmented/segmented.js';
import { steps } from '../components/steps/steps.js';
import { statusTag, tag } from '../components/tag/tag.js';
import { streamReply } from '../js/core/assistant-engine.js';
import { chatOptions, createSession, memoryStore } from '../js/core/chat-session.js';
import { data, loadData } from '../js/core/data.js';
import { announce, esc } from '../js/core/dom.js';
import { openStatus } from '../js/core/hours.js';
import { createThread } from '../js/core/reviews-session.js';
import { startTheme } from '../js/core/theme.js';
import { isInternal } from '../js/routes.js';
import { categoryLinks, mapPointOf, renderListings, startFilterForm, startMap, startSearchBox, startShell, startSupportForm, supportLink, supportMenu } from '../js/wiring.js';

const listing = () => data.listings[0];
const at = (hour) => new Date(2026, 11, 21, hour);
const FIELDS = [
  { name: 'nome', label: 'Nome', required: true, placeholder: 'Ex.: Ana Silva', autocomplete: 'name', max: 80 },
  { name: 'titulo', label: 'Título do pedido', max: 40, counter: true, placeholder: 'Ex.: Torneira a pingar' },
  { name: 'email', type: 'email', label: 'Email', required: true, placeholder: 'Ex.: ana@exemplo.pt' },
  { name: 'telefone', type: 'tel', label: 'Telefone', placeholder: 'Ex.: 912 345 678' },
  { name: 'site', type: 'url', label: 'Página web', placeholder: 'Ex.: www.exemplo.pt' },
  { name: 'segredo', type: 'password', label: 'Palavra-passe', autocomplete: 'off', min: 8, hint: 'Pelo menos 8 caracteres.' },
  { name: 'pessoas', type: 'number', label: 'Número de pessoas', min: 1, max: 20, hint: 'Entre 1 e 20.', placeholder: 'Ex.: 4' },
  { name: 'valor', type: 'money', label: 'Valor máximo', min: 0, placeholder: 'Ex.: 25,50' },
  { name: 'postal', type: 'postal', label: 'Código postal', placeholder: 'Ex.: 1000-205' },
  { name: 'nif', type: 'nif', label: 'NIF', hint: '9 algarismos.' },
  { name: 'dia', type: 'date', label: 'Dia' },
  { name: 'hora', type: 'time', label: 'Hora' },
  { name: 'zona', type: 'select', label: 'Zona', required: true, options: [['lisboa', 'Lisboa'], ['porto', 'Porto']] },
  { name: 'foto', type: 'file', label: 'Fotografia', accept: 'image/*', maxMb: 5, hint: 'Imagem até 5 MB.' },
  { name: 'local', type: 'choice', label: 'Onde prefere?', required: true, options: [['casa', 'Ao domicílio'], ['loja', 'Nas instalações']] },
  { name: 'dias', type: 'checks', label: 'Que dias prefere?', hint: 'Pode escolher vários.', options: [['semana', 'Dias úteis'], ['sabado', 'Sábado']] },
  { name: 'mensagem', type: 'textarea', label: 'Mensagem', required: true, max: 300, placeholder: 'Ex.: A torneira pinga desde ontem' },
  { name: 'aceito', type: 'checkbox', label: 'Aceito ser contactado sobre este pedido', required: true },
];
// [pasta, nome, para que serve, exemplo, código, em linha?]
const items = [
  ['button', 'Botão', 'Uma ação ou uma ligação de destaque. Use um principal por zona.', () => '<button class="botao">Principal</button><button class="botao botao-contorno">Secundário</button><button class="botao botao-suave">Suave</button><button class="botao" disabled>Indisponível</button><button class="ligacao">Ligação</button>', '<button class="botao botao-contorno">Secundário</button>', true],
  ['field', 'Campo', 'Todos os tipos de campo, com obrigatório, exemplo, contador e erro.', () => `<form class="cat-form" novalidate>${requiredNote()}${FIELDS.map(field).join('')}<button class="botao">Verificar</button></form>`, "field({ name: 'nome', label: 'Nome', required: true, placeholder: 'Ex.: Ana Silva' })"],
  ['tag', 'Etiqueta e estado', 'Informação curta que ajuda a comparar.', () => statusTag(openStatus(listing(), at(11))) + statusTag(openStatus(listing(), at(22))) + tag('Nas instalações') + tag('Online'), "statusTag({ open: true, text: 'Aberto até às 18h' }) + tag('Online')", true],
  ['notice', 'Aviso', 'Confirma uma ação sem a interromper.', () => '<button class="botao botao-contorno" data-aviso>Mostrar aviso</button><p class="demo">Nota de contexto dentro da página.</p>', "announce('Serviço guardado')", true],
  ['scroll-fade', 'Esbatimento de scroll', 'Mostra que há mais conteúdo na direção em que a margem se esbate.', () => `<div data-desvanecer="x" class="cat-fila">${Array.from({ length: 14 }, (_, i) => `<span class="botao botao-suave">Item ${i + 1}</span>`).join('')}</div>`, '<div data-desvanecer="x">…</div>'],
  ['reveal', 'Entrada com movimento', 'Os blocos surgem quando chegam ao ecrã. Uma só vez, sem atrasar a leitura.', () => '<button class="botao botao-contorno" data-repetir>Repetir</button><p class="demo">Este bloco surge com movimento.</p>', '<section data-revelar>…</section>', true],
  ['illustration', 'Ilustração', 'Cenas originais que seguem as cores do tema.', () => `<div class="cat-cena">${categoryScene('animais')}</div><div class="cat-cena">${categoryScene('mobilidade')}</div>`, "categoryScene('animais')", true],
  ['segmented', 'Escolha segmentada', 'Uma opção entre poucas, todas à vista.', () => `<form>${segmented({ name: 'exemplo', legend: 'Texto', options: [['a', 'Normal'], ['b', 'Grande'], ['c', 'Maior']], value: 'a' })}</form>`, "segmented({ name, legend, options, value })"],
  ['chips', 'Filtros rápidos', 'Ligam e desligam filtros frequentes com um toque.', () => chips('Exemplo', [['aberto', '1', 'Aberto agora'], ['perto', '1', 'Perto de mim'], ['modo', 'online', 'Online']]), "chips('Filtros rápidos', [['aberto', '1', 'Aberto agora']])"],
  ['panel', 'Painel', 'Tarefa curta sem sair da página. No telemóvel, sobe da margem inferior.', () => '<button class="botao botao-contorno" data-abrir="tema">Abrir painel</button>', '<dialog class="painel" aria-labelledby="id">…</dialog>'],
  ['accordion', 'Perguntas', 'Respostas que se abrem uma a uma.', () => accordion(data.faq.slice(0, 2)), 'accordion([{ q, a }])'],
  ['empty-state', 'Estado vazio', 'Explica porque não há nada e o que fazer a seguir.', () => emptyState({ title: 'Nada encontrado', text: 'Experimente outra zona.', action: { label: 'Limpar filtros' } }), 'emptyState({ title, text, action })'],
  ['category-card', 'Cartão de categoria', 'Entrada visual para um grupo de serviços.', () => categoryLinks(data.taxonomy.categories, () => 4), 'categoryGrid([{ id, name, href, icon, total }])'],
  ['listing-card', 'Cartão de prestador', 'O essencial para comparar e avançar.', () => '<p class="nota">Em linhas</p><div class="lista" data-lista></div><p class="nota">Em colunas, com .lista-grelha</p><div class="lista lista-grelha" data-lista></div>', '<div class="lista lista-grelha"></div>  →  renderCards(container, listings)'],
  ['map', 'Mapa', 'Formas geográficas, pontos com preço e cartão de detalhe, sem serviços externos.', () => '<area-map class="cat-mapa" sem-aumentar></area-map>', 'map.options = { map, home, credit, card }; map.points = [{ id, lat, lng, label, name }]'],
  ['pull-sheet', 'Folha deslizante', 'No telemóvel, põe a lista por cima do mapa e deixa ajustar a altura.', () => '<pull-sheet><p class="nota">Em ecrã estreito, o atributo ativa transforma este bloco numa folha com pega.</p></pull-sheet>', '<pull-sheet ativa><section>…</section></pull-sheet>'],
  ['rating', 'Classificação', 'Uma nota de 1 a 5: média, nota de uma pessoa e escolha.', () => `${rating({ average: 4.6, count: 18 })}${grade(3)}<form>${ratingInput({ name: 'nota', label: 'A sua nota' })}</form>`, 'rating({ average: 4.6, count: 18 })', true],
  ['reviews', 'Avaliações', 'Média, quantas há em cada nota e o que cada pessoa escreveu. Este exemplo não guarda nada.', () => '<div data-avaliacoes></div>', '<review-thread></review-thread>'],
  ['comments', 'Comentários', 'Um fio com respostas a um nível. Este exemplo não guarda nada.', () => '<div data-comentarios></div>', '<comment-thread></comment-thread>'],
  ['gallery', 'Galeria', 'Imagens em mosaico. Toque numa para a ver em grande, ou abra todas.', () => '<image-gallery nome="Imagens de exemplo"></image-gallery>', 'gallery.images = [{ src, alt, caption, group, width, height }]'],
  ['compare', 'Comparação', 'Duas ou três opções lado a lado, com a mesma informação na mesma linha.', () => compare({ label: 'Comparação de 2 prestadores', items: [{ name: 'Torneira Certa' }, { name: 'Fio Terra' }], rows: [{ name: 'Preço', values: ['desde 35 €', 'desde 40 €'] }, { name: 'Zona', values: ['Lisboa', 'Porto'] }] }), 'compare({ label, items, rows })'],
  ['page-band', 'Faixa de página', 'Título das páginas interiores.', () => pageBand('Serviços', 'Filtre por zona e horário.'), "pageBand('Serviços', 'Filtre por zona.')"],
  ['hero', 'Abertura', 'Primeira mensagem da página inicial.', () => hero('Quem resolve, perto de si.', 'Tudo num só sítio.'), "hero(título, texto, '<search-box></search-box>')"],
  ['steps', 'Passos', 'Sequência em que a ordem importa.', () => steps('Como funciona', [['pesquisar', 'Procure', 'Escolha a zona.'], ['guardar', 'Compare', 'Guarde os que interessam.'], ['apoio', 'Contacte', 'Faça um pedido.']]), 'steps(título, [[ícone, título, texto]])'],
  ['help-banner', 'Faixa de ajuda', 'Saída para quem não sabe como continuar.', () => helpBanner('Precisa de ajuda?', 'Fale connosco.', supportLink()), 'helpBanner(título, texto, { label, href })'],
  ['service-carousel', 'Carrossel de serviços', 'Percorre os serviços um a um. Escolha pelo nome, com as setas ou a deslizar.', () => '<service-carousel></service-carousel>', 'carousel.items = [{ id, name, text, points, href, action }]'],
  ['partner-list', 'Rede de parceiros', 'Mostra parceiros e associados, em filas que se movem e se podem arrastar.', () => '<partner-list></partner-list>', "element.partners = [{ name, area, kind: 'parceiro', logo, href }]"],
  ['fact-explorer', 'Explorador de factos', 'Abre um facto de cada vez, com o número em destaque.', () => '<fact-explorer></fact-explorer>', 'element.facts = [{ question, value, unit, text, action }]'],
  ['app-card', 'Cartão da app', 'Leva às lojas de iPhone e Android, ou avisa que está para breve.', () => appCard({ title: 'Leve o Farol consigo', text: 'Tudo no telemóvel.', app: config.app, scenes: ['casa', 'animais'] }), 'appCard({ title, text, points, app: config.app, scenes })'],
  ['social-links', 'Redes sociais', 'Diz o que se encontra em cada rede.', () => socialLinks({ title: 'Continue a conversa', text: 'Novidades e bastidores.', items: config.social }), 'socialLinks({ title, text, items: config.social })'],
  ['search-box', 'Caixa de pesquisa', 'Começa uma pesquisa a partir da página inicial.', () => '<search-box></search-box>', "box.options = { categories, districts }; box.addEventListener('procurar', (e) => e.detail)"],
  ['filter-form', 'Filtros', 'Refina resultados e atualiza-os logo.', () => '<filter-form></filter-form>', "form.options = { categories, districts, modes }; form.value = {}; form.addEventListener('filtros', (e) => e.detail)"],
  ['support-form', 'Pedido', 'Recolhe o mínimo para responder a alguém.', () => '<support-form></support-form>', 'form.options = { endpoint, subjects, record }'],
  ['help-menu', 'Menu de apoio', 'As formas de falar com a equipa, sem sair da página.', () => '<help-menu></help-menu>', "menu.options = { label, title, hours, status, options: [{ icon, label, note, href }] }", (el) => { el.querySelector('help-menu').options = supportMenu(); }],
  ['navigation', 'Navegação', 'Cabeçalho, barra inferior e rodapé. Veja-os a funcionar no site.', () => '<a class="botao botao-contorno" href="index.html">Abrir o site</a>', '<app-header></app-header>'],
  ['side-nav', 'Sidebar', 'Menu que entra da esquerda. Fecha com o botão, ao tocar fora, com Escape ou a deslizar.', () => '<button class="botao botao-contorno" data-abrir="menu">Abrir sidebar</button>', '<button data-abrir="menu">Menu</button>'],
  ['page-transition', 'Passagem entre páginas', 'A direção do movimento diz para onde se foi.', () => [['direita', 'Separador à direita'], ['esquerda', 'Separador à esquerda'], ['entrar', 'Abrir detalhe'], ['sair', 'Voltar'], ['menu', 'A partir da sidebar'], ['menu-volta', 'Voltar à página anterior']].map(([k, l]) => `<button class="botao botao-suave" data-passar="${k}">${l}</button>`).join(''), "changePage(transitionKind({ from, to, back, menu }), () => { /* trocar o conteúdo */ })", true],
  ['theme-panel', 'Painel de aparência', 'Tema, modo, cantos, texto e cor da marca.', () => '<button class="botao botao-contorno" data-abrir="tema">Abrir aparência</button>', '<button data-abrir="tema">Aparência</button>'],
  ['chat', 'Conversa', 'Pergunta e resposta, com o texto a chegar aos poucos. Este exemplo não guarda nada.', () => '<div class="cat-conversa" data-conversa></div>', '<chat-view></chat-view>'],
  ['assistant-panel', 'Assistente', 'A conversa num painel, por cima de qualquer página.', () => '<button class="botao botao-contorno" data-abrir="assistente">Abrir assistente</button>', '<button data-abrir="assistente">Assistente</button>'],
];
startTheme();
startShell();
document.querySelector('.cat-topo .logotipo')?.replaceWith(document.createRange().createContextualFragment(brandMark()));
startScrollFade();
const main = document.querySelector('main');
// As ligações do site (#/…) abrem o site; as do catálogo ficam aqui.
addEventListener('hashchange', () => { if (isInternal(location.hash)) location.href = `index.html${location.hash}`; });
try {
  await loadData();
  document.querySelector('.cat > nav').innerHTML = items.map(([id, name]) => `<a href="#${id}">${esc(name)}</a>`).join('');
  main.innerHTML = `<h1>Componentes</h1><p class="cat-intro">Exemplos a funcionar. Mude o tema para ver como cada um se adapta.</p>${items.map(([id, name, use, demo, code, inline]) => `<section class="cat-item" id="${id}"><h2>${esc(name)}</h2><p>${esc(use)}</p><div class="cat-demo${inline ? ' linha' : ''}">${demo()}</div><pre data-desvanecer="x" tabindex="0" aria-label="Código: ${esc(name)}"><code>${esc(code)}</code></pre><p class="nota">Especificação: <code>components/${id}/README.md</code></p></section>`).join('')}`;
  main.querySelectorAll('[data-lista]').forEach((list) => renderListings(list, data.listings.slice(0, list.matches('.lista-grelha') ? 3 : 2)));
  // Conversa à parte, só em memória: não mistura o exemplo com as conversas da pessoa.
  main.querySelector('[data-conversa]').append(Object.assign(document.createElement('chat-view'), { session: createSession({ saved: memoryStore(), reply: streamReply }), options: chatOptions() }));
  const example = (tag, session) => Object.assign(document.createElement(tag), { session });
  main.querySelector('[data-avaliacoes]').append(example('review-thread', createThread({ items: data.reviews.s02?.reviews, rated: true })));
  main.querySelector('[data-comentarios]').append(example('comment-thread', createThread({ items: data.reviews.s01?.questions })));
  Object.assign(main.querySelector('image-gallery'), { note: 'Ilustrações de exemplo.', images: sceneSet('canalizacao', 'casa', 'Canalização') });
  startMap(main.querySelector('area-map')).then(() => { main.querySelector('area-map').points = data.listings.map(mapPointOf).filter(Boolean); }).catch(() => {});
  main.querySelector('service-carousel').items = serviceSlides(data);
  Object.assign(main.querySelector('partner-list'), { kinds: config.partnerKinds, partners: data.partners });
  main.querySelector('fact-explorer').facts = homeFacts(data);
  startFilterForm(main.querySelector('filter-form'));
  startSearchBox(main.querySelector('search-box'));
  startSupportForm(main.querySelector('support-form'));
  main.querySelector('[data-repetir]').onclick = (e) => { if (!calm()) e.target.nextElementSibling.animate([{ opacity: 0, translate: '0 30px' }, { opacity: 1, translate: '0 0' }], { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)' }); };
  main.querySelector('#page-transition').onclick = (e) => { const k = e.target.dataset.passar; if (k) changePage(k, () => {}); };
  const form = main.querySelector('.cat-form'), watched = watchFields(form, FIELDS);
  form.onsubmit = (e) => { e.preventDefault(); const wrong = watched.check(); wrong ? wrong.focus() : announce('Está tudo certo. Nada foi enviado.'); };
  main.querySelector('[data-aviso]').onclick = () => announce('Serviço guardado');
  main.querySelector('#chips .rapidos').onclick = (e) => { if (e.target.matches('button')) e.target.setAttribute('aria-pressed', e.target.getAttribute('aria-pressed') !== 'true'); };
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
} catch (error) {
  console.error(error);
  main.innerHTML = emptyState({ level: 1, title: 'Não foi possível abrir o catálogo', text: 'Confirme que o servidor local está ligado.' });
}

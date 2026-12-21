import { config } from '../config.js';
import { data } from '../core/data.js';
import { euros } from '../core/dom.js';
import { to } from '../routes.js';
import { renderListings, startSearchBox, supportLink } from '../wiring.js';
import { accordion } from '../../components/accordion/accordion.js';
import { appCard } from '../../components/app-card/app-card.js';
import { helpBanner } from '../../components/help-banner/help-banner.js';
import { hero } from '../../components/hero/hero.js';
import { socialLinks } from '../../components/social-links/social-links.js';
import { steps } from '../../components/steps/steps.js';
const STEPS = [
  ['pesquisar', 'Procure', 'Diga o que precisa e escolha a zona.'],
  ['guardar', 'Compare', 'Veja preços e horários, e guarde os que interessam.'],
  ['apoio', 'Peça contacto', 'Explique o trabalho num pedido curto.'],
];
const APP = {
  title: `O ${config.brand.name} também cabe no bolso`,
  text: 'Pesquise, guarde e peça ajuda no telemóvel, com a navegação ao alcance do polegar.',
  points: [['local', 'Resultados ordenados por distância'], ['guardar', 'Serviços guardados sempre à mão']],
  scenes: ['casa', 'animais'],
};
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** Texto e pontos de cada serviço, calculados a partir dos dados. */
export const serviceSlides = ({ listings, taxonomy }) => taxonomy.categories.map((c) => {
  const own = listings.filter((l) => l.category === c.id);
  const online = own.filter((l) => l.modes?.includes('online')).length;
  const prices = own.map((l) => l.priceFrom).filter(Number.isFinite);
  const points = own.length ? [plural(own.length, 'prestador', 'prestadores')] : [];
  if (prices.length) points.push(`Desde ${euros(Math.min(...prices))}`);
  if (online) points.push(`${plural(online, 'atende', 'atendem')} online`);
  return { id: c.id, icon: c.icon, name: c.name, text: c.text ?? '', points, href: to.search({ cat: c.id }), action: 'Ver prestadores' };
});
/** Factos calculados a partir dos dados, para nunca ficarem desatualizados. */
export function homeFacts({ listings, taxonomy }) {
  if (!listings.length) return [];
  const zones = new Set(listings.map((l) => l.district).filter(Boolean)).size;
  const online = listings.filter((l) => l.modes?.includes('online')).length;
  return [
    { question: 'Quantos prestadores posso comparar?', value: listings.length, unit: listings.length === 1 ? 'prestador' : 'prestadores', text: `${taxonomy.categories.length > 1 ? `Estão divididos por ${taxonomy.categories.length} serviços. ` : ''}Cada cartão mostra a zona, o horário e o preço de partida.`, action: { label: 'Ver todos', href: to.search() } },
    zones && { question: 'Em que zonas há serviços?', value: zones, unit: zones === 1 ? 'distrito' : 'distritos', text: 'Escolha o distrito e o concelho, ou use “Perto de mim” para ordenar por distância.', action: { label: 'Procurar por zona', href: to.search() } },
    online && { question: 'Posso ser atendido sem sair de casa?', value: online, unit: online === 1 ? 'atende online' : 'atendem online', text: 'Há serviços à distância e outros que vão até si. Pode filtrar pela forma de atendimento.', action: { label: 'Ver serviços online', href: to.search({ modo: 'online' }) } },
  ].filter(Boolean);
}
export const homeView = { render(root) {
  const slides = serviceSlides(data), facts = homeFacts(data);
  const varied = data.taxonomy.categories.map((c) => data.listings.find((l) => l.category === c.id)).filter(Boolean);
  const picks = (varied.length ? varied : data.listings).slice(0, 4);
  root.innerHTML = `${hero('Quem resolve, perto de si.', 'Casa, aulas, tecnologia, festas, animais e transportes.', '<search-box></search-box>')}
    ${slides.length ? '<section class="contentor bloco"><h2>Escolha por serviço</h2><service-carousel nome="Serviços" anterior="Serviço anterior" seguinte="Serviço seguinte"></service-carousel></section>' : ''}
    ${picks.length ? `<section class="contentor bloco"><div class="bloco-topo"><h2>Em destaque</h2><a class="ligacao" href="${to.search()}">Ver todos</a></div><div class="lista lista-grelha inicio-escolha" data-revelar="lista"></div></section>` : ''}
    ${steps('Da procura ao contacto', STEPS, facts.length ? '<fact-explorer></fact-explorer>' : '')}
    ${data.partners.length ? '<section class="contentor bloco"><partner-list titulo="A nossa rede"></partner-list></section>' : ''}
    <div class="faixa faixa-luz inicio-app"><div class="contentor">${appCard({ ...APP, app: config.app })}${socialLinks({ title: 'Nas redes', text: 'Ideias e bastidores de quem trabalha perto de si.', items: config.social })}</div></div>
    <div class="contentor bloco inicio-fim">${data.faq.length ? `<section class="inicio-perguntas"><div class="bloco-topo"><h2>Antes de começar</h2><a class="ligacao" href="${to.support()}">Ver todas</a></div>${accordion(data.faq.slice(0, 3))}</section>` : ''}
    ${helpBanner('Prefere ajuda a escolher?', 'O assistente prepara a pesquisa por si. A equipa de apoio trata do resto.', supportLink())}</div>`;
  startSearchBox(root.querySelector('search-box'));
  if (slides.length) root.querySelector('service-carousel').items = slides;
  if (facts.length) root.querySelector('fact-explorer').facts = facts;
  const network = root.querySelector('partner-list');
  if (network) Object.assign(network, { kinds: config.partnerKinds, partners: data.partners });
  if (picks.length) renderListings(root.querySelector('.lista'), picks);
} };

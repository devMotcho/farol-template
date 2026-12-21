import { data } from '../core/data.js';
import { esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { heroScene, categoryScene } from '../core/illustrations.js';
import { renderListings } from '../components/listing-card.js';
const STEPS = [
  ['pesquisar', 'Procure', 'Diga o que precisa e escolha a zona. Os filtros ajudam a reduzir a lista.'],
  ['guardar', 'Compare', 'Veja preços de partida, horários e forma de atendimento. Guarde os que interessam.'],
  ['apoio', 'Peça contacto', 'Explique o trabalho num pedido curto e escolha com quem quer avançar.'],
];
const countOf = (id) => data.listings.filter((l) => l.category === id).length;
export const homeView = { title: 'Início', render(root) {
  const { categories } = data.taxonomy;
  root.innerHTML = `<section class="abertura"><div class="contentor"><h1>Quem resolve, perto de si.</h1><p>Casa, aulas, tecnologia, festas, animais e transportes, num só sítio.</p>${heroScene()}</div></section>
    <div class="contentor caixa-lugar"><search-box></search-box></div>
    <section class="contentor bloco"><h2>Escolha por serviço</h2><ul class="cartoes">${categories.map((c) => `<li><a class="cartao" href="#/pesquisar?cat=${esc(c.id)}">${categoryScene(c.id) || `<span class="cartao-icone">${icon(c.icon)}</span>`}<strong>${esc(c.name)}</strong><span class="cartao-fim">${countOf(c.id)} prestadores ${icon('seta')}</span></a></li>`).join('')}</ul></section>
    <section class="passos"><div class="contentor"><h2>Da procura ao contacto</h2><ol>${STEPS.map(([i, t, d]) => `<li><span>${icon(i)}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol></div></section>
    <section class="contentor bloco"><div class="bloco-topo"><h2>Alguns prestadores</h2><a class="ligacao" href="#/pesquisar">Ver todos</a></div><div class="lista"></div></section>
    <section class="contentor ajuda"><div><h2>Prefere que o ajudem a escolher?</h2><p>O assistente prepara a pesquisa. Para o resto, deixe um pedido à equipa de apoio.</p></div><div class="ajuda-acoes"><button class="botao botao-luz" data-abrir="assistente">${icon('assistente')}Abrir assistente</button><a class="botao botao-claro" href="#/apoio">Falar com o apoio</a></div></section>`;
  renderListings(root.querySelector('.lista'), categories.slice(0, 4).map((c) => data.listings.find((l) => l.category === c.id)));
} };

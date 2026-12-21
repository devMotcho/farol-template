import { data, category } from '../core/data.js';
import { esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { categoryScene } from '../core/illustrations.js';
import { bindSave, modeTags, placeOf, renderListings, statusTag } from '../components/listing-card.js';
const DAYS = [[1, 'Segunda'], [2, 'Terça'], [3, 'Quarta'], [4, 'Quinta'], [5, 'Sexta'], [6, 'Sábado'], [0, 'Domingo']];
export const listingView = { title: 'Prestador', render(root, query, id) {
  const l = data.listings.find((x) => x.id === id);
  if (!l) { root.innerHTML = '<div class="contentor vazio"><h1>Prestador não encontrado</h1><p>Pode ter sido retirado da lista.</p><a class="botao" href="#/pesquisar">Ver todos os serviços</a></div>'; return; }
  const cat = category(l.category), today = new Date().getDay();
  // Contactos opcionais: só aparecem quando existem nos dados.
  const contacts = [
    l.phone && `<a class="botao botao-contorno" href="tel:${esc(l.phone.replace(/\s/g, ''))}">Ligar ${esc(l.phone)}</a>`,
    l.email && `<a class="botao botao-contorno" href="mailto:${esc(l.email)}">Enviar email</a>`,
    l.address && `<a class="botao botao-contorno" target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(l.address)}">Ver no mapa</a>`,
  ].filter(Boolean).join('');
  document.title = document.title.replace(this.title, l.name);
  root.innerHTML = `<div class="contentor ficha"><a class="ligacao" href="#/pesquisar?cat=${esc(cat.id)}">Ver todos em ${esc(cat.name)}</a>
    <div class="ficha-grelha"><div class="ficha-principal"><div class="ficha-imagem">${categoryScene(cat.id)}</div><h1 tabindex="-1">${esc(l.name)}</h1><p class="ficha-resumo">${esc(l.summary)}</p>
      <p class="servico-local">${icon('local')}<span>${esc(l.address ?? placeOf(l))}</span></p><p class="servico-meta">${statusTag(l)}${modeTags(l)}</p></div>
    <aside class="ficha-lado"><p>desde <strong>${esc(l.priceFrom)} €</strong></p><p class="nota">O valor final é combinado com o prestador.</p><a class="botao" href="#/apoio?servico=${encodeURIComponent(l.id)}">Pedir contacto</a>${contacts}<button class="botao botao-contorno guardar">${icon('guardar')}Guardar</button>
      <h2>Horário</h2><table><tbody>${DAYS.map(([d, name]) => `<tr${d === today ? ' class="hoje"' : ''}><th scope="row">${name}</th><td>${l.hours.days.includes(d) ? `${esc(l.hours.from)}h às ${esc(l.hours.to)}h` : 'Fechado'}</td></tr>`).join('')}</tbody></table></aside></div>
    <section class="bloco"><h2>Também em ${esc(cat.name)}</h2><div class="lista"></div></section></div>`;
  bindSave(root.querySelector('.guardar'), l);
  renderListings(root.querySelector('.lista'), data.listings.filter((x) => x.category === l.category && x.id !== l.id).slice(0, 3));
} };

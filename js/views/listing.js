import { config } from '../config.js';
import { category, data, district, town } from '../core/data.js';
import { esc } from '../core/dom.js';
import { dayHours, hasHours, openStatus, today } from '../core/hours.js';
import { icon } from '../core/icons.js';
import { inZone, pointOf, similarTo } from '../core/search.js';
import { store } from '../core/store.js';
import { opinions, startOpinions } from './opinions.js';
import { to } from '../routes.js';
import { APPROXIMATE, bindSave, placeOf, priceTag, renderListings, setTitle, startPlaceMap } from '../wiring.js';
import { emptyState } from '../../components/empty-state/empty-state.js';
import { recall } from '../../components/page-transition/page-transition.js';
import { statusTag } from '../../components/tag/tag.js';
import { imagesOf, share, startGallery } from './photos.js';
import { arrival, backLink, leaveTrail, restoreFocus, startBack, stepsBack } from './journey.js';
const DAYS = [[1, 'Segunda'], [2, 'Terça'], [3, 'Quarta'], [4, 'Quinta'], [5, 'Sexta'], [6, 'Sábado'], [0, 'Domingo']];
const part = (title, html) => (html ? `<section class="ficha-parte"><h2>${title}</h2><div>${html}</div></section>` : '');
/** Para onde se volta: a lista de onde se veio ou, sem ela, a categoria. */
export function backTo(l) {
  const { origem } = arrival(), cat = category(l.category);
  if (origem) return { nome: origem.nome, hash: origem.hash, steps: stepsBack(recall()) };
  return cat ? { nome: `Ver todos em ${cat.name}`, hash: to.search({ cat: cat.id }) } : { nome: 'Ver todos os serviços', hash: to.search() };
}
export const listingView = {
  /** Abrir ou fechar uma imagem muda só a galeria. */
  follow(root, query) {
    const gallery = root.querySelector('image-gallery');
    gallery?.follow?.(query);
    return !!gallery?.follow;
  },
  render(root, query, id) {
  const l = data.listings.find((x) => x.id === id);
  if (!l) { root.innerHTML = `<div class="contentor">${emptyState({ level: 1, title: 'Prestador não encontrado', text: 'Pode ter sido retirado da lista.', action: { label: 'Ver todos os serviços', href: to.search() } })}</div>`; return; }
  const cat = category(l.category), now = today(l), place = placeOf(l), price = priceTag(l), status = statusTag(openStatus(l)), zone = town(l.town) ?? district(l.district);
  const others = similarTo(l, data.listings), at = pointOf(l, data.taxonomy);
  const ask = `<a class="botao" href="${to.contact(l.id)}">${esc(config.contact.action)}</a>`;
  // Contactos opcionais: só aparecem quando existem nos dados.
  const contacts = [
    l.phone && `<a class="ligacao" href="tel:${esc(l.phone.replace(/\s/g, ''))}">Ligar ${esc(l.phone)}</a>`,
    l.email && `<a class="ligacao" href="mailto:${esc(l.email)}">Enviar email</a>`,
  ].filter(Boolean).join('');
  const modes = (l.modes ?? []).map((m) => config.modes[m] ?? { name: m, text: '' });
  const nearby = zone && to.search({ distrito: l.district, concelho: l.town });
  setTitle(l.name);
  root.innerHTML = `<div class="ficha-pagina"><div class="contentor ficha${imagesOf(l).images.length ? ' com-galeria' : ''}">${backLink(backTo(l))}
    <header class="ficha-topo"><h1 tabindex="-1">${esc(l.name)}</h1><div class="ficha-factos">${place ? `<p class="ficha-local">${icon('local')}<span>${esc(place)}</span></p>` : ''}${status ? `<p>${status}</p>` : ''}<p class="ficha-nota" hidden></p></div></header>
    <div class="ficha-acoes"><button type="button" class="botao-discreto com-texto" data-partilhar>${icon('partilhar')}<span>Partilhar</span></button><button type="button" class="botao-discreto com-texto guardar">${icon('guardar')}<span>Guardar</span></button></div>
    <image-gallery nome="Imagens de ${esc(l.name)}"></image-gallery>
    <aside class="ficha-lado" aria-label="Preço e contacto">
      <div class="ficha-acao"><div class="ficha-preco">${price || '<p>Preço a combinar</p>'}<p class="nota">${price ? 'O valor final é combinado com o prestador.' : ''}</p></div>${ask}${contacts}</div></aside>
    <div class="ficha-partes">
      ${part('O que faz', `${l.summary ? `<p class="ficha-resumo">${esc(l.summary)}</p>` : ''}${l.does?.length ? `<ul class="ficha-pontos">${l.does.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`)}
      ${part('Atendimento', modes.length ? `<dl class="ficha-modos">${modes.map(({ name, text }) => `<div><dt>${esc(name)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl>` : '')}
      ${part('Onde', place ? `<p>${esc(l.address || place)}</p>${at ? `${at.exact || l.address ? '' : `<p class="nota">${APPROXIMATE}. O sítio certo combina-se com o prestador.</p>`}<area-map class="ficha-mapa" parado sem-aumentar></area-map>` : ''}${l.address ? `<a class="ligacao" target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(l.address)}">Ver no mapa</a>` : ''}<a class="ligacao" href="${esc(nearby)}">Ver mais serviços ${esc(inZone(zone))}</a>` : '')}
      ${part('Horário', hasHours(l) ? `<table class="horario"><caption class="so-leitor">Horário de ${esc(l.name)}</caption><tbody>${DAYS.map(([d, name]) => `<tr${d === now ? ' class="hoje"' : ''}><th scope="row">${name}${d === now ? ' <span>hoje</span>' : ''}</th><td>${dayHours(l, d).map(esc).join('<br>') || 'Fechado'}</td></tr>`).join('')}</tbody></table>` : '')}
      ${opinions(l)}
    </div></div>
    ${others.length ? `<section class="contentor semelhantes"><h2>Também em ${esc(cat.name)}</h2><div class="lista lista-grelha"></div></section>` : ''}
    <div class="barra-acao ficha-barra"><div class="contentor">${price || '<p>Preço a combinar</p>'}<button type="button" class="botao-icone guardar" aria-label="Guardar ${esc(l.name)}">${icon('guardar')}</button>${ask}</div></div></div>`;
  const saves = root.querySelectorAll('.guardar'), page = root.firstElementChild;
  saves.forEach((b) => bindSave(b, l));
  // Há dois botões, um por tamanho de ecrã: mostram sempre o mesmo.
  page.addEventListener('click', () => saves.forEach((b) => b.setAttribute('aria-pressed', store.saved().includes(l.id))));
  if (others.length) renderListings(root.querySelector('.semelhantes .lista'), others);
  const back = page.querySelector('.voltar');
  startGallery(page.querySelector('image-gallery'), l, query, () => { back.dataset.recuar = stepsBack(recall()); });
  page.querySelector('[data-partilhar]').onclick = () => share(l);
  startOpinions(page, l);
  if (at && place) startPlaceMap(page.querySelector('.ficha-mapa'), l);
  startBack(page);
  leaveTrail(page);
  restoreFocus(page);
  },
};

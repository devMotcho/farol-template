import { config } from '../config.js';
import { category, data, district, town } from '../core/data.js';
import { esc } from '../core/dom.js';
import { dayHours, hasHours, openStatus, today } from '../core/hours.js';
import { icon } from '../core/icons.js';
import { inZone, similarTo } from '../core/search.js';
import { store } from '../core/store.js';
import { opinions, startOpinions } from './opinions.js';
import { to } from '../routes.js';
import { bindSave, placeOf, priceTag, renderListings, setTitle } from '../wiring.js';
import { specialtyScene } from '../../components/illustration/illustration.js';
import { emptyState } from '../../components/empty-state/empty-state.js';
import { recall } from '../../components/page-transition/page-transition.js';
import { statusTag } from '../../components/tag/tag.js';
import { arrival, backLink, leaveTrail, restoreFocus, startBack, stepsBack } from './journey.js';
const DAYS = [[1, 'Segunda'], [2, 'Terça'], [3, 'Quarta'], [4, 'Quinta'], [5, 'Sexta'], [6, 'Sábado'], [0, 'Domingo']];
const part = (title, html) => (html ? `<section class="ficha-parte"><h2>${title}</h2><div>${html}</div></section>` : '');
/** Para onde se volta: a lista de onde se veio ou, sem ela, a categoria. */
export function backTo(l) {
  const { origem } = arrival(), cat = category(l.category);
  if (origem) return { nome: origem.nome, hash: origem.hash, steps: stepsBack(recall()) };
  return cat ? { nome: `Ver todos em ${cat.name}`, hash: to.search({ cat: cat.id }) } : { nome: 'Ver todos os serviços', hash: to.search() };
}
export const listingView = { render(root, query, id) {
  const l = data.listings.find((x) => x.id === id);
  if (!l) { root.innerHTML = `<div class="contentor">${emptyState({ level: 1, title: 'Prestador não encontrado', text: 'Pode ter sido retirado da lista.', action: { label: 'Ver todos os serviços', href: to.search() } })}</div>`; return; }
  const cat = category(l.category), now = today(l), place = placeOf(l), price = priceTag(l), status = statusTag(openStatus(l)), zone = town(l.town) ?? district(l.district);
  const scene = specialtyScene(l.specialty, l.category) || (cat?.icon ? icon(cat.icon) : '');
  const others = similarTo(l, data.listings);
  const ask = `<a class="botao" href="${to.contact(l.id)}">${esc(config.contact.action)}</a>`;
  // Contactos opcionais: só aparecem quando existem nos dados.
  const contacts = [
    l.phone && `<a class="ligacao" href="tel:${esc(l.phone.replace(/\s/g, ''))}">Ligar ${esc(l.phone)}</a>`,
    l.email && `<a class="ligacao" href="mailto:${esc(l.email)}">Enviar email</a>`,
  ].filter(Boolean).join('');
  const modes = (l.modes ?? []).map((m) => config.modes[m] ?? { name: m, text: '' });
  const nearby = zone && to.search({ distrito: l.district, concelho: l.town });
  setTitle(l.name);
  root.innerHTML = `<div class="ficha-pagina"><div class="contentor ficha">${backLink(backTo(l))}
    <header class="ficha-topo"><h1 tabindex="-1">${esc(l.name)}</h1>${place ? `<p class="ficha-local">${icon('local')}<span>${esc(place)}</span></p>` : ''}${status ? `<p>${status}</p>` : ''}<p class="ficha-nota" hidden></p></header>
    <aside class="ficha-lado" aria-label="Preço e contacto">${scene ? `<div class="ficha-imagem">${scene}</div>` : ''}
      <div class="ficha-acao"><div class="ficha-preco">${price || '<p>Preço a combinar</p>'}<p class="nota">${price ? 'O valor final é combinado com o prestador.' : ''}</p></div>${ask}<button type="button" class="botao botao-suave guardar">${icon('guardar')}<span>Guardar</span></button>${contacts}</div></aside>
    <div class="ficha-partes">
      ${part('O que faz', `${l.summary ? `<p class="ficha-resumo">${esc(l.summary)}</p>` : ''}${l.does?.length ? `<ul class="ficha-pontos">${l.does.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`)}
      ${part('Atendimento', modes.length ? `<dl class="ficha-modos">${modes.map(({ name, text }) => `<div><dt>${esc(name)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl>` : '')}
      ${part('Onde', place ? `<p>${esc(l.address || place)}</p>${l.address ? `<a class="ligacao" target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(l.address)}">Ver no mapa</a>` : ''}<a class="ligacao" href="${esc(nearby)}">Ver mais serviços ${esc(inZone(zone))}</a>` : '')}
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
  startOpinions(page, l);
  startBack(page);
  leaveTrail(page);
  restoreFocus(page);
} };

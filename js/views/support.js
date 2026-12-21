import { config } from '../config.js';
import { data } from '../core/data.js';
import { esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { openStatus } from '../core/hours.js';
import { similarTo } from '../core/search.js';
import { store } from '../core/store.js';
import { NAMES, PAGES, to } from '../routes.js';
import { placeOf, priceTag, renderListings, setTitle, startSupportForm } from '../wiring.js';
import { accordion } from '../../components/accordion/accordion.js';
import { specialtyScene } from '../../components/illustration/illustration.js';
import { pageBand } from '../../components/page-band/page-band.js';
import { recall } from '../../components/page-transition/page-transition.js';
import { statusTag } from '../../components/tag/tag.js';
import { arrival, backLink, leaveTrail, restoreFocus, startBack, stepsBack } from './journey.js';

/** Pedir contacto a um prestador: uma só tarefa, com o prestador sempre à vista. */
function contactPage(root, l) {
  const { origem, anterior } = arrival(), own = to.listing(l.id), place = placeOf(l), status = statusTag(openStatus(l));
  const results = origem ? { ...origem, steps: stepsBack(recall()) } : { nome: 'Ver todos os serviços', hash: to.search({ cat: l.category }) };
  // Volta à página de onde se veio: a ficha ou, se o pedido começou no cartão, a lista.
  const back = anterior === own ? { nome: `Voltar a ${l.name}`, hash: own, steps: -1 } : origem ? results : { nome: `Ver ${l.name}`, hash: own };
  const title = config.contact.title(l.name);
  setTitle(title);
  root.innerHTML = `<div class="contentor contacto">${backLink(back)}<h1 tabindex="-1">${esc(title)}</h1>
    <div class="contacto-grelha"><support-form></support-form>
    <aside class="contacto-resumo" aria-label="Resumo do prestador"><div class="contacto-imagem">${specialtyScene(l.specialty, l.category)}</div><div>${l.summary ? `<p class="contacto-servico">${esc(l.summary)}</p>` : ''}${place ? `<p class="ficha-local">${icon('local')}<span>${esc(place)}</span></p>` : ''}${status ? `<p>${status}</p>` : ''}${priceTag(l)}</div></aside></div>
    <div class="contacto-depois" hidden></div></div>`;
  startSupportForm(root.querySelector('support-form'), l);
  const page = root.firstElementChild, after = page.querySelector('.contacto-depois');
  page.addEventListener('enviado', () => {
    const others = similarTo(l, data.listings);
    page.querySelector('.voltar').hidden = true; // A mesma saída está agora junto da confirmação.
    page.querySelector('.contacto-resumo').hidden = true;
    after.hidden = false;
    after.innerHTML = `${backLink(results, 'botao')}${others.length ? '<section class="semelhantes"><h2>Prestadores semelhantes</h2><div class="lista lista-grelha"></div></section>' : ''}`;
    if (others.length) renderListings(after.querySelector('.lista'), others);
  });
  startBack(page);
  leaveTrail(page);
  restoreFocus(page);
}

/** Pedir contacto. Se o prestador já não existir, mostra o apoio e devolve o separador que fica aceso. */
export const contactView = { render(root, query) {
  const id = new URLSearchParams(query).get('servico'), l = data.listings.find((x) => x.id === id);
  if (l) return contactPage(root, l);
  setTitle(PAGES.find((p) => p.name === NAMES.support).title);
  supportPage(root, !!id);
  return NAMES.support;
} };
export const supportView = { render(root) { supportPage(root); } };

function supportPage(root, missing = false) {
  const { phone, email, whatsapp, hours } = config.support, requests = store.requests();
  const direct = [phone && `<a class="ligacao" href="tel:${esc(phone.replace(/\s/g, ''))}">${esc(phone)}</a>`, email && `<a class="ligacao" href="mailto:${esc(email)}">${esc(email)}</a>`, whatsapp && `<a class="ligacao" href="https://wa.me/${esc(whatsapp.replace(/\D/g, ''))}">WhatsApp</a>`].filter(Boolean).join('');
  root.innerHTML = `${pageBand('Falar com o apoio', 'Dúvidas, problemas no site ou ajuda para escolher.')}<div class="contentor pagina"><div class="apoio-grelha">
    <section aria-labelledby="apoio-pedido"><h2 id="apoio-pedido">Escrever à equipa</h2>${missing ? '<p class="nota">O prestador que procurava já não está na lista. A equipa pode ajudar a encontrar outro.</p>' : '<p class="nota">Para falar com um prestador, use “Pedir contacto” na página dele.</p>'}<support-form></support-form></section>
    <div class="apoio-lado">${data.faq.length ? `<section><h2>Talvez já tenha resposta</h2>${accordion(data.faq)}</section>` : ''}
    <section><h2>Outras formas de contacto</h2><p class="nota">${esc(hours)}</p>${direct}<button type="button" class="ligacao" data-abrir="assistente">Perguntar ao assistente</button></section>
    ${requests.length ? `<section><h2>Os seus pedidos</h2><ul class="historico">${requests.map((r) => `<li><strong>${esc(r.service || r.subject)}</strong><span>${new Date(r.date).toLocaleDateString('pt-PT')} · ${r.sent ? 'Enviado' : 'Só neste dispositivo'}</span></li>`).join('')}</ul></section>` : ''}</div></div></div>`;
  startSupportForm(root.querySelector('support-form'));
}

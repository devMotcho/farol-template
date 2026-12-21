import { config } from '../config.js';
import { data } from '../core/data.js';
import { esc } from '../core/dom.js';
import { pageBand } from '../components/page-band.js';
import { store } from '../core/store.js';
export const supportView = { title: 'Apoio', render(root, query) {
  const { phone, email, whatsapp, hours } = config.support, requests = store.requests();
  root.innerHTML = `${pageBand('Como podemos ajudar?', 'Encontre uma resposta ou deixe um pedido à equipa.')}<div class="contentor pagina"><div class="apoio-grelha"><support-form servico="${esc(new URLSearchParams(query).get('servico') ?? '')}"></support-form>
    <div><section><h2>Perguntas frequentes</h2>${data.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>
    <section class="contactos"><h2>Outras formas de contacto</h2><p>${esc(hours)}</p>${phone ? `<a href="tel:${esc(phone.replace(/\s/g, ''))}">${esc(phone)}</a>` : ''}${email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}${whatsapp ? `<a href="https://wa.me/${esc(whatsapp.replace(/\D/g, ''))}">WhatsApp</a>` : ''}<button class="ligacao" data-abrir="assistente">Perguntar ao assistente</button></section>
    ${requests.length ? `<section><h2>Os seus pedidos</h2><ul class="historico">${requests.map((r) => `<li><strong>${esc(r.service || r.subject)}</strong><span>${new Date(r.date).toLocaleDateString('pt-PT')} · ${r.sent ? 'Enviado' : 'Só neste dispositivo'}</span></li>`).join('')}</ul></section>` : ''}</div></div></div>`;
} };

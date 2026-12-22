import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { calm } from '../reveal/reveal.js';

const SHOWN = 5; // Quantas aparecem no mosaico; as outras estão em “Ver todas”.
const FRAME = 3 / 2; // Proporção de cada lugar do mosaico.
const TEXTS = {
  all: 'Ver todas', title: 'Todas as imagens', jump: 'Ir para', rest: 'Mais imagens', close: 'Fechar', back: 'Voltar', open: 'Abrir',
  previous: 'Imagem anterior', next: 'Imagem seguinte', zoom: 'Ampliar', unzoom: 'Reduzir', zoomed: 'Imagem ampliada. As setas do teclado percorrem-na', of: 'de', image: 'Imagem',
};
const text = (v) => (typeof v === 'string' ? v.trim() : '');

/** Só as que se podem mostrar: com src, ou com html de confiança. Função pura. */
export const usable = (images) => (Array.isArray(images) ? images : []).filter((x) => text(x?.src) || text(x?.html));
/** 'inteira' quando enchê-la cortaria mais de um terço da imagem; senão 'cheia'. Sem medidas, 'cheia'. Função pura. */
export function fitOf({ width, height } = {}, frame = FRAME) {
  const ratio = width / height;
  if (!(ratio > 0) || !Number.isFinite(ratio)) return 'cheia';
  return Math.min(ratio, frame) / Math.max(ratio, frame) < 2 / 3 ? 'inteira' : 'cheia';
}
/** Junta por group, pela ordem em que aparecem: [{ name, items: [{ image, index }] }]. Sem grupo, ficam no fim. Função pura. */
export function groupImages(images) {
  const groups = new Map();
  images.forEach((image, index) => {
    const name = text(image.group);
    if (!groups.has(name)) groups.set(name, { name, items: [] });
    groups.get(name).items.push({ image, index });
  });
  const list = [...groups.values()];
  return [...list.filter((g) => g.name), ...list.filter((g) => !g.name)];
}
/** Um nível que existe: { all, index }. index fora da lista passa a null. Função pura. */
export function validLevel({ all = false, index = null } = {}, total = 0) {
  return { all: !!all && total > 1, index: Number.isInteger(index) && index >= 0 && index < total ? index : null };
}
/** O nível de cima: do visor para “Ver todas” ou para a página; de “Ver todas” para a página. Função pura. */
export const above = ({ all, index }) => ({ all: index !== null && all, index: null });
/** Para onde leva um gesto horizontal: -1, 0 ou 1. Um gesto curto conta se for rápido. Função pura. */
export function swipeStep({ dx, dy, ms, width }) {
  if (Math.abs(dx) < Math.abs(dy) * 1.2 || Math.abs(dx) < 30) return 0;
  return Math.abs(dx) > width / 4 || Math.abs(dx) / Math.max(ms, 1) > 0.4 ? -Math.sign(dx) : 0;
}
const size = ({ width, height }) => (width > 0 && height > 0 ? ` width="${esc(width)}" height="${esc(height)}"` : '');
/**
 * Uma imagem em HTML. small usa a versão pequena, se existir. named: com descrição para leitores de ecrã.
 * image.html é HTML de confiança, por exemplo uma ilustração; tudo o resto é escapado.
 */
export function picture(image, { small = false, eager = false, named = false } = {}) {
  if (text(image.html)) return named ? `<span class="galeria-desenho" role="img" aria-label="${esc(image.alt)}">${image.html}</span>` : `<span class="galeria-desenho">${image.html}</span>`;
  const little = small && text(image.small);
  return `<img class="galeria-foto ${fitOf(image)}" src="${esc(little || image.src)}" alt="${named ? esc(image.alt) : ''}"${size(image)} decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} draggable="false"${little ? ` data-grande="${esc(image.src)}"` : ''}>`;
}

let count = 0; // Para os id não se repetirem com duas galerias na mesma página.
/** Uma imagem de capa, para cartões. spare: HTML de confiança a mostrar se a fotografia não abrir. */
export function coverOf(image, spare = '') {
  if (text(image?.html)) return `<span class="galeria-capa">${image.html}</span>`;
  return text(image?.src) ? `<span class="galeria-capa">${picture(image, { small: true })}${spare}</span>` : spare;
}
/** A versão pequena não abriu: tenta a grande. false se já não há outra. */
function tryLarge(img) {
  const { grande } = img.dataset;
  if (!grande) return false;
  delete img.dataset.grande;
  img.src = grande;
  return true;
}
globalThis.document?.addEventListener('error', ({ target }) => { if (target.matches?.('.galeria-capa > img') && !tryLarge(target)) target.remove(); }, true);

const AGAIN = 400; // Até quando, em milissegundos, um segundo toque no mesmo sítio é o mesmo gesto.
let closing = null; // Onde e quando se tocou em “Fechar”.
/** O segundo toque de um toque duplo chega quando a vista já fechou e carregava no que está por baixo. Longe dali, ou depois, conta. */
globalThis.document?.addEventListener('click', (e) => {
  if (!closing || !e.detail || e.timeStamp - closing.at > AGAIN || Math.hypot(e.clientX - closing.x, e.clientY - closing.y) > 30) return;
  e.preventDefault();
  e.stopImmediatePropagation();
}, true);

customElements.define('image-gallery', class extends HTMLElement {
  #level = { all: false, index: null };
  #images = [];
  #given = [];
  #spare = null;
  #note = '';
  #ready = false;
  #texts = TEXTS;
  /** Textos a trocar, como { all: 'Ver fotografias' }. Dê-os antes de images. */
  set texts(value) { this.#texts = { ...TEXTS, ...value }; if (this.#ready) this.#draw(); }
  /** Frase curta sobre a origem das imagens. */
  set note(value) { this.#note = text(value); if (this.#ready) this.#draw(); }
  /** { images, note }: o que se mostra se nenhuma das images abrir. */
  set fallback(value) { this.#spare = value ?? null; }
  /** [{ src ou html, alt, caption?, group?, width?, height?, small? }] */
  set images(value) {
    this.#given = usable(value);
    this.#images = [...this.#given];
    this.#ready = true;
    this.#draw();
  }
  get images() { return this.#images; }
  /** O que está aberto: { all, index }. Mudá-lo não emite eventos. */
  get level() { return this.#level; }
  set level(value) {
    const before = this.#level;
    this.#level = validLevel(value, this.#images.length);
    this.#show(before);
  }

  /** Pede para mudar de nível. Quem usar endereços trava o evento e muda level; sem ninguém, muda logo. */
  #ask(action, level) {
    const event = new CustomEvent('galeria', { bubbles: true, cancelable: true, detail: { action, ...validLevel(level, this.#images.length) } });
    if (this.dispatchEvent(event)) this.level = level;
  }
  /** Um Escape pode pedir para fechar as duas vistas, se abriram com a página: só conta o primeiro pedido. */
  #close() {
    if (this.#again()) return;
    this.asked = performance.now();
    this.#ask('fechar', above(this.#level));
  }
  #again() { return performance.now() - (this.asked ?? -Infinity) < 60; }
  #go(index) {
    if (index === this.#level.index || !this.#images[index]) return;
    this.#ask('mudar', { ...this.#level, index });
  }

  #draw() {
    const { length: total } = this.#images, t = this.#texts;
    this.hidden = !total;
    this.pinch?.abort();
    if (!total) { this.replaceChildren(); return; }
    const scrolled = [this.track?.scrollLeft, this.querySelector('.galeria-corpo')?.scrollTop];
    const id = this.dataset.galeria ??= String(++count), name = this.getAttribute('nome') || t.title;
    const note = this.#note ? `<p class="nota galeria-nota">${esc(this.#note)}</p>` : '';
    const item = (image, i, options) => `<button type="button" class="galeria-item" data-imagem="${i}" aria-label="${esc(`${t.open}: ${image.alt || `${t.image} ${i + 1}`}`)}">${picture(image, options)}</button>`;
    const groups = groupImages(this.#images), named = groups.length > 1;
    const title = (g) => g.name || t.rest;
    this.innerHTML = `<section class="galeria" aria-label="${esc(name)}">
      <div class="galeria-quadro"><div class="galeria-moldura"><ul class="galeria-mosaico" data-total="${Math.min(total, SHOWN)}" data-desvanecer="x">${this.#images.map((image, i) => `<li>${item(image, i, { small: i > 0, eager: i === 0 })}</li>`).join('')}</ul></div>
      ${total > 1 ? `<span class="galeria-conta" aria-hidden="true">1 / ${total}</span><button type="button" class="galeria-todas-botao" data-todas>${icon('grelha')}<span>${esc(t.all)} (${total})</span></button>` : ''}</div>${note}</section>
    <dialog class="galeria-vista galeria-todas" aria-labelledby="galeria-${id}">
      <header class="galeria-topo"><button type="button" class="botao-icone" data-fechar aria-label="${esc(t.close)}">${icon('fechar')}</button><h2 id="galeria-${id}">${esc(t.title)} <span class="galeria-total">(${total})</span></h2></header>
      <div class="galeria-corpo" data-desvanecer="y"><div class="galeria-folha">${note}
        ${named ? `<nav class="galeria-indice" aria-label="${esc(t.jump)}" data-desvanecer="x">${groups.map((g, i) => `<button type="button" data-ir="${i}"><span class="galeria-mini">${picture(g.items[0].image, { small: true })}</span><span>${esc(title(g))}</span></button>`).join('')}</nav>` : ''}
        ${groups.map((g) => `<section class="galeria-grupo">${named ? `<h3 tabindex="-1">${esc(title(g))}</h3>` : ''}<ul>${g.items.map(({ image, index }) => `<li>${item(image, index)}${image.caption ? `<p class="galeria-legenda" aria-hidden="true">${esc(image.caption)}</p>` : ''}</li>`).join('')}</ul></section>`).join('')}</div></div>
    </dialog>
    <dialog class="galeria-vista galeria-visor" aria-label="${esc(name)}">
      <header class="galeria-topo"><button type="button" class="botao-icone" data-fechar aria-label="${esc(t.close)}">${icon('fechar')}</button><p class="galeria-conta" role="status"></p><button type="button" class="botao-icone" data-ampliar aria-pressed="false" aria-label="${esc(t.zoom)}">${icon('lupa')}</button></header>
      <div class="galeria-palco">${total > 1 ? `<button type="button" class="botao-icone galeria-seta anterior" data-passo="-1" aria-label="${esc(t.previous)}">${icon('voltar')}</button>` : ''}<div class="galeria-imagem"></div>${total > 1 ? `<button type="button" class="botao-icone galeria-seta" data-passo="1" aria-label="${esc(t.next)}">${icon('seta')}</button>` : ''}</div>
      <p class="galeria-legenda"></p>
    </dialog>`;
    [this.whole, this.viewer] = this.querySelectorAll('dialog');
    this.stage = this.viewer.querySelector('.galeria-imagem');
    this.track = this.querySelector('.galeria-mosaico');
    this.#listen();
    this.#level = validLevel(this.#level, total);
    if (this.isConnected) this.#show({ all: false, index: null });
    [this.track.scrollLeft, this.querySelector('.galeria-corpo').scrollTop] = scrolled.map((v) => v ?? 0); // Redesenhar não muda o lugar onde se estava.
  }
  connectedCallback() {
    if (this.#ready && this.#images.length) this.#show({ all: false, index: null });
  }
  disconnectedCallback() { this.pinch?.abort(); }

  #listen() {
    this.onclick = (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      const { imagem, ir, passo } = button.dataset;
      if (imagem) this.#ask('abrir', { ...this.#level, index: Number(imagem) });
      else if (button.matches('[data-todas]')) this.#ask('abrir', { all: true, index: null });
      else if (button.matches('[data-fechar]')) { closing = { x: e.clientX, y: e.clientY, at: e.timeStamp }; this.#close(); }
      else if (button.matches('[data-ampliar]')) this.#zoom(!this.stage.classList.contains('ampliada'));
      else if (passo) this.#go(this.#level.index + Number(passo));
      else if (ir) {
        const title = this.whole.querySelectorAll('.galeria-grupo h3')[ir];
        title.scrollIntoView({ block: 'start', behavior: calm() ? 'instant' : 'smooth' });
        title.focus({ preventScroll: true });
      }
    };
    this.track.addEventListener('scroll', () => {
      const n = Math.min(this.#images.length, Math.round(this.track.scrollLeft / this.track.clientWidth) + 1);
      this.querySelector('.galeria-conta').textContent = `${n} / ${this.#images.length}`;
    }, { passive: true });
    for (const dialog of [this.whole, this.viewer]) {
      // Escape e o gesto de voltar do Android pedem para fechar; quem decide é quem recebe o evento.
      dialog.addEventListener('cancel', (e) => { if (e.target !== dialog) return; e.preventDefault(); this.#close(); });
      // O navegador pode fechar sem perguntar. Se ainda devia estar aberto, conta como um pedido.
      dialog.addEventListener('close', () => { if (this.isConnected && !dialog.open && (dialog === this.viewer ? this.#level.index !== null : this.#level.all && this.#level.index === null)) this.#again() ? this.#show(this.#level) : this.#close(); });
    }
    this.viewer.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (this.stage.classList.contains('ampliada')) {
        // As setas percorrem a fotografia, mesmo com o foco num botão.
        const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!way) return;
        e.preventDefault();
        this.stage.scrollBy({ left: way[0] * this.stage.clientWidth / 8, top: way[1] * this.stage.clientHeight / 8, behavior: 'instant' });
        return;
      }
      const { index } = this.#level, to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: this.#images.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      this.#go(to);
    });
    this.#gestures();
    if (this.listening) return;
    this.listening = true;
    // error e load não sobem na página: apanham-se à descida.
    this.addEventListener('error', (e) => { if (e.target.matches?.('img.galeria-foto') && !this.#larger(e.target)) this.#drop(e.target.getAttribute('src')); }, true);
    this.addEventListener('load', ({ target }) => {
      if (!target.matches?.('img.galeria-foto')) return;
      // Sem medidas nos dados, sabem-se agora.
      target.classList.toggle('inteira', fitOf({ width: target.naturalWidth, height: target.naturalHeight }) === 'inteira');
    }, true);
  }
  #larger(img) {
    const small = img.getAttribute('src');
    if (!tryLarge(img)) return false;
    this.#images = this.#images.map((x) => (x.small === small ? { ...x, small: '' } : x)); // Ao redesenhar, já não se tenta.
    return true;
  }
  /** Uma imagem que não abre sai, e as outras ocupam o lugar. */
  #drop(src) {
    const shown = this.#images[this.#level.index];
    const left = this.#images.filter((x) => x.src !== src);
    if (left.length === this.#images.length) return;
    if (!left.length && this.#spare) {
      const { images, note } = this.#spare;
      this.#spare = null;
      this.#note = text(note);
      this.images = images;
      return;
    }
    const open = this.#level, position = left.indexOf(shown);
    this.#images = left;
    this.#level = { ...open, index: open.index === null ? null : position < 0 ? Math.min(open.index, left.length - 1) : position };
    if (!left.length) this.#level = { all: false, index: null };
    this.#draw();
  }

  /** Abre e fecha o que for preciso para mostrar o nível pedido. */
  #show(before) {
    const { all, index } = this.#level, viewing = index !== null;
    if (!this.whole || !this.isConnected) return;
    const place = document.activeElement;
    if (all && !this.whole.open) { this.whole.showModal(); this.whole.querySelector('.galeria-corpo').scrollTop = 0; }
    if (viewing) {
      this.#fill(before.index);
      if (!this.viewer.open) { this.opener = this.contains(place) && place.dataset.imagem ? place : null; this.viewer.showModal(); }
    } else if (this.viewer.open) {
      this.viewer.close();
      this.stage.replaceChildren();
    }
    if (!all && this.whole.open) this.whole.close();
    // O foco volta à imagem que se abriu. Num endereço partilhado, à que estava à vista.
    if (viewing || (before.index === null && !before.all)) return;
    const area = all ? this.whole : this.querySelector('.galeria');
    const last = before.index === null ? this.querySelector('[data-todas]') : this.opener?.isConnected && area.contains(this.opener) ? this.opener : area.querySelector(`[data-imagem="${before.index}"]`);
    const target = last?.getClientRects().length ? last : area.querySelector('button');
    target?.focus({ preventScroll: !all });
    this.opener = null;
  }
  #fill(before) {
    const { index } = this.#level, image = this.#images[index], total = this.#images.length, t = this.#texts;
    if (before === index && this.stage.childElementCount) return;
    this.#zoom(false);
    this.stage.innerHTML = picture(image, { eager: true, named: true });
    this.viewer.querySelector('.galeria-conta').innerHTML = `<span class="so-leitor">${esc(t.image)} </span>${index + 1} <span aria-hidden="true">/</span><span class="so-leitor">${esc(t.of)}</span> ${total}${image.alt ? `<span class="so-leitor">: ${esc(image.alt)}</span>` : ''}`;
    this.viewer.querySelector(':scope > .galeria-legenda').textContent = image.caption ?? '';
    this.viewer.querySelector('[data-ampliar]').hidden = !image.src || !!text(image.html);
    // aria-disabled mantém o foco no botão ao chegar ao fim.
    this.viewer.querySelector('[data-passo="-1"]')?.setAttribute('aria-disabled', index === 0);
    this.viewer.querySelector('[data-passo="1"]')?.setAttribute('aria-disabled', index === total - 1);
    for (const near of [this.#images[index + 1], this.#images[index - 1]]) if (near?.src && !text(near.html)) new Image().src = near.src;
    if (before !== null && before !== undefined && !calm()) this.stage.firstElementChild.animate([{ opacity: 0, translate: `${Math.sign(index - before) * 48}px 0` }, { opacity: 1, translate: '0 0' }], { duration: 240, easing: 'cubic-bezier(.05,.7,.1,1)' });
  }
  /** Amplia uma fotografia, com o ponto tocado à vista. Ampliada, desliza-se dentro dela. */
  #zoom(on, x = 0.5, y = 0.5) {
    const button = this.viewer.querySelector('[data-ampliar]'), { stage } = this;
    if (on && button.hidden) return;
    stage.classList.toggle('ampliada', on);
    if (on) {
      stage.tabIndex = 0;
      stage.setAttribute('role', 'region');
      stage.setAttribute('aria-label', this.#texts.zoomed);
      stage.dataset.desvanecer = 'y';
    } else {
      for (const name of ['tabindex', 'role', 'aria-label']) stage.removeAttribute(name);
      delete stage.dataset.desvanecer;
    }
    button.setAttribute('aria-pressed', on);
    button.setAttribute('aria-label', on ? this.#texts.unzoom : this.#texts.zoom);
    if (on) stage.scrollTo({ left: stage.scrollWidth * x - stage.clientWidth / 2, top: stage.scrollHeight * y - stage.clientHeight / 2, behavior: 'instant' });
  }
  #gestures() {
    const { stage } = this, view = globalThis.visualViewport;
    let start = null, tap = 0;
    const end = () => { start = null; if (stage.firstElementChild) stage.firstElementChild.style.translate = ''; };
    // Com a página ampliada por dois dedos, o gesto serve para a percorrer.
    this.pinch = new AbortController();
    view?.addEventListener('resize', () => stage.classList.toggle('pinca', view.scale > 1.01), { signal: this.pinch.signal });
    stage.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) return end();
      if (e.button || stage.matches('.ampliada, .pinca')) return;
      start = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    });
    stage.addEventListener('pointermove', (e) => {
      if (!start || !e.isPrimary) return;
      const dx = e.clientX - start.x, { index } = this.#level, last = this.#images.length - 1;
      if (Math.abs(dx) < 6) return;
      if (!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId);
      const stuck = (dx > 0 && index === 0) || (dx < 0 && index === last); // Nas pontas, resiste.
      stage.firstElementChild.style.translate = `${stuck ? dx / 4 : dx}px 0`;
    });
    stage.addEventListener('pointerup', (e) => {
      if (!start || !e.isPrimary) return;
      const step = swipeStep({ dx: e.clientX - start.x, dy: e.clientY - start.y, ms: e.timeStamp - start.at, width: stage.clientWidth });
      end();
      if (step) this.#go(this.#level.index + step);
    });
    stage.addEventListener('pointercancel', end);
    // Dois toques seguidos, ou duplo clique.
    stage.addEventListener('click', (e) => {
      const image = stage.querySelector('img');
      if (!image || (tap && e.timeStamp - tap > 350)) tap = 0;
      if (!image) return;
      if (!tap) { tap = e.timeStamp; return; }
      tap = 0;
      const r = image.getBoundingClientRect();
      this.#zoom(!stage.classList.contains('ampliada'), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
  }
});

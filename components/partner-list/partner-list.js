import Embla from '../../vendor/embla/embla-carousel.js';
import AutoScroll from '../../vendor/embla/auto-scroll.js';
import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { calm } from '../reveal/reveal.js';
import { segmented } from '../segmented/segmented.js';
const kindOf = (p) => p.kind || 'outros';
/** Um tipo novo nos dados aparece com o próprio nome, mesmo sem estar em kinds. */
const kindName = (k, kinds) => (Object.hasOwn(kinds, k) ? kinds[k] : k[0].toUpperCase() + k.slice(1));
/** Tipos presentes na lista: primeiro os de kinds, depois os novos. Função pura. */
export const kindsOf = (list, kinds = {}) => [...new Set([...Object.keys(kinds), ...list.map(kindOf)])].filter((k) => list.some((p) => kindOf(p) === k));
const MIN_SLIDES = 12; // O suficiente para dar a volta sem espaços vazios.
const initials = (name) => name.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
/** Só aceita ligações web; tudo o resto fica sem ligação. */
const web = (href) => /^(https?:\/\/|#)/.test(href ?? '');
export function partnerCard(p, copy = false) {
  const body = `<span class="parceiro-marca">${p.logo ? `<img src="${esc(p.logo)}" alt="" draggable="false">` : esc(initials(p.name))}</span><strong>${esc(p.name)}</strong><span>${esc(p.area)}</span>`;
  return web(p.href) ? `<a class="parceiro" href="${esc(p.href)}"${copy ? ' tabindex="-1"' : ''}${p.href.startsWith('#') ? '' : ' target="_blank" rel="noopener"'}>${body}</a>` : `<div class="parceiro">${body}</div>`;
}
/** Repete a lista até ter cartões suficientes. As cópias ficam marcadas. Função pura. */
export const fillLoop = (list, min = MIN_SLIDES) => (list.length ? Array.from({ length: Math.ceil(min / list.length) }, (_, n) => list.map((p) => ({ p, copy: n > 0 }))).flat() : []);
const rail = (list, name) => `<div class="parceiros" data-desvanecer="sempre"><ul aria-label="${esc(name)}">${fillLoop(list).map(({ p, copy }) => `<li${copy ? ' aria-hidden="true"' : ''}>${partnerCard(p, copy)}</li>`).join('')}</ul></div>`;
let count = 0;
/** partners: [{ name, area, kind, logo?, href? }]. Com mais de um tipo, mostra uma fila para cada um. kinds, opcional e definido antes: { tipo: 'Nome do grupo' }. */
customElements.define('partner-list', class extends HTMLElement {
  kinds = {};
  set partners(list) {
    const kinds = kindsOf(list, this.kinds), nameOf = (k) => kindName(k, this.kinds);
    this.innerHTML = `<div class="parceiros-topo">${this.getAttribute('titulo') ? `<h2>${esc(this.getAttribute('titulo'))}</h2>` : ''}<div class="parceiros-comandos"><button type="button" class="botao-icone anterior" data-passo="-1" aria-label="Parceiros anteriores">${icon('seta')}</button><button type="button" class="botao-icone" data-mover></button><button type="button" class="botao-icone" data-passo="1" aria-label="Parceiros seguintes">${icon('seta')}</button></div>${kinds.length > 1 ? `<form>${segmented({ name: `rede-${++count}`, legend: 'Mostrar', options: [['', 'Todos'], ...kinds.map((k) => [k, nameOf(k)])], value: '' })}</form>` : ''}</div><div class="parceiros-filas"></div><p class="so-leitor" role="status"></p>`;
    this.playing = !calm();
    const draw = (kind = '') => {
      const shown = list.filter((p) => !kind || kindOf(p) === kind);
      const rows = kind || kinds.length < 2 ? [[shown, kind ? nameOf(kind) : 'Rede']] : kinds.map((k) => [list.filter((p) => kindOf(p) === k), nameOf(k)]);
      this.stop();
      this.querySelector('.parceiros-filas').innerHTML = rows.map((r) => rail(...r)).join('');
      this.querySelector('[role=status]').textContent = `${shown.length} ${shown.length === 1 ? 'entidade' : 'entidades'} na rede`;
      this.start();
    };
    this.onchange = (e) => draw(e.target.value);
    this.onclick = (e) => {
      const step = e.target.closest('[data-passo]')?.dataset.passo;
      if (step) {
        this.move(false); // Quem usa as setas quer escolher, por isso a fila fica parada.
        this.rails.forEach((r) => (step > 0 ? r.scrollNext(calm()) : r.scrollPrev(calm())));
      } else if (e.target.closest('[data-mover]')) this.move(!this.playing);
    };
    draw();
  }
  start() {
    this.rails = [...this.querySelectorAll('.parceiros')].map((el, i) => Embla(el, { loop: true, dragFree: true, align: 'start' }, [
      AutoScroll({ speed: 0.7, startDelay: 0, direction: i % 2 ? 'backward' : 'forward', playOnInit: false, stopOnInteraction: true, stopOnFocusIn: false }),
    ]));
    this.waiting = false;
    // Podem chegar vários registos de uma vez: vale o último.
    // Só se move quando está à vista e ninguém está a ler ou a escolher um cartão.
    this.watcher = new IntersectionObserver((list) => { this.visible = list.at(-1).isIntersecting; this.update(); });
    this.watcher.observe(this.querySelector('.parceiros-filas'));
    const area = this.querySelector('.parceiros-filas');
    const wait = (value) => () => { this.waiting = value; this.update(); };
    area.onpointerenter = (e) => { if (e.pointerType === 'mouse') wait(true)(); };
    area.onpointerleave = area.onfocusout = wait(false);
    area.onfocusin = wait(true);
    // Depois de arrastar, retoma o movimento, a não ser que esteja em pausa.
    this.rails.forEach((r) => r.on('settle', () => this.update()));
    this.move(this.playing);
  }
  move(playing) {
    this.playing = playing;
    const button = this.querySelector('[data-mover]');
    button.innerHTML = icon(playing ? 'pausa' : 'mover');
    button.setAttribute('aria-label', playing ? 'Pausar o movimento' : 'Pôr em movimento');
    this.update();
  }
  update() {
    const run = this.playing && this.visible && !this.waiting;
    this.rails?.forEach((r) => r.plugins().autoScroll?.[run ? 'play' : 'stop']());
  }
  stop() {
    this.watcher?.disconnect();
    this.rails?.forEach((r) => r.destroy());
    this.rails = null;
  }
  disconnectedCallback() { this.stop(); }
});

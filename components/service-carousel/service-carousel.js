import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { categoryScene } from '../illustration/illustration.js';
import { calm } from '../reveal/reveal.js';
/** Índice do cartão mais perto do centro. Nos extremos, devolve o primeiro ou o último. Função pura. */
export function activeSlide({ position, visible, total, centers }) {
  if (position <= 2) return 0;
  if (total - visible - position <= 2) return centers.length - 1;
  const middle = position + visible / 2;
  return centers.reduce((best, c, i) => (Math.abs(c - middle) < Math.abs(centers[best] - middle) ? i : best), 0);
}
/** items: [{ id, icon?, name, text, points: [texto], href, action }]. */
customElements.define('service-carousel', class extends HTMLElement {
  set items(items) {
    if (!items?.length) { this.slides = []; this.replaceChildren(); return; }
    this.innerHTML = `<div class="carrossel" role="group" aria-roledescription="carrossel" aria-label="${esc(this.getAttribute('nome') || 'Destaques')}">
      <div class="carrossel-topo"><div class="carrossel-nomes" data-desvanecer="x">${items.map((s, i) => `<button type="button" data-ir="${i}">${s.icon ? icon(s.icon) : ''}<span>${esc(s.name)}</span></button>`).join('')}</div>
      <div class="carrossel-comandos"><button type="button" class="botao-icone anterior" data-passo="-1" aria-label="${esc(this.getAttribute('anterior') || 'Anterior')}">${icon('seta')}</button><span class="so-leitor" role="status"></span><button type="button" class="botao-icone" data-passo="1" aria-label="${esc(this.getAttribute('seguinte') || 'Seguinte')}">${icon('seta')}</button></div></div>
      <ul class="carrossel-pista" data-desvanecer="x">${items.map((s, i) => `<li aria-label="${i + 1} de ${items.length}"><div class="carrossel-texto"><h3><a href="${esc(s.href)}">${esc(s.name)}</a></h3><p>${esc(s.text)}</p>${s.points?.length ? `<p class="carrossel-pontos">${s.points.map(esc).join(' · ')}</p>` : ''}<span class="ligacao" aria-hidden="true">${esc(s.action)} ${icon('seta')}</span></div>${categoryScene(s.id)}</li>`).join('')}</ul></div>`;
    this.track = this.querySelector('.carrossel-pista');
    this.slides = [...this.track.children];
    this.names = [...this.querySelectorAll('[data-ir]')];
    this.onclick = (e) => {
      const b = e.target.closest('[data-ir],[data-passo]');
      if (b && b.getAttribute('aria-disabled') !== 'true') this.go(b.dataset.ir ? Number(b.dataset.ir) : this.index + Number(b.dataset.passo));
    };
    const settle = () => { this.moving = false; this.sync(); };
    this.track.addEventListener('scroll', () => {
      clearTimeout(this.timer);
      this.timer = setTimeout(settle, 150); // Também funciona sem o evento scrollend.
      if (!this.moving) this.sync();
    }, { passive: true });
    this.show(0);
  }
  sync() {
    const t = this.track;
    this.show(activeSlide({ position: t.scrollLeft, visible: t.clientWidth, total: t.scrollWidth, centers: this.slides.map((s) => s.offsetLeft - t.offsetLeft + s.offsetWidth / 2) }));
  }
  go(i) {
    const t = this.track, s = this.slides[i];
    if (!s) return;
    const still = calm();
    this.moving = true;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.moving = false; }, 900);
    t.scrollTo({ left: s.offsetLeft - t.offsetLeft - (t.clientWidth - s.offsetWidth) / 2, behavior: still ? 'instant' : 'smooth' });
    this.show(i);
  }
  show(i) {
    if (!this.slides[i]) return;
    if (i === this.index && this.slides[i].classList.contains('ativo')) return;
    this.index = i;
    this.slides.forEach((s, n) => s.classList.toggle('ativo', n === i));
    this.names.forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    // aria-disabled mantém o foco no botão ao chegar ao fim.
    this.querySelector('[data-passo="-1"]').setAttribute('aria-disabled', i === 0);
    this.querySelector('[data-passo="1"]').setAttribute('aria-disabled', i === this.slides.length - 1);
    this.querySelector('[role=status]').textContent = `${i + 1} de ${this.slides.length}`;
    const row = this.names[0].parentElement, b = this.names[i];
    row.scrollTo({ left: b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2 });
  }
});

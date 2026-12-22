import { esc } from '../../js/core/dom.js';
import { calm } from '../reveal/reveal.js';
const LEVELS = ['baixa', 'meia', 'alta'];
const TEXTS = { up: 'Subir a lista', down: 'Baixar a lista', levels: { baixa: 'Lista em baixo', meia: 'Lista a meia altura', alta: 'Lista aberta' } };
/** O nível mais perto de y, contando com a velocidade do gesto em píxeis por milissegundo. tops: { baixa, meia, alta }. Função pura. */
export function nearestLevel(y, speed, tops) {
  const aim = y + speed * 160;
  return LEVELS.reduce((best, l) => (Math.abs(tops[l] - aim) < Math.abs(tops[best] - aim) ? l : best), 'meia');
}
/**
 * Folha que sobe por cima do que está antes dela na página. Só atua com o atributo ativa; sem ele, é um bloco normal.
 * Quem desliza é a página: não há scroll dentro de scroll, e voltar repõe o sítio. Eventos: “altura”, com { level, height } em detail, e “tamanho”, quando a janela muda.
 * Tocar na pega sobe um nível de cada vez; em cima, desce até baixo. Assim, chega-se a todos sem arrastar.
 */
customElements.define('pull-sheet', class extends HTMLElement {
  #texts = TEXTS; #off = null; #told = '';
  connectedCallback() {
    if (!this.handle) {
      this.handle = Object.assign(document.createElement('button'), { type: 'button', className: 'folha-pega' });
      this.status = Object.assign(document.createElement('span'), { className: 'so-leitor' });
      this.status.setAttribute('role', 'status');
      this.prepend(this.handle, this.status);
      this.#drag();
    }
    const scroll = () => { if (this.active) this.#tell(); };
    addEventListener('scroll', scroll, { passive: true });
    const resize = () => { scroll(); this.dispatchEvent(new CustomEvent('tamanho')); };
    addEventListener('resize', resize);
    this.#off = () => { removeEventListener('scroll', scroll); removeEventListener('resize', resize); };
    this.#label();
  }
  disconnectedCallback() { this.#off?.(); }
  set texts(t) { this.#texts = { ...TEXTS, ...t }; this.#label(); }
  get active() { return this.hasAttribute('ativa'); }
  set active(on) { this.toggleAttribute('ativa', on); this.#told = ''; if (on) { this.#rest ??= 'meia'; this.setAttribute('altura', this.#rest); this.#tell(); } }
  #rest = null; // Altura quando a página está no topo: baixa ou meia.
  /** Onde a folha para quando está toda aberta: logo por baixo do que fica preso no topo. */
  get #limit() { return parseFloat(getComputedStyle(this.handle).top) || 0; }
  #descent = null; // A animação de descida: enquanto dura, a posição no ecrã ainda não é a verdadeira.
  get #open() { return this.#descent?.playState !== 'running' && scrollY > 0 && this.getBoundingClientRect().top <= this.#limit + 12; }
  get level() { return this.#open ? 'alta' : this.#rest ?? 'meia'; }
  set level(next) { this.#go(next); }
  /** Quanto da zona de trás fica tapado, com a página no topo. */
  get height() { return -parseFloat(getComputedStyle(this).marginTop) || 0; }
  #go(next, { smooth = true } = {}) {
    if (!this.active) { this.#rest = next === 'alta' ? 'meia' : next; return; }
    const before = this.getBoundingClientRect().top, move = smooth && !calm();
    this.style.removeProperty('translate');
    if (next === 'alta') {
      scrollTo({ top: scrollY + this.getBoundingClientRect().top - this.#limit, behavior: move ? 'smooth' : 'instant' });
    } else {
      this.#rest = next;
      this.setAttribute('altura', next);
      scrollTo({ top: 0, behavior: 'instant' });
      const by = before - this.getBoundingClientRect().top;
      if (move && by) {
        this.#descent = this.animate([{ translate: `0 ${by}px` }, { translate: '0 0' }], { duration: 300, easing: 'cubic-bezier(.05, .7, .1, 1)' });
        this.#descent.onfinish = () => this.#tell();
      }
    }
    this.#tell();
  }
  #tell() {
    this.#label();
    const now = `${this.level} ${this.height}`;
    if (now === this.#told) return;
    this.#told = now;
    this.setAttribute('nivel', this.level); // Para o CSS da página. altura é a de repouso.
    this.dispatchEvent(new CustomEvent('altura', { bubbles: true, detail: { level: this.level, height: this.height } }));
  }
  #label() {
    if (!this.handle) return;
    const { up, down } = this.#texts, text = this.level === 'alta' ? down : up;
    if (this.handle.getAttribute('aria-label') !== text) { this.handle.setAttribute('aria-label', text); this.handle.innerHTML = `<span class="folha-traco" aria-hidden="true"></span><span class="so-leitor">${esc(text)}</span>`; }
    this.handle.setAttribute('aria-expanded', this.level === 'alta');
  }
  #step(by) {
    const next = LEVELS[Math.min(2, Math.max(0, LEVELS.indexOf(this.level) + by))];
    this.#go(next);
    this.status.textContent = this.#texts.levels[next];
  }
  #drag() {
    const { handle } = this;
    let from = null, last = null, moved = false;
    handle.addEventListener('click', () => { if (!moved) this.#step(this.level === 'alta' ? -2 : 1); moved = false; });
    handle.addEventListener('keydown', (e) => { const by = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (by) { e.preventDefault(); this.#step(by); } });
    handle.addEventListener('pointerdown', (e) => { if (e.button) return; from = { y: e.clientY, scroll: scrollY }; last = { y: e.clientY, t: e.timeStamp, speed: 0 }; moved = false; handle.setPointerCapture(e.pointerId); });
    handle.addEventListener('pointermove', (e) => {
      if (!from || (!moved && Math.abs(e.clientY - from.y) < 5)) return;
      moved = true;
      const at = from.scroll - (e.clientY - from.y), time = e.timeStamp - last.t;
      // Para cima, desliza a página; abaixo do repouso, desce a folha.
      scrollTo({ top: Math.max(0, at), behavior: 'instant' });
      this.style.setProperty('translate', `0 ${Math.max(0, -at)}px`);
      if (time > 0) last = { y: e.clientY, t: e.timeStamp, speed: .6 * (e.clientY - last.y) / time + .4 * last.speed };
    });
    const end = (e) => {
      if (!from) return;
      from = null;
      if (!moved) return;
      setTimeout(() => { moved = false; }); // Só o clique deste arrasto é que não conta.
      const y = this.getBoundingClientRect().top, rest = this.getAttribute('altura'), top = y + scrollY - (parseFloat(this.style.getPropertyValue('translate').split(' ')[1]) || 0), height = this.height;
      const other = rest === 'meia' ? 'baixa' : 'meia';
      this.setAttribute('altura', other);
      const tops = { [rest]: top, [other]: top + height - this.height, alta: this.#limit };
      this.setAttribute('altura', rest);
      this.#go(nearestLevel(y, e.timeStamp - last.t < 80 ? last.speed : 0, tops));
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }
});

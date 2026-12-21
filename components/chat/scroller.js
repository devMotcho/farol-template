import { calm } from '../reveal/reveal.js';
export const GAP = 16; // Folga entre o topo da zona e a pergunta presa.
const TIME = 280; // Duração de um salto. O limite prometido é 300 ms.
const NEAR = 4;
/** Que saltos fazem sentido agora. tops: onde cada pergunta fica presa; end: fim do texto. Função pura. */
export const jumpsAt = ({ position, visible, tops, end }) => ({
  previous: tops.findLastIndex((t) => t < position - NEAR),
  next: tops.findIndex((t) => t > position + NEAR),
  more: end - (position + visible) > 24,
});
/**
 * Governa o deslize da conversa. Nada aqui mexe na posição por iniciativa própria:
 * só um salto pedido ou, depois de “Ir para o fim”, o acompanhamento do texto.
 */
export function createScroller(zone, onChange) {
  let moving = 0, following = false, last = 0;
  const limit = () => zone.scrollHeight - zone.clientHeight;
  const topOf = (el) => Math.max(0, el.getBoundingClientRect().top - zone.getBoundingClientRect().top + zone.scrollTop - GAP);
  const questions = () => [...zone.querySelectorAll('.chat-turno')];
  const endOf = () => { const el = zone.querySelector('.chat-turno:last-child .chat-resposta'); return el ? el.getBoundingClientRect().bottom - zone.getBoundingClientRect().top + zone.scrollTop : 0; };
  const set = (top) => { zone.scrollTop = top; last = zone.scrollTop; };
  const jumps = () => jumpsAt({ position: Math.min(zone.scrollTop, limit()), visible: zone.clientHeight, tops: questions().map((q) => Math.min(topOf(q), limit())), end: endOf() });
  const tell = () => onChange({ ...jumps(), following });
  const cancel = () => { cancelAnimationFrame(moving); moving = 0; };
  function go(target, { instant = calm(), done } = {}) {
    cancel();
    const from = zone.scrollTop, start = performance.now();
    if (instant || Math.abs(target() - from) < 1) { set(target()); done?.(); tell(); return; }
    const step = (now) => {
      const t = Math.min(1, Math.max(0, now - start) / TIME);
      set(from + (target() - from) * (1 - (1 - t) ** 3));
      moving = t < 1 ? requestAnimationFrame(step) : 0;
      if (!moving) { done?.(); tell(); }
    };
    moving = requestAnimationFrame(step);
  }
  zone.addEventListener('scroll', () => {
    if (!moving && zone.scrollTop < last - 1) following = false; // Alguém deslizou para cima.
    last = zone.scrollTop;
    tell();
  }, { passive: true });
  // Qualquer gesto da pessoa ganha a um salto em curso.
  zone.addEventListener('wheel', (e) => { cancel(); if (e.deltaY < 0) following = false; }, { passive: true });
  zone.addEventListener('touchstart', cancel, { passive: true });
  zone.addEventListener('pointerdown', cancel, { passive: true });
  zone.addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End| )/.test(e.key)) cancel(); });
  const resized = new ResizeObserver(tell);
  resized.observe(zone);
  return {
    pin(el, options) { following = false; go(() => Math.min(topOf(el), limit()), options); },
    jump(direction) { const at = jumps()[direction]; if (at >= 0) this.pin(questions()[at]); },
    toEnd() { go(limit, { done: () => { following = true; } }); },
    /** A chamar depois de cada escrita. */
    grew() {
      if (following && !moving) { const gap = limit() - zone.scrollTop; if (gap > 0.5) set(calm() ? limit() : zone.scrollTop + Math.max(1, gap * 0.2)); }
      tell();
    },
    /** Onde a pessoa está a ler, para continuar no mesmo sítio noutra forma da conversa. */
    place() {
      const line = zone.getBoundingClientRect().top + GAP, blocks = [...zone.querySelectorAll('.chat-pergunta, .chat-texto > *')];
      const block = blocks.findIndex((b) => b.getBoundingClientRect().bottom > line + 1);
      return { block, following };
    },
    restore({ block, following: keep }) {
      const el = zone.querySelectorAll('.chat-pergunta, .chat-texto > *')[block];
      if (el) this.pin(el, { instant: true });
      if (keep) { set(limit()); following = true; }
    },
    tell,
    leave() { cancel(); resized.disconnect(); },
  };
}

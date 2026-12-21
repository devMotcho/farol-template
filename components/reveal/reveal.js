const EASE = 'cubic-bezier(.2,.7,.2,1)';
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function enter(el, order = 0) {
  if (!el.classList.contains('por-revelar')) return;
  el.classList.remove('por-revelar');
  el.animate([{ opacity: 0, translate: '0 30px' }, { opacity: 1, translate: '0 0' }], { duration: 650, delay: order * 90, easing: EASE, fill: 'backwards' });
}
const watcher = 'IntersectionObserver' in globalThis ? new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((e, i) => { watcher.unobserve(e.target); enter(e.target, i); });
}, { rootMargin: '0px 0px -10% 0px' }) : null;
/** Prepara os elementos com data-revelar que ainda estão abaixo do ecrã. O que já se vê não é escondido. */
export function revealAll(root) {
  if (!watcher || calm()) return;
  root.querySelectorAll('[data-revelar]').forEach((el) => {
    (el.dataset.revelar === 'lista' ? [...el.children] : [el]).forEach((item) => {
      if (item.getBoundingClientRect().top < innerHeight) return;
      item.classList.add('por-revelar');
      watcher.observe(item);
    });
  });
}
/** Conta até ao valor. Se não for um número inteiro ou houver movimento reduzido, mostra-o logo. */
export function countUp(el, value) {
  if (calm() || !Number.isInteger(value) || value < 2) { el.textContent = value; return; }
  const start = performance.now(), run = (el.dataset.volta = String(start));
  const frame = (now) => {
    if (el.dataset.volta !== run) return;
    const t = Math.min(1, Math.max(0, now - start) / 700);
    el.textContent = Math.round(value * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
/** Liga o efeito uma vez. Cada mudança de página volta a preparar os elementos. */
export function startReveal(root) {
  document.addEventListener('rota', () => requestAnimationFrame(() => revealAll(root)));
  // Quem navega por teclado nunca chega a um elemento invisível.
  document.addEventListener('focusin', (e) => { const el = e.target.closest?.('.por-revelar'); if (el) enter(el); });
}

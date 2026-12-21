const SELECTOR = '[data-desvanecer=x],[data-desvanecer=y]';
const MARGIN = 2; // Tolerância para arredondamentos do navegador.
/** Diz de que lados há conteúdo escondido. Função pura. */
export function hiddenSides({ position, visible, total }) {
  const sides = [];
  if (position > MARGIN) sides.push('inicio');
  if (total - visible - position > MARGIN) sides.push('fim');
  return sides.join(' ');
}
const measure = (el) => hiddenSides(el.dataset.desvanecer === 'x'
  ? { position: el.scrollLeft, visible: el.clientWidth, total: el.scrollWidth }
  : { position: el.scrollTop, visible: el.clientHeight, total: el.scrollHeight });
/** Ativa o efeito em toda a página, incluindo elementos criados mais tarde. footer: seletor do rodapé, se tiver outra cor de fundo. */
export function startScrollFade({ footer } = {}) {
  const page = document.createElement('div');
  page.className = 'desvanecer-pagina';
  page.setAttribute('aria-hidden', 'true');
  document.body.append(page);
  // Sai antes do rodapé.
  const pageEnds = () => document.documentElement.scrollHeight - innerHeight - scrollY <= ((footer && document.querySelector(footer)?.offsetHeight) || 0) + MARGIN;
  const changed = new Set(); // Zonas por medir; document é a página.
  /** Junta os pedidos e mede uma vez por fotograma. Lê tudo antes de escrever, para o navegador não recalcular a meio. */
  const refresh = (area) => {
    if (!changed.size) requestAnimationFrame(() => {
      const areas = [...changed].filter((el) => el !== document && el.isConnected);
      const ends = changed.has(document) ? pageEnds() : page.hidden;
      const sides = areas.map(measure);
      changed.clear();
      areas.forEach((el, i) => { if (el.dataset.mais !== sides[i]) el.dataset.mais = sides[i]; });
      page.hidden = ends;
    });
    changed.add(area);
  };
  // O conteúdo escondido muda quando muda o tamanho da zona ou de um dos seus filhos.
  const sizes = new ResizeObserver((entries) => entries.forEach(({ target }) => {
    if (!target.isConnected) return sizes.unobserve(target);
    if (target === document.body) return refresh(document);
    [target, target.parentElement].forEach((el) => { if (el.matches(SELECTOR)) refresh(el); });
  }));
  const watch = (area) => [area, ...area.children].forEach((el) => sizes.observe(el));
  const watchAll = (root) => { if (root.matches(SELECTOR)) watch(root); root.querySelectorAll(SELECTOR).forEach(watch); };
  new MutationObserver((changes) => changes.forEach(({ type, target, addedNodes }) => {
    if (type === 'attributes') { if (target.matches(SELECTOR)) watch(target); return; }
    const area = target.closest(SELECTOR);
    if (area) refresh(area);
    addedNodes.forEach((node) => {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (area === target) sizes.observe(node);
      watchAll(node);
    });
  })).observe(document.body, { childList: true, subtree: true, attributeFilter: ['data-desvanecer'] });
  document.addEventListener('scroll', ({ target }) => { if (target === document || target.matches?.(SELECTOR)) refresh(target); }, { capture: true, passive: true });
  addEventListener('resize', () => refresh(document));
  sizes.observe(document.body);
  watchAll(document.body);
}

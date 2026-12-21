/**
 * No telemóvel, o teclado tapa o fundo da página sem mudar a altura dela.
 * Enquanto está aberto, põe em <html> data-teclado e as medidas do que se vê: --chat-alto e --chat-topo.
 */
export function followKeyboard() {
  const view = globalThis.visualViewport, root = document.documentElement;
  if (!view) return () => {};
  const clear = () => { root.removeAttribute('data-teclado'); root.style.removeProperty('--chat-alto'); root.style.removeProperty('--chat-topo'); };
  const measure = () => {
    // Com a página ampliada pelos dedos, a zona visível também encolhe, mas não é o teclado.
    if (view.scale > 1.05 || innerHeight - view.height < 120) return clear();
    root.setAttribute('data-teclado', '');
    root.style.setProperty('--chat-alto', `${view.height}px`);
    root.style.setProperty('--chat-topo', `${view.offsetTop}px`);
  };
  view.addEventListener('resize', measure);
  view.addEventListener('scroll', measure);
  measure();
  return () => { view.removeEventListener('resize', measure); view.removeEventListener('scroll', measure); clear(); };
}

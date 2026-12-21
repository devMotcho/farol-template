const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape obrigatório para qualquer valor inserido em HTML. */
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => map[c]);
export const options = (items, selected, emptyLabel) =>
  `<option value="">${esc(emptyLabel)}</option>` +
  items.map((i) => `<option value="${esc(i.id)}"${i.id === selected ? ' selected' : ''}>${esc(i.name)}</option>`).join('');
export function announce(text) {
  const el = document.querySelector('#aviso');
  el.textContent = text;
  el.classList.add('visivel');
  clearTimeout(announce.timer);
  announce.timer = setTimeout(() => el.classList.remove('visivel'), 3200);
}
/** Fecha ao tocar fora do painel ou num botão [data-fechar], mas não no espaço vazio interior. */
export function closeOnBackdrop(dialog) {
  dialog.addEventListener('click', (e) => {
    const r = dialog.getBoundingClientRect();
    const outside = e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    if (outside || e.target.closest('[data-fechar]')) dialog.close();
  });
}

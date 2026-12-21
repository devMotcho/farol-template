const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape obrigatório para qualquer valor inserido em HTML. */
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => map[c]);
/** 35 → "35 €"; 12.5 → "12,50 €". */
export const euros = (n) => `${n.toLocaleString('pt-PT', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;
export const options = (items, selected, emptyLabel) =>
  `<option value="">${esc(emptyLabel)}</option>` +
  items.map((i) => `<option value="${esc(i.id)}"${i.id === selected ? ' selected' : ''}>${esc(i.name)}</option>`).join('');
/** Mostra um aviso curto. link, opcional: { label, href }. Com ligação fica mais tempo, para dar para tocar. */
export function announce(text, link) {
  const el = document.querySelector('#aviso');
  el.textContent = text;
  if (link) el.append(' ', Object.assign(document.createElement('a'), { href: link.href, textContent: link.label }));
  el.classList.add('visivel');
  clearTimeout(announce.timer);
  announce.timer = setTimeout(hideNotice, link ? 6000 : 3200);
}
/** Fecha o aviso com ligação ao mudar de página. Os outros acabam sozinhos. */
export const leaveNotice = () => { if (document.querySelector('#aviso > a')) hideNotice(); };
function hideNotice() {
  clearTimeout(announce.timer);
  const el = document.querySelector('#aviso');
  el.classList.remove('visivel');
  el.querySelector(':scope > a')?.remove();
}

import { esc } from '../../js/core/dom.js';
// Símbolos simples, desenhados para este projeto.
const networks = {
  instagram: ['Instagram', '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.4 7.6h.01"/>'],
  facebook: ['Facebook', '<path d="M15.5 4H14a3.5 3.5 0 0 0-3.5 3.5V21M7 12h7.5"/>'],
  linkedin: ['LinkedIn', '<path d="M6 10v9M6 5.5v.01M11 19v-9M11 14c0-5 7-5 7 0v5"/>'],
  youtube: ['YouTube', '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>'],
  tiktok: ['TikTok', '<path d="M13 4v11a3.5 3.5 0 1 1-3.5-3.5M13 4c.4 2.8 2.2 4.4 5 4.6"/>'],
};
/** items: [{ network, handle?, text?, href? }]. As redes sem endereço https ficam juntas, por baixo de um só “Em breve”. Redes desconhecidas são ignoradas. */
export function socialLinks({ title, text, items }) {
  const list = items.filter((i) => Object.hasOwn(networks, i.network));
  if (!list.length) return '';
  const live = (i) => /^https:\/\//.test(i.href ?? '');
  const row = (i) => {
    const [name, path] = networks[i.network], detail = (live(i) && i.handle) || i.text;
    const body = `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${path}</svg><span><strong>${name}</strong>${detail ? `<span>${esc(detail)}</span>` : ''}</span>`;
    return `<li>${live(i) ? `<a class="rede" href="${esc(i.href)}" target="_blank" rel="noopener">${body}</a>` : `<div class="rede">${body}</div>`}</li>`;
  };
  const group = (rows) => (rows.length ? `<ul>${rows.map(row).join('')}</ul>` : '');
  const soon = list.filter((i) => !live(i));
  return `<section class="redes"><h2>${esc(title)}</h2><p>${esc(text)}</p>${group(list.filter(live))}${soon.length ? `<p class="redes-breve">Em breve</p>${group(soon)}` : ''}</section>`;
}

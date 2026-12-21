import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { categoryScene } from '../illustration/illustration.js';
const STORES = [['ios', 'iPhone', 'App Store'], ['android', 'Android', 'Google Play']];
const live = (href) => /^https:\/\//.test(href ?? '');
/** As lojas com endereço são ligações; as restantes ficam numa só frase. */
const stores = (app) => {
  const ready = STORES.filter(([id]) => live(app[id])), soon = STORES.filter(([id]) => !live(app[id]));
  return `${ready.length ? `<div class="lojas">${ready.map(([id, device, name]) => `<a class="loja" href="${esc(app[id])}" target="_blank" rel="noopener"><strong>${device}</strong><span>${name}</span></a>`).join('')}</div>` : ''}${soon.length ? `<p class="app-breve">Em breve para ${soon.map(([, device]) => device).join(' e ')}</p>` : ''}`;
};
/** app: { ios, android }. Sem endereço https, a loja aparece como “Em breve”. */
export const appCard = ({ title, text, points = [], app = {}, scenes = [] }) => `<section class="app-cartao" data-revelar><div class="app-texto"><h2>${esc(title)}</h2><p>${esc(text)}</p>${points.length ? `<ul>${points.map(([i, t]) => `<li>${icon(i)}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}${stores(app)}</div>
  <div class="telefone" aria-hidden="true"><div class="telefone-ecra"><div class="telefone-topo"></div>${scenes.map((id) => `<div class="telefone-cena">${categoryScene(id)}</div>`).join('')}<div class="telefone-abas">${['inicio', 'pesquisar', 'guardar', 'apoio'].map(icon).join('')}</div></div></div></section>`;

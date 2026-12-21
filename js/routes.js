// Os endereços do site: nomes, títulos, menu e ordem. É o único sítio onde se escrevem.
import { ROOT } from './core/links.js';
/** O que aparece no endereço de cada página. Mudar um endereço é mudar o texto aqui, e só aqui. */
export const NAMES = { home: '', search: 'pesquisar', listing: 'servico', contact: 'contacto', saved: 'guardados', support: 'apoio', assistant: 'assistente' };
/**
 * Uma linha por página. name é o que aparece no endereço; title, o do separador do navegador.
 * menu: { label, icon } põe a página no menu, pela ordem desta lista; counter mostra o número de guardados.
 * under: separador que fica aceso numa página que não está no menu.
 */
export const PAGES = [
  { name: NAMES.home, title: 'Início', menu: { label: 'Início', icon: 'inicio' } },
  { name: NAMES.search, title: 'Pesquisar', menu: { label: 'Pesquisar', icon: 'pesquisar' } },
  { name: NAMES.listing, title: 'Prestador', under: NAMES.search },
  { name: NAMES.contact, title: 'Pedir contacto', under: NAMES.search },
  { name: NAMES.saved, title: 'Guardados', menu: { label: 'Guardados', icon: 'guardar', counter: true } },
  { name: NAMES.support, title: 'Apoio', menu: { label: 'Apoio', icon: 'apoio' } },
  { name: NAMES.assistant, title: 'Assistente' },
];
const address = (name, query = '') => `${ROOT}${name}${query && `?${query}`}`;
const id = encodeURIComponent;
/** Páginas do menu: [{ id, label, icon, counter?, href }]. */
export const MENU = PAGES.filter((p) => p.menu).map(({ name, menu }) => ({ id: name, ...menu, href: address(name) }));
/** Ordem dos separadores: decide de que lado entra cada página. */
export const ORDER = MENU.map((p) => p.id);
/** Constrói cada endereço. search() aceita filtros já em texto, ou um objeto como { cat: 'casa' }. */
export const to = {
  home: () => address(NAMES.home),
  search: (filters = '') => address(NAMES.search, typeof filters === 'string' ? filters : new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString()),
  /** view, opcional: o que está aberto na galeria, { imagens: 'todas', imagem: 3 }. */
  listing: (listing, view = {}) => address(`${NAMES.listing}/${id(listing)}`, new URLSearchParams(Object.entries(view).filter(([, v]) => v)).toString()),
  contact: (listing) => address(NAMES.contact, `servico=${id(listing)}`),
  saved: () => address(NAMES.saved),
  compare: (listings) => address(NAMES.saved, `comparar=${listings.map(id).join(',')}`),
  support: () => address(NAMES.support),
  assistant: () => address(NAMES.assistant),
};
export { isInternal } from './core/links.js';
/** Nome dado a um endereço que não existe. */
export const LOST = 'perdida';
/** Lê o endereço. Um endereço desconhecido ou malformado devolve LOST, nunca um erro. Função pura. */
export function readRoute(hash) {
  const [, path = '', query = ''] = hash.match(/^#\/([^?]*)\??(.*)$/s) ?? [];
  const [name, item = ''] = path.split('/');
  // Endereço antigo do pedido de contacto, que ainda pode estar em favoritos.
  if (name === NAMES.support && new URLSearchParams(query).has('servico')) return { name: NAMES.contact, id: '', query };
  try { return PAGES.some((p) => p.name === name) ? { name, id: decodeURIComponent(item), query } : { name: LOST, id: '', query: '' }; }
  catch { return { name: LOST, id: '', query: '' }; }
}

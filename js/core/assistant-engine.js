import { normalize, toQuery } from './search.js';
const escapeRe = (s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
/** Procura palavras inteiras. Um "*" no fim aceita qualquer terminação. */
const matcher = (text) => (...words) => words.some((w) => new RegExp(`(^|[^a-z0-9])${escapeRe(normalize(w)).replace(/\*$/, '[a-z0-9]*')}($|[^a-z0-9])`).test(text));
/** Motor local. Devolve sempre { text, actions: [{ label, href }] }. */
export function localReply(message, { categories, districts }) {
  const has = matcher(normalize(message));
  const support = { label: 'Falar com o apoio', href: '#/apoio' };
  if (has('apoio', 'humano', 'reclama*', 'falar com uma pessoa', 'falar com alguem')) return { text: 'A equipa de apoio pode ajudar. Descreva a situação no formulário.', actions: [support] };
  const cat = categories.find((c) => has(...c.keywords));
  const town = districts.flatMap((d) => d.towns.map((t) => ({ ...t, district: d.id }))).find((t) => has(t.name, ...(t.alias ?? [])));
  const district = districts.find((d) => has(d.name));
  const mode = has('online') ? 'online' : has('domicilio') ? 'domicilio' : '';
  if (cat || town || district || mode) {
    const filters = { cat: cat?.id, modo: mode };
    if (district) filters.distrito = district.id;
    else if (town) Object.assign(filters, { distrito: town.district, concelho: town.id });
    const where = district?.name ?? town?.name;
    const how = { online: ', online', domicilio: ', ao domicílio' }[mode] ?? '';
    return { text: `Preparei a pesquisa: ${cat?.name ?? 'todos os serviços'}${where ? ` em ${where}` : ', em todas as zonas'}${how}.`, actions: [{ label: 'Ver resultados', href: `#/pesquisar?${toQuery(filters)}` }] };
  }
  if (has('tema', 'temas', 'cor', 'cores', 'escuro')) return { text: 'Pode mudar as cores, o modo claro ou escuro e o tamanho do texto no botão de aparência, no topo da página.', actions: [] };
  if (has('guardad*', 'favorit*')) return { text: 'Os serviços que guardou estão todos na mesma lista, neste dispositivo.', actions: [{ label: 'Ver guardados', href: '#/guardados' }] };
  if (has('preco*', 'custa*', 'custo*', 'valor*')) return { text: 'Cada serviço mostra um preço “desde”. O valor final é confirmado pelo prestador.', actions: [] };
  return { text: 'Não percebi o que procura. Diga-me um serviço e uma zona, por exemplo “canalizador em Lisboa”.', actions: [support] };
}
export async function getReply(message, taxonomy, endpoint) {
  if (!endpoint) return localReply(message, taxonomy);
  const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
  if (!res.ok) throw new Error(`Assistente: ${res.status}`);
  const data = await res.json();
  // Só aceita ligações internas vindas do servidor.
  return { text: String(data.text ?? ''), actions: (data.actions ?? []).filter((a) => String(a.href).startsWith('#/')) };
}

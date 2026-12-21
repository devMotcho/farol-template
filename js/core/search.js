// Funções puras: sem DOM, para poderem ser testadas e reutilizadas numa app.
export const normalize = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const FILTERS = ['q', 'cat', 'distrito', 'concelho', 'modo', 'aberto', 'perto', 'ordem'];

export function fromQuery(query = '') {
  const params = new URLSearchParams(query);
  return Object.fromEntries(FILTERS.map((k) => [k, params.get(k) ?? '']));
}
export function toQuery(filters) {
  const params = new URLSearchParams();
  for (const k of FILTERS) if (filters[k]) params.set(k, filters[k]);
  return params.toString();
}
export function isOpen(listing, now = new Date()) {
  const { days, from, to } = listing.hours;
  return days.includes(now.getDay()) && now.getHours() >= from && now.getHours() < to;
}
const DAY = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
/** Estado legível: aberto até, ou quando volta a abrir. */
export function openStatus(listing, now = new Date()) {
  const { days, from, to } = listing.hours;
  if (isOpen(listing, now)) return { open: true, text: `Aberto até às ${to}h` };
  for (let i = 0; i <= 7; i++) {
    const day = (now.getDay() + i) % 7;
    if (!days.includes(day) || (i === 0 && now.getHours() >= from)) continue;
    return { open: false, text: `Abre ${i === 0 ? '' : i === 1 ? 'amanhã ' : `${DAY[day]} `}às ${from}h` };
  }
  return { open: false, text: 'Horário a confirmar' };
}
export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export function searchListings(listings, filters, taxonomy, { now = new Date(), origin = null } = {}) {
  const words = normalize(filters.q).split(/\s+/).filter(Boolean);
  const towns = new Map(taxonomy.districts.flatMap((d) => d.towns.map((t) => [t.id, t])));
  const cats = new Map(taxonomy.categories.map((c) => [c.id, c]));
  const found = listings.filter((l) => {
    const haystack = normalize([l.name, l.summary, cats.get(l.category)?.name, towns.get(l.town)?.name].join(' '));
    return words.every((w) => haystack.includes(w)) &&
      (!filters.cat || l.category === filters.cat) &&
      (!filters.distrito || l.district === filters.distrito) &&
      (!filters.concelho || l.town === filters.concelho) &&
      (!filters.modo || l.modes.includes(filters.modo)) &&
      (!filters.aberto || isOpen(l, now));
  });
  const near = filters.perto && origin;
  const result = near ? found.map((l) => ({ ...l, distance: distanceKm(origin, towns.get(l.town)) })) : found;
  if (filters.ordem === 'preco') return result.sort((a, b) => a.priceFrom - b.priceFrom);
  if (filters.ordem === 'nome') return result.sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  return near ? result.sort((a, b) => a.distance - b.distance) : result;
}

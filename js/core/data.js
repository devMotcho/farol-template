export const data = { listings: [], taxonomy: { categories: [], districts: [] }, faq: [] };
let pending;
async function json(name) {
  const res = await fetch(`data/${name}.json`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json();
}
/** Único ponto de acesso aos dados. Para usar uma API, altere só este ficheiro. */
export function loadData() {
  pending ??= Promise.all(['listings', 'taxonomy', 'faq'].map(json))
    .then(([listings, taxonomy, faq]) => Object.assign(data, { listings, taxonomy, faq }))
    .catch((e) => { pending = null; throw e; });
  return pending;
}
export const category = (id) => data.taxonomy.categories.find((c) => c.id === id);
export const district = (id) => data.taxonomy.districts.find((d) => d.id === id);
export const town = (id) => data.taxonomy.districts.flatMap((d) => d.towns).find((t) => t.id === id);

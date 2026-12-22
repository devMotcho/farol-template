// Contas do mapa: formas, projeção, enquadramento e o que se sobrepõe. Sem DOM, para se testar e usar noutros projetos.
// Um ponto é { lat, lng }. Limites são { south, west, north, east }. No plano, x e y vão de 0 a 1 (Web Mercator).
const RAD = Math.PI / 180, TILE = 256;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function distanceKm(a, b) {
  const h = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lng - a.lng) * RAD / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
/** Coordenadas utilizáveis: dois números, dentro do mundo. */
export const isPoint = (p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng) && Math.abs(p.lat) <= 85 && Math.abs(p.lng) <= 180;

// Projeção
export const project = ({ lat, lng }) => ({ x: lng / 360 + 0.5, y: 0.5 - Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)) / (2 * Math.PI) });
export const unproject = ({ x, y }) => ({ lat: (2 * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - Math.PI / 2) / RAD, lng: (x - 0.5) * 360 });
/** Quantos píxeis tem o mundo inteiro neste nível. */
export const scaleOf = (zoom) => TILE * 2 ** zoom;
/** Quantos metros vale um píxel, nesta latitude. */
export const metresPerPixel = (lat, zoom) => 40075016.686 * Math.cos(lat * RAD) / scaleOf(zoom);

// Vista: { x, y, zoom, width, height }. x e y são o centro, no plano.
export const toScreen = (view, { x, y }) => ({ x: (x - view.x) * scaleOf(view.zoom) + view.width / 2, y: (y - view.y) * scaleOf(view.zoom) + view.height / 2 });
export const toWorld = (view, { x, y }) => ({ x: view.x + (x - view.width / 2) / scaleOf(view.zoom), y: view.y + (y - view.height / 2) / scaleOf(view.zoom) });
/** Muda o nível sem mexer no ponto do ecrã indicado, por exemplo o do rato. */
export function zoomAround(view, zoom, at = { x: view.width / 2, y: view.height / 2 }) {
  const fixed = toWorld(view, at), s = scaleOf(zoom);
  return { ...view, zoom, x: fixed.x - (at.x - view.width / 2) / s, y: fixed.y - (at.y - view.height / 2) / s };
}
/** Move a vista em píxeis. */
export const pan = (view, dx, dy) => ({ ...view, x: view.x - dx / scaleOf(view.zoom), y: view.y - dy / scaleOf(view.zoom) });
/** O centro nunca sai de limits, nem o nível de [min, max]. */
export function keepInside(view, limits, [min, max]) {
  const a = project({ lat: limits.north, lng: limits.west }), b = project({ lat: limits.south, lng: limits.east });
  return { ...view, zoom: clamp(view.zoom, min, max), x: clamp(view.x, a.x, b.x), y: clamp(view.y, a.y, b.y) };
}
/** Vista em que os limites cabem, com margens: { top, right, bottom, left } em píxeis. */
export function fitBounds(bounds, { width, height }, { padding = {}, min = 0, max = 20 } = {}) {
  const { top = 0, right = 0, bottom = 0, left = 0 } = padding;
  const a = project({ lat: bounds.north, lng: bounds.west }), b = project({ lat: bounds.south, lng: bounds.east });
  const w = Math.max(40, width - left - right), h = Math.max(40, height - top - bottom);
  const zoom = clamp(Math.log2(Math.min(w / Math.max(b.x - a.x, 1e-9), h / Math.max(b.y - a.y, 1e-9)) / TILE), min, max), s = scaleOf(zoom);
  return { width, height, zoom, x: (a.x + b.x) / 2 + (right - left) / 2 / s, y: (a.y + b.y) / 2 + (bottom - top) / 2 / s };
}
/** Limites do que se vê, sem as margens. */
export function boundsOfView(view, { top = 0, right = 0, bottom = 0, left = 0 } = {}) {
  const a = unproject(toWorld(view, { x: left, y: top })), b = unproject(toWorld(view, { x: view.width - right, y: view.height - bottom }));
  return { south: b.lat, west: a.lng, north: a.lat, east: b.lng };
}
/** Vista a caminho de outra: t vai de 0 a 1. Aproxima e desloca-se em linha reta no ecrã. */
export function between(from, to, t) {
  const zoom = from.zoom + (to.zoom - from.zoom) * t, a = 1 / scaleOf(from.zoom), b = 1 / scaleOf(to.zoom);
  const k = Math.abs(to.zoom - from.zoom) < 1e-6 ? t : (a - 1 / scaleOf(zoom)) / (a - b);
  return { ...to, zoom, x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
}

// Limites
export function boundsOf(points) {
  const all = points.filter(isPoint);
  return all.length ? { south: Math.min(...all.map((p) => p.lat)), west: Math.min(...all.map((p) => p.lng)), north: Math.max(...all.map((p) => p.lat)), east: Math.max(...all.map((p) => p.lng)) } : null;
}
export const inBounds = (p, b) => p.lat >= b.south && p.lat <= b.north && p.lng >= b.west && p.lng <= b.east;
export const centreOf = (b) => ({ lat: (b.south + b.north) / 2, lng: (b.west + b.east) / 2 });
export const joinBounds = (list) => boundsOf(list.flatMap((b) => [{ lat: b.south, lng: b.west }, { lat: b.north, lng: b.east }]));
/** Para o endereço: “41.2,-7.31,41.95,-6.19” (sul, oeste, norte, este), com cerca de 100 m de rigor. */
export const boundsToText = (b) => [b.south, b.west, b.north, b.east].map((n) => String(Number(n.toFixed(3)))).join(',');
/** Lê o que boundsToText() escreve. Devolve null se não forem limites possíveis. */
export function boundsFromText(text) {
  const parts = String(text ?? '').split(',');
  if (parts.length !== 4 || parts.some((p) => !/^-?\d{1,3}(\.\d{1,6})?$/.test(p))) return null;
  const [south, west, north, east] = parts.map(Number);
  return south < north && west < east && Math.abs(south) <= 85 && Math.abs(north) <= 85 && Math.abs(west) <= 180 && Math.abs(east) <= 180 ? { south, west, north, east } : null;
}

// Formas
/** Está dentro? rings: listas de { x, y } ou de números seguidos [x, y, x, y…]. Buracos contam como fora. */
export function inRings(rings, { x, y }) {
  let inside = false;
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if (r[i + 1] > y !== r[j + 1] > y && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
  }
  return inside;
}
/** Polígono simples, em [[lng, lat], …], pronto a desenhar. */
export const toRing = (coords) => Float64Array.from(coords.flatMap(([lng, lat]) => { const p = project({ lat, lng }); return [p.x, p.y]; }));
/**
 * Lê um TopoJSON. fields: nomes das propriedades { id, name, group }.
 * Devolve { arcs, shapes: [{ id, name, group, rings, parts, arcs, box, bounds }], borders: [{ arc, kind }] }.
 * parts: cada anel como lista de troços, em que ~n é o troço n ao contrário. arcs são números seguidos [x, y, …] no plano. kind: exterior (só um lado), grupo (entre grupos) ou interior.
 */
export function readTopology(topology, { object = Object.keys(topology.objects)[0], fields = { id: 'id', name: 'n', group: 'd' } } = {}) {
  const { scale = [1, 1], translate = [0, 0] } = topology.transform ?? {}, delta = !!topology.transform;
  const arcs = topology.arcs.map((arc) => {
    const out = new Float64Array(arc.length * 2);
    let x = 0, y = 0;
    arc.forEach((p, i) => {
      if (delta) { x += p[0]; y += p[1]; } else [x, y] = p;
      const at = project({ lng: x * scale[0] + translate[0], lat: y * scale[1] + translate[1] });
      out[i * 2] = at.x; out[i * 2 + 1] = at.y;
    });
    return out;
  });
  const owners = arcs.map(() => []);
  const shapes = topology.objects[object].geometries.map((g, index) => {
    const parts = (g.type === 'MultiPolygon' ? g.arcs : [g.arcs]).flat(), used = new Set();
    const rings = parts.map((list) => {
      const points = [];
      for (const id of list) {
        const n = id < 0 ? ~id : id, arc = arcs[n];
        used.add(n);
        // O último ponto de um troço é o primeiro do seguinte.
        if (id < 0) for (let i = arc.length - 2; i >= 2; i -= 2) points.push(arc[i], arc[i + 1]);
        else for (let i = 0; i < arc.length - 2; i += 2) points.push(arc[i], arc[i + 1]);
      }
      return Float64Array.from(points);
    });
    used.forEach((n) => owners[n].push(index));
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const r of rings) for (let i = 0; i < r.length; i += 2) { box[0] = Math.min(box[0], r[i]); box[1] = Math.min(box[1], r[i + 1]); box[2] = Math.max(box[2], r[i]); box[3] = Math.max(box[3], r[i + 1]); }
    const a = unproject({ x: box[0], y: box[1] }), b = unproject({ x: box[2], y: box[3] });
    return { id: String(g.properties[fields.id]), name: g.properties[fields.name], group: g.properties[fields.group], rings, parts, arcs: [...used], box, bounds: { south: b.lat, west: a.lng, north: a.lat, east: b.lng } };
  });
  const borders = arcs.map((_, arc) => ({ arc, kind: owners[arc].length < 2 ? 'exterior' : shapes[owners[arc][0]].group !== shapes[owners[arc][1]].group ? 'grupo' : 'interior' }));
  return { arcs, shapes, borders };
}
/** A forma onde fica um ponto, ou null se for no mar ou fora do país. */
export function shapeAt(shapes, point) {
  const p = project(point);
  return shapes.find(({ box, rings }) => p.x >= box[0] && p.x <= box[2] && p.y >= box[1] && p.y <= box[3] && inRings(rings, p)) ?? null;
}
/** Como shapeAt() mas, fora de todas, dá a mais próxima até esta distância: os limites são simplificados e um cais pode ficar na água. */
export function shapeNear(shapes, point, km = 1) {
  const inside = shapeAt(shapes, point);
  if (inside) return inside;
  const p = project(point), reach = km * 1000 / metresPerPixel(point.lat, 0) / scaleOf(0);
  let best = null, least = reach ** 2;
  for (const s of shapes) {
    if (p.x < s.box[0] - reach || p.x > s.box[2] + reach || p.y < s.box[1] - reach || p.y > s.box[3] + reach) continue;
    for (const r of s.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const dx = r[i] - r[j], dy = r[i + 1] - r[j + 1], len = dx * dx + dy * dy, t = len ? clamp(((p.x - r[j]) * dx + (p.y - r[j + 1]) * dy) / len, 0, 1) : 0;
      const d = (p.x - r[j] - t * dx) ** 2 + (p.y - r[j + 1] - t * dy) ** 2;
      if (d <= least) { least = d; best = s; }
    }
  }
  return best;
}
/** Contorno de um conjunto de formas: os troços que só uma delas usa. */
export function outlineOf(shapes) {
  const times = new Map();
  shapes.forEach((s) => s.arcs.forEach((a) => times.set(a, (times.get(a) ?? 0) + 1)));
  return [...times].filter(([, n]) => n === 1).map(([a]) => a);
}
/** Parte um troço conforme está dentro ou fora de rings. Devolve [{ inside, points }], que se tocam nas pontas. */
export function splitBy(arc, rings) {
  const runs = [];
  for (let i = 0; i < arc.length - 2; i += 2) {
    const inside = inRings(rings, { x: (arc[i] + arc[i + 2]) / 2, y: (arc[i + 1] + arc[i + 3]) / 2 }), last = runs.at(-1);
    if (last?.inside === inside) last.points.push(arc[i + 2], arc[i + 3]);
    else runs.push({ inside, points: [arc[i], arc[i + 1], arc[i + 2], arc[i + 3]] });
  }
  return runs.map(({ inside, points }) => ({ inside, points: Float64Array.from(points) }));
}
/** Retira os pontos que não se notam a esta distância (Douglas-Peucker). As pontas ficam, por isso as fronteiras continuam a tocar-se. */
export function simplify(arc, tolerance) {
  const n = arc.length / 2;
  if (n < 3) return arc;
  const keep = new Uint8Array(n), stack = [[0, n - 1]], limit = tolerance ** 2;
  keep[0] = keep[n - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop(), ax = arc[a * 2], ay = arc[a * 2 + 1], dx = arc[b * 2] - ax, dy = arc[b * 2 + 1] - ay, len = dx * dx + dy * dy;
    let far = 0, at = 0;
    for (let i = a + 1; i < b; i++) {
      const px = arc[i * 2] - ax, py = arc[i * 2 + 1] - ay, t = len ? clamp((px * dx + py * dy) / len, 0, 1) : 0, d = (px - t * dx) ** 2 + (py - t * dy) ** 2;
      if (d > far) { far = d; at = i; }
    }
    if (far > limit) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(arc[i * 2], arc[i * 2 + 1]);
  return Float64Array.from(out);
}

// O que se sobrepõe
/** Junta pontos no mesmo sítio, pela ordem em que aparecem. Devolve [{ id, lat, lng, items }]. */
export function groupPoints(points) {
  const places = new Map();
  for (const p of points.filter(isPoint)) {
    const key = `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
    places.has(key) ? places.get(key).items.push(p) : places.set(key, { id: p.id, lat: p.lat, lng: p.lng, items: [p] });
  }
  return [...places.values()];
}
const hits = (a, b, gap) => a.x - a.w / 2 < b.x + b.w / 2 + gap && b.x - b.w / 2 < a.x + a.w / 2 + gap && a.y - a.h / 2 < b.y + b.h / 2 + gap && b.y - b.h / 2 < a.y + a.h / 2 + gap;
/**
 * Junta o que se tapava, para nada ficar por baixo de outra coisa. items: [{ id, x, y, w, h, items }], com o centro em píxeis e o mais importante primeiro.
 * size(n): { w, h } da marca que representa n registos. Devolve [{ id, x, y, w, h, items, parts }]: as marcas nunca se tocam e, juntas, têm todos os registos.
 * parts são os sítios que cada uma junta. Só depende do nível: mover o mapa não muda nada.
 */
export function clusterPoints(items, { gap = 4, size = () => ({ w: 36, h: 36 }) } = {}) {
  let marks = items.map((i) => ({ ...i, parts: [i] }));
  for (let changed = true; changed;) {
    changed = false;
    const next = [];
    for (const m of marks) {
      const near = next.filter((o) => hits(m, o, gap)).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
      if (!near) { next.push(m); continue; }
      changed = true;
      const parts = [...near.parts, ...m.parts], all = parts.flatMap((p) => p.items), n = all.length;
      Object.assign(near, { parts, items: all, ...size(n), x: parts.reduce((t, p) => t + p.x * p.items.length, 0) / n, y: parts.reduce((t, p) => t + p.y * p.items.length, 0) / n });
    }
    marks = next;
  }
  return marks;
}
/** Escolhe nomes que não se tapam. places: [{ x, y, w, h }], por importância; avoid: retângulos ocupados. Tenta o centro, por cima e por baixo. */
/**
 * side: se não couber acima nem abaixo, tenta ao lado, a esta distância do centro. Um lugar pode trazer mais sítios em more: [[dx, dy]].
 * rate(place, x, y): 2, bom sítio; 1, serve se não houver melhor; 0, não serve. Sem rate, fica o primeiro sítio livre.
 */
export function placeNames(places, { avoid = [], gap = 6, shifts = [0], side = 0, rate = () => 2 } = {}) {
  const cell = 160, grid = new Map(), out = [];
  const cells = (r, fn) => { for (let i = Math.floor((r.x - r.w / 2 - gap) / cell); i <= Math.floor((r.x + r.w / 2 + gap) / cell); i++) for (let j = Math.floor((r.y - r.h / 2 - gap) / cell); j <= Math.floor((r.y + r.h / 2 + gap) / cell); j++) if (fn(`${i},${j}`)) return true; return false; };
  const add = (r) => cells(r, (k) => { grid.has(k) ? grid.get(k).push(r) : grid.set(k, [r]); return false; });
  avoid.forEach(add);
  for (const p of places) {
    let best = null;
    for (const [dx, dy] of [...shifts.map((s) => [0, s]), ...(side ? [[-side - p.w / 2, 0], [side + p.w / 2, 0]] : []), ...(p.more ?? [])]) {
      const r = { ...p, x: p.x + dx, y: p.y + dy };
      if (cells(r, (k) => grid.get(k)?.some((o) => hits(r, o, gap)))) continue;
      const mark = rate(p, r.x, r.y);
      if (mark > (best ? 1 : 0)) best = r;
      if (mark > 1) break;
    }
    if (best) { add(best); out.push(best); }
  }
  return out;
}
/** O meio da linha horizontal mais comprida dentro de uma forma: é onde um nome cabe melhor. */
export function widestSpot(shape, lines = 9) {
  const [left, top, right, bottom] = shape.box;
  let best = { x: (left + right) / 2, y: (top + bottom) / 2, width: 0 };
  for (let n = 1; n <= lines; n++) {
    const y = top + (bottom - top) * n / (lines + 1), cuts = [];
    for (const ring of shape.rings) for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) if ((ring[i + 1] > y) !== (ring[j + 1] > y)) cuts.push(ring[i] + (y - ring[i + 1]) / (ring[j + 1] - ring[i + 1]) * (ring[j] - ring[i]));
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > best.width) best = { x: (cuts[i] + cuts[i + 1]) / 2, y, width: cuts[i + 1] - cuts[i] };
  }
  return best;
}
/** Medida redonda para a escala: { metres, width }, com width até max píxeis. */
export function scaleBar(perPixel, max = 90) {
  const top = perPixel * max, base = 10 ** Math.floor(Math.log10(top)), metres = [5, 2, 1].map((n) => n * base).find((n) => n <= top);
  return { metres, width: metres / perPixel };
}

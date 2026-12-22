// Pinta o mapa numa <canvas>. Não sabe de gestos nem de páginas: recebe a vista e desenha-a.
import { inRings, outlineOf, placeNames, project, scaleOf, simplify, splitBy, widestSpot } from '../../js/core/geo.js';
const UNIT = 2 ** 22; // Os caminhos ficam a esta escala, medidos a partir do meio do país, para não perderem rigor.
const FULL = 12, WHOLE = 8; // A partir de FULL desenha-se tudo; até WHOLE, o país inteiro de uma vez.
const COLORS = ['mar', 'costa', 'vizinho', 'terra', 'escolhida', 'concelho', 'distrito', 'fronteira', 'contorno', 'nome', 'nome-fraco', 'nome-mar', 'zona'];
/** Os elementos de onde se leem as cores do tema. Uma <canvas> não entende variáveis. */
export const colorProbes = () => `<span class="mapa-cores" aria-hidden="true">${COLORS.map((c) => `<i class="mapa-cor-${c}"></i>`).join('')}</span>`;
const boxOf = (arc) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < arc.length; i += 2) { b[0] = Math.min(b[0], arc[i]); b[1] = Math.min(b[1], arc[i + 1]); b[2] = Math.max(b[2], arc[i]); b[3] = Math.max(b[3], arc[i + 1]); } return b; };
const meets = (a, b) => !b || (a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]);

export function createPainter(canvas, host) {
  const ctx = canvas.getContext('2d');
  let map = null, lines = [], colors = {}, font = {}, base, paths = null, chosen = { ids: [] }, names = [], widths = new Map(), spots = null, near = null;
  const x = (v) => (v - base.x) * UNIT, y = (v) => (v - base.y) * UNIT;
  const line = (path, arc) => { path.moveTo(x(arc[0]), y(arc[1])); for (let i = 2; i < arc.length; i += 2) path.lineTo(x(arc[i]), y(arc[i + 1])); };
  /** Lê as cores e as letras do tema. Chama-se quando a aparência muda. */
  function readTheme() {
    const probes = host.querySelectorAll('.mapa-cores i'), root = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    COLORS.forEach((c, i) => { colors[c] = getComputedStyle(probes[i]).color; });
    const family = getComputedStyle(host).fontFamily, size = (n) => Math.round(n * root * 10) / 10;
    font = { capital: `650 ${size(13.5)}px ${family}`, town: `500 ${size(12.5)}px ${family}`, parish: `400 ${size(11.5)}px ${family}`, wide: `500 ${size(12)}px ${family}`, high: size(17) };
    widths = new Map(); spots = null;
  }
  /** map: { arcs, shapes, borders, land, places, wide }. */
  function setMap(next) {
    map = next; paths = near = spots = null;
    const all = map.shapes.reduce((b, s) => [Math.min(b[0], s.box[0]), Math.min(b[1], s.box[1]), Math.max(b[2], s.box[2]), Math.max(b[3], s.box[3])], [1, 1, 0, 0]);
    base = { x: (all[0] + all[2]) / 2, y: (all[1] + all[3]) / 2 };
    // O limite do país é costa, ou fronteira onde houver terra do outro lado.
    lines = map.borders.flatMap(({ arc, kind }) => (kind === 'exterior'
      ? splitBy(map.arcs[arc], map.land ?? []).map(({ inside, points }) => ({ kind: inside ? 'fronteira' : 'costa', points }))
      : [{ kind: kind === 'grupo' ? 'distrito' : 'concelho', points: map.arcs[arc] }]));
    lines.forEach((l) => { l.box = boxOf(l.points); });
    const area = (s) => (s.box[2] - s.box[0]) * (s.box[3] - s.box[1]), shapes = new Map(map.shapes.map((s) => [s.id, s]));
    const { concelhos = [], freguesias = [] } = map.places ?? {};
    const towns = concelhos.map(([id, text, group, lat, lng]) => {
      const own = shapes.get(id), capital = text === group;
      return { text, ids: [id], kind: capital ? 'capital' : 'town', size: own ? area(own) : 0, home: capital ? map.shapes.filter((s) => s.group === own?.group) : own ? [own] : null, spot: own && widestSpot(own), ...project({ lat, lng }) };
    });
    names = [...towns.sort((a, b) => (b.kind === 'capital') - (a.kind === 'capital') || b.size - a.size), ...freguesias.map(([text, id, lat, lng]) => ({ text, ids: [id], kind: 'parish', ...project({ lat, lng }) }))];
  }
  const levels = new Map(); // Troços simplificados, por nível: calculam-se uma vez.
  const thin = (arc, level) => {
    if (level >= FULL) return arc;
    if (!levels.has(level)) levels.set(level, new Map());
    const known = levels.get(level);
    if (!known.has(arc)) known.set(arc, simplify(arc, 0.4 / scaleOf(level)));
    return known.get(arc);
  };
  function build(level, region) {
    const p = { level, region, terra: new Path2D(), costa: new Path2D(), fronteira: new Path2D(), distrito: new Path2D(), concelho: new Path2D(), escolhida: new Path2D(), contorno: new Path2D() };
    const rings = (path, shape) => shape.parts.forEach((ring) => {
      let first = true;
      ring.forEach((n) => {
        const arc = thin(map.arcs[n < 0 ? ~n : n], level), last = arc.length - 2;
        for (let i = first ? 0 : 2; i <= last; i += 2) { const at = n < 0 ? last - i : i; path[first ? 'moveTo' : 'lineTo'](x(arc[at]), y(arc[at + 1])); first = false; }
      });
      path.closePath();
    });
    for (const s of map.shapes) if (meets(s.box, region)) rings(p.terra, s);
    for (const l of lines) if (meets(l.box, region)) line(p[l.kind], thin(l.points, level));
    const own = map.shapes.filter((s) => chosen.ids.includes(s.id));
    own.forEach((s) => rings(p.escolhida, s));
    if (own.length) outlineOf(own).forEach((a) => line(p.contorno, thin(map.arcs[a], level)));
    return p;
  }
  function pathsFor(view) {
    const level = Math.min(FULL, Math.max(4, Math.ceil(view.zoom))), s = scaleOf(view.zoom), w = view.width / s / 2, h = view.height / s / 2;
    const seen = [view.x - w, view.y - h, view.x + w, view.y + h], inside = paths && (!paths.region || (seen[0] >= paths.region[0] && seen[1] >= paths.region[1] && seen[2] <= paths.region[2] && seen[3] <= paths.region[3]));
    if (paths?.level !== level || !inside) paths = build(level, level <= WHOLE ? null : [view.x - w * 2, view.y - h * 2, view.x + w * 2, view.y + h * 2]);
    return paths;
  }
  const widthOf = (text, kind) => {
    const key = `${kind}|${text}`;
    if (!widths.has(key)) { ctx.font = font[kind]; widths.set(key, ctx.measureText(text).width); }
    return widths.get(key);
  };
  /** Nomes que cabem. Só dependem do nível e da região, por isso não saltam ao arrastar. avoid: [{ x, y, w, h }], em píxeis a partir de base. */
  function namesFor(view, avoid) {
    const s = scaleOf(view.zoom), w = view.width / s, h = view.height / s;
    if (spots && spots.zoom === view.zoom && spots.avoid === avoid && Math.abs(view.x - spots.x) < w * .4 && Math.abs(view.y - spots.y) < h * .4) return spots.list;
    const shown = names.filter((n) => (n.kind === 'capital' ? view.zoom > 5.4 : n.kind === 'town' ? view.zoom > 7.4 : view.zoom > 10.7) && Math.abs(n.x - view.x) < w && Math.abs(n.y - view.y) < h);
    const mine = (n) => (n.kind !== 'parish' && chosen.ids.includes(n.ids[0]) ? 1 : 0);
    const items = (chosen.ids.length ? shown.toSorted((a, b) => mine(b) - mine(a)) : shown).map((n) => ({ text: n.text, kind: n.kind, x: (n.x - base.x) * s, y: (n.y - base.y) * s, w: widthOf(n.text, n.kind), h: font.high, home: n.home, more: n.spot && [0, -22, 22].map((d) => [(n.spot.x - n.x) * s, (n.spot.y - n.y) * s + d]) }));
    // Um nome fica dentro da sua zona. Só o de uma capital pode sair dela, e só para o mar.
    const inside = (home, px, py) => { const p = { x: px / s + base.x, y: py / s + base.y }; return home.some((shape) => p.x >= shape.box[0] && p.x <= shape.box[2] && p.y >= shape.box[1] && p.y <= shape.box[3] && inRings(shape.rings, p)); };
    const rate = ({ home, kind, w: wide }, px, py) => {
      if (!home) return 2;
      const ends = [px - wide * .45, px + wide * .45];
      const abroad = (x) => inRings(map.land ?? [], { x: x / s + base.x, y: py / s + base.y });
      if (!inside(home, px, py)) return kind === 'capital' && !inside(map.shapes, px, py) && !abroad(px) ? 1 : 0;
      if (ends.every((e) => inside(home, e, py))) return 2;
      if (ends.every((e) => inside(map.shapes, e, py))) return 1;
      return kind === 'capital' && ![px - wide * .3, px + wide * .3].some(abroad) ? 1 : 0;
    };
    spots = { zoom: view.zoom, x: view.x, y: view.y, avoid, list: placeNames(items, { avoid, gap: view.zoom < 9 ? 5 : 9, shifts: [0, -26, 26, -42, 42], side: 36, rate }) };
    return spots.list;
  }
  /** circles: [{ lat, lng, radius }], em metros. avoid: ver namesFor(). bottom: o que está tapado em baixo. */
  function draw(view, { ratio = 1, avoid = [], circles = [], bottom = 0 } = {}) {
    if (!map || !view.width) return;
    const p = pathsFor(view), scale = scaleOf(view.zoom), k = scale / UNIT, left = view.width / 2 - (view.x - base.x) * scale, top = view.height / 2 - (view.y - base.y) * scale;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.mar;
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.setTransform(ratio * k, 0, 0, ratio * k, ratio * left, ratio * top);
    ctx.lineJoin = ctx.lineCap = 'round';
    const stroke = (path, color, px, alpha = 1) => { ctx.globalAlpha = alpha; ctx.strokeStyle = colors[color]; ctx.lineWidth = px / k; ctx.stroke(path); ctx.globalAlpha = 1; };
    const fill = (path, color) => { ctx.fillStyle = colors[color]; ctx.fill(path); };
    if (map.land?.length) near ??= map.land.reduce((path, ring) => { line(path, ring); path.closePath(); return path; }, new Path2D());
    // A água fica mais clara junto à costa.
    const shore = Math.min(16, 5 + Math.max(0, view.zoom - 6) * 2);
    if (near) stroke(near, 'costa', shore);
    stroke(p.costa, 'costa', shore);
    if (near) fill(near, 'vizinho');
    fill(p.terra, 'terra');
    if (chosen.ids.length) fill(p.escolhida, 'escolhida');
    if (view.zoom > 5.8) stroke(p.concelho, 'concelho', view.zoom > 9 ? 1.2 : .8, Math.min(1, (view.zoom - 5.8) / 1.4));
    stroke(p.distrito, 'distrito', view.zoom > 9 ? 1.8 : view.zoom > 7 ? 1.4 : 1);
    stroke(p.costa, 'distrito', 1);
    stroke(p.fronteira, 'fronteira', view.zoom > 7 ? 2.4 : 1.6);
    if (chosen.ids.length) stroke(p.contorno, 'contorno', 2.6);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (const c of circles) {
      const at = project(c), r = c.radius / (40075016.686 * Math.cos(c.lat * Math.PI / 180)) * scale;
      ctx.beginPath(); ctx.arc((at.x - view.x) * scale + view.width / 2, (at.y - view.y) * scale + view.height / 2, Math.max(r, 8), 0, 7);
      ctx.fillStyle = ctx.strokeStyle = colors.zona; ctx.lineWidth = 1.5;
      ctx.globalAlpha = .16; ctx.fill(); ctx.globalAlpha = .75; ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const write = (text, px, py, halo) => { if (halo) { ctx.strokeStyle = colors[halo]; ctx.lineWidth = 3.5; ctx.strokeText(text, px, py); } ctx.fillText(text, px, py); };
    if (view.zoom < 9.5) for (const [text, lat, lng] of map.wide ?? []) {
      const at = project({ lat, lng });
      ctx.font = font.wide; ctx.fillStyle = colors['nome-mar'];
      if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
      write(text.toUpperCase(), (at.x - view.x) * scale + view.width / 2, (at.y - view.y) * scale + view.height / 2);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    }
    const limitY = view.height - bottom - 32 - font.high / 2; // Mais abaixo está a fonte dos limites.
    for (const n of namesFor(view, avoid)) {
      const px = Math.round((left + n.x) * ratio) / ratio, py = Math.round((top + n.y) * ratio) / ratio;
      if (py > limitY) continue;
      ctx.font = font[n.kind]; ctx.fillStyle = colors[n.kind === 'capital' ? 'nome' : 'nome-fraco'];
      write(n.text, px, py, 'terra');
    }
  }
  return {
    readTheme, setMap, draw,
    /** Formas em destaque. */
    choose(ids = []) { chosen = { ids }; paths = spots = null; },
    /** Do plano para os píxeis em que namesFor() trabalha. */
    toLocal: (p, zoom) => ({ x: (p.x - base.x) * scaleOf(zoom), y: (p.y - base.y) * scaleOf(zoom) }),
  };
}

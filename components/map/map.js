import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { between, boundsOf, boundsOfView, clusterPoints, fitBounds, groupPoints, inBounds, isPoint, joinBounds, keepInside, metresPerPixel, pan, project, scaleBar, scaleOf, shapeAt, unproject, zoomAround } from '../../js/core/geo.js';
import { calm } from '../reveal/reveal.js';
import { colorProbes, createPainter } from './map-draw.js';
import { followGestures } from './map-gestures.js';
const TEXTS = {
  label: 'Mapa', keys: 'Setas para mover, mais e menos para ampliar, zero para ver tudo.', points: 'Resultados no mapa', pointKeys: 'Setas para passar de um ponto a outro.', zoomIn: 'Ampliar', zoomOut: 'Afastar', all: 'Ver tudo',
  grow: 'Aumentar o mapa', shrink: 'Reduzir o mapa', close: 'Fechar', previous: 'Anterior', next: 'Seguinte', wake: 'Mexer no mapa',
  steer: 'Mover com botões', left: 'Mover para oeste', up: 'Mover para norte', down: 'Mover para sul', right: 'Mover para este',
  wheel: (key) => `Use ${key} e a roda do rato para ampliar`, fingers: 'Use dois dedos para mover o mapa',
  same: (names) => `${names.length} no mesmo sítio: ${names.join(', ')}`, cluster: (n, place) => `${n} resultados${place ? ` em ${place} e perto` : ''}: ampliar`, of: (i, n) => `${i} de ${n}`,
  centre: (place, n) => [place && `Centro em ${place}.`, n !== null && `${n} ${n === 1 ? 'resultado' : 'resultados'} à vista.`].filter(Boolean).join(' '),
};
const STEER = { oeste: [1, 0], norte: [0, 1], sul: [0, -1], este: [-1, 0] };
const MOVE = 340, GLIDE = 380; // Milissegundos.
const ease = (t) => 1 - (1 - t) ** 3;
/**
 * Mapa desenhado aqui, sem serviços externos. Ver README.md.
 * Defina options antes do resto. Eventos: “mover”, “escolher”, “apontar”, “fechar”, “ampliar”, “centrar”, “parar”.
 */
customElements.define('area-map', class extends HTMLElement {
  #view = { x: 0, y: 0, zoom: 6, width: 0, height: 0 };
  #options = {}; #texts = TEXTS; #sites = []; #marks = []; #sizes = new Map(); #circles = []; #target = null; #ready = false; #inset = {};
  #selected = null; #lit = null; #anchor = { x: 0, y: 0 }; #busy = []; #turn = 0; #frame = 0; #timer = 0; #byPerson = false; #off = [];
  #goal = null; // Onde acaba a viagem em curso. O que se decide a meio dela conta a partir daqui.
  #pile = null; // Registos que não se separam nem no nível máximo: escolhem-se no cartão.
  #say = false; #asked = false; // Ao parar: dizer onde se está; avisar que foi uma pessoa.
  #joined = null; #tab = null; #seen = '';

  connectedCallback() {
    if (!this.firstChild) this.#build();
    this.#watch();
  }
  disconnectedCallback() {
    cancelAnimationFrame(this.#frame); clearTimeout(this.#timer);
    this.#frame = 0; this.#turn++; this.#goal = null;
    this.canvas.width = this.canvas.height = this.ratio = 0; // A tela ocupa muita memória e a página pode ficar no histórico.
    this.#off.forEach((f) => f()); this.#off = [];
  }
  #build() {
    this.innerHTML = `${colorProbes()}<canvas aria-hidden="true"></canvas><div class="mapa-tela" role="application"></div><div class="mapa-botoes"></div><div class="mapa-pontos" role="group"></div>
      <p class="mapa-dica" aria-hidden="true"></p>
      <div class="mapa-pe"><span class="mapa-escala" aria-hidden="true"><i></i><span></span></span><small class="mapa-credito"></small></div><p class="so-leitor" role="status"></p>`;
    const $ = (s) => this.querySelector(s);
    this.canvas = $('canvas'); this.stage = $('.mapa-tela'); this.layer = $('.mapa-pontos'); this.status = $('[role=status]');
    this.painter = createPainter(this.canvas, this);
    this.card = Object.assign(document.createElement('div'), { className: 'mapa-cartao', hidden: true, tabIndex: -1 });
    this.card.setAttribute('role', 'group');
    this.append(this.card);
  }
  /**
   * { map, home, credit?, texts?, card?, limits?, min?, max?, maxFit? }.
   * map: o que readTopology() devolve, com land, places e wide opcionais · home: limites a mostrar quando não há mais nada ·
   * card(id): elemento do cartão · maxFit: até onde se amplia sozinho.
   */
  set options(o) {
    if (!this.firstChild) this.#build();
    this.#options = { min: 4.5, max: 14, maxFit: 12, ...o };
    this.#texts = { ...TEXTS, ...o.texts };
    this.#options.limits ??= joinBounds(o.map.shapes.map((s) => s.bounds));
    const t = this.#texts, still = this.hasAttribute('parado');
    this.stage.setAttribute('aria-label', t.label);
    this.stage.setAttribute('aria-description', t.keys);
    this.layer.setAttribute('aria-label', t.points);
    this.layer.setAttribute('aria-description', t.pointKeys);
    const button = (name, glyph, label) => `<button type="button" class="mapa-botao" data-mapa="${name}" aria-label="${esc(label)}" title="${esc(label)}">${glyph}</button>`;
    this.querySelector('.mapa-botoes').innerHTML = `${this.hasAttribute('sem-aumentar') ? '' : button('aumentar', icon('ampliar'), t.grow)}
      <div class="mapa-zoom">${button('mais', icon('nova'), t.zoomIn)}${button('menos', icon('menos'), t.zoomOut)}</div>${button('tudo', icon('enquadrar'), t.all)}<div class="mapa-rumo-caixa">${button('rumo', icon('mover'), t.steer)}<div class="mapa-rumo" role="group" hidden></div></div>`;
    this.pad = this.querySelector('.mapa-rumo');
    this.pad.setAttribute('aria-label', t.steer);
    this.pad.innerHTML = button('oeste', icon('voltar'), t.left) + button('norte', icon('cima'), t.up) + button('sul', icon('baixo'), t.down) + button('este', icon('seta'), t.right);
    this.#steer(false);
    this.querySelector('.mapa-credito').textContent = o.credit ?? '';
    this.querySelector('.mapa-acordar')?.remove();
    this.stage.tabIndex = still ? -1 : 0;
    this.layer.inert = !o.card; // Sem cartão para abrir, os pontos são só marcas.
    if (still) {
      const wake = Object.assign(document.createElement('button'), { type: 'button', className: 'botao botao-suave mapa-acordar', textContent: t.wake });
      wake.onclick = () => { this.removeAttribute('parado'); wake.remove(); this.stage.tabIndex = 0; this.stage.focus({ preventScroll: true }); };
      this.append(wake);
    }
    this.painter.readTheme();
    this.painter.setMap(o.map);
    this.#ready = true;
    this.#target ??= o.home;
    this.#measure();
  }
  /** [{ id, lat, lng, label, name }], do mais para o menos importante. label é o que se vê; name, o nome completo. Sem label, é só uma marca. */
  set points(list) {
    const had = this.#selected;
    this.#sites = groupPoints(list).map((g) => ({ ...g, ...project(g) }));
    this.#sizes.clear();
    this.#pile = null;
    if (had && !this.#siteOf(had)) this.close();
    this.#joined = null;
    this.#layout();
  }
  /** Zonas aproximadas: [{ lat, lng, radius }], em metros. */
  set circles(list) { this.#circles = list.filter(isPoint); this.#draw(); }
  /** Ids das formas a destacar, por exemplo os concelhos de um distrito. */
  set area(ids) { this.painter.choose(ids ?? []); this.#draw(); }
  /** Realça a marca onde está um registo, por exemplo quando o rato passa no cartão dele. */
  set highlight(id) { this.#lit = id ?? null; this.#light(); }
  /** Margens tapadas por outra coisa: { top, right, bottom, left }. */
  set inset(v) {
    const by = ((this.#inset.bottom ?? 0) - (v.bottom ?? 0) - (this.#inset.top ?? 0) + (v.top ?? 0)) / 2;
    this.#inset = v;
    this.style.setProperty('--mapa-baixo', `${v.bottom ?? 0}px`);
    if (!this.#view.width || !this.#ready || !by) return;
    if (this.#selected && !this.card.hidden) { this.#late = true; this.#makeRoom(); } else if (this.#target && !this.#byPerson) this.#fly(this.#fitted());
    else this.#fly(pan(this.#ahead, 0, by)); // O que estava ao centro continua ao centro.
  }
  #late = false; // A margem mudou com um cartão aberto: volta a centrar quando ele fechar.
  /** O que se vê: { south, west, north, east }. */
  get bounds() { return boundsOfView(this.#view, this.#inset); }
  /** { lat, lng, zoom }, para guardar e repor. */
  get place() { return { ...unproject(this.#ahead), zoom: this.#ahead.zoom }; }
  get #ahead() { return this.#goal ?? this.#view; }
  set place({ lat, lng, zoom }) { this.#byPerson = true; this.#target = null; this.#held = { lat, lng, zoom }; if (this.#view.width) this.#hold(); }
  /** Repõe uma vista guardada. moved: foi uma pessoa que a escolheu; se não, o último fit() continua a valer quando o tamanho mudar. */
  restore(place, { moved = true } = {}) { const target = this.#target; this.place = place; if (!moved) { this.#target = target; this.#byPerson = false; } }
  #held = null; #home = null;
  #hold() { this.#show({ ...this.#view, ...project(this.#held), zoom: this.#held.zoom }); this.#held = null; }
  /** Limites que juntam formas, por id. */
  boundsOfShapes(ids) { const own = this.#options.map.shapes.filter((s) => ids.includes(s.id)); return own.length ? joinBounds(own.map((s) => s.bounds)) : null; }
  /** Mostra estes limites. smooth: com movimento. exact: sem margem, como estavam quando foram guardados. */
  fit(bounds, { smooth = true, exact = false } = {}) {
    this.#target = this.#home = { ...(bounds ?? this.#options.home), exact };
    this.#byPerson = false; this.#held = null; this.#asked = false;
    if (!this.#view.width || !this.#ready) return;
    const to = this.#fitted();
    // Longe demais, a viagem não ajuda a perceber onde se está.
    const far = Math.hypot(to.x - this.#view.x, to.y - this.#view.y) * scaleOf(Math.min(to.zoom, this.#view.zoom)) > this.#view.width * 2;
    smooth && !far ? this.#fly(to) : this.#show(to);
  }
  #fitted(target = this.#target, max = this.#options.maxFit) {
    const { width, height } = this.#view, i = this.#inset, small = width < 480 || height < 360, room = target.exact || this.hasAttribute('parado') ? { top: 0, right: 0, bottom: 0, left: 0 } : small ? { top: 32, right: this.querySelector('.mapa-botoes').offsetWidth + 16, bottom: this.querySelector('.mapa-pe').offsetHeight + 14, left: 24 } : { top: 40, right: 72, bottom: 48, left: 48 };
    return fitBounds(target, { width, height }, { padding: Object.fromEntries(Object.entries(room).map(([k, v]) => [k, v + (i[k] ?? 0)])), min: this.#options.min, max: target.exact ? this.#options.max : max });
  }
  zoomBy(step, at) { this.#fly(zoomAround(this.#ahead, this.#clamp(this.#ahead.zoom + step), at), 240, true); }

  #siteOf(id) { return this.#sites.find((g) => g.items.some((i) => i.id === id)); }
  #markOf(id) { return this.#marks.find((m) => m.items.some((i) => i.id === id)); }
  #emit(name, detail) { this.dispatchEvent(new CustomEvent(name, { bubbles: true, detail })); }
  #point(g) { this.#emit('apontar', { ids: g ? g.items.map((i) => i.id) : [] }); }
  #clamp(zoom) { return Math.min(this.#options.max, Math.max(this.#options.min, zoom)); }

  /** Um toque numa marca: abre o cartão, ou amplia até os registos se separarem. */
  #open(m) {
    if (this.#selected && m.items.some((i) => i.id === this.#selected) && (m.parts.length === 1 || this.#pile)) return this.close();
    if (m.parts.length === 1) return this.select(m.items[0].id, { by: 'pessoa' });
    const { max } = this.#options;
    let zoom = this.#view.zoom, apart = false;
    while (!apart && zoom < max) { zoom = Math.min(max, zoom + .25); apart = this.#join(m.parts, zoom).length > 1; }
    if (!apart) { this.#pile = m.items; return this.select(m.items[0].id, { by: 'pessoa' }); }
    this.close({ focus: false });
    const to = this.#fitted(boundsOf(m.parts), max);
    this.#fly({ ...to, zoom: Math.min(Math.max(to.zoom, zoom), zoom + 1.5) }, MOVE, true);
  }
  /** Abre o cartão de um registo. */
  select(id, { by = 'site' } = {}) {
    const site = this.#siteOf(id);
    if (!site) return;
    if (!this.#pile?.some((i) => i.id === id)) this.#pile = null;
    const items = this.#pile ?? site.items, at = items.findIndex((i) => i.id === id), item = items[at], n = items.length;
    this.#selected = id;
    const node = this.#options.card?.(id), t = this.#texts;
    if (node) {
      const pager = n > 1 ? `<div class="mapa-vez"><button type="button" class="botao-discreto" data-vez="-1" aria-label="${esc(t.previous)}">${icon('voltar')}</button><span>${esc(t.of(at + 1, n))}</span><button type="button" class="botao-discreto" data-vez="1" aria-label="${esc(t.next)}">${icon('seta')}</button></div>` : '';
      this.card.innerHTML = `${pager}<button type="button" class="botao-icone mapa-fechar" aria-label="${esc(t.close)}">${icon('fechar')}</button>`;
      this.card.prepend(node);
      this.card.setAttribute('aria-label', item.name);
      this.card.querySelector('.mapa-fechar').onclick = () => this.close();
      this.card.querySelectorAll('[data-vez]').forEach((b) => { b.onclick = () => { const v = Number(b.dataset.vez); this.select(items[(at + v + n) % n].id, { by }); this.card.querySelector(`[data-vez="${v}"]`)?.focus(); }; });
      this.card.hidden = false;
    }
    this.#light();
    this.#emit('escolher', { id, by }); // Antes de arranjar espaço: quem ouve pode destapar o mapa.
    if (!node || this.#selected !== id) return;
    this.#makeRoom();
    if (by === 'pessoa') this.card.focus({ preventScroll: true });
  }
  close({ focus = true } = {}) {
    if (!this.#selected) return;
    const mark = this.#markOf(this.#selected), inside = this.card.contains(document.activeElement);
    this.#selected = this.#pile = null;
    this.card.hidden = true;
    this.card.replaceChildren();
    this.#light();
    if (focus && inside) (mark && !mark.out ? mark.el : this.stage).focus({ preventScroll: true });
    if (this.#late && this.#target && !this.#byPerson) this.#fly(this.#fitted());
    this.#late = false;
    this.#emit('fechar');
  }
  /** Em ecrã estreito, ou com outra coisa por cima do fundo, o cartão fica em baixo; senão, junto do ponto. */
  get #docked() { return this.#view.width < 560 || this.#inset.bottom > 0; }
  #placeCard() {
    const g = this.#selected && this.#siteOf(this.#selected);
    if (this.card.hidden || !g) return;
    this.card.classList.toggle('mapa-cartao-fundo', this.#docked);
    if (this.#docked) { this.card.style.removeProperty('translate'); return; }
    const w = this.card.offsetWidth, h = this.card.offsetHeight, at = this.#onScreen(g), above = at.y - h - 28 >= 8 || at.y > this.#view.height / 2;
    this.card.style.setProperty('translate', `${Math.round(Math.min(Math.max(at.x - w / 2, at.x - w + 40), at.x - 40))}px ${Math.round(above ? at.y - h - 26 : at.y + 26)}px`);
  }
  /** Se o cartão não couber, o mapa afasta-se o preciso. */
  #makeRoom() {
    const g = this.#siteOf(this.#selected);
    if (!g || !this.#view.width) return;
    const foot = this.querySelector('.mapa-pe').offsetHeight + 4;
    this.style.setProperty('--mapa-pe', `${foot}px`);
    this.#placeCard();
    const view = this.#ahead, at = this.#onScreen(g, view), { width, height } = this.#view, i = this.#inset, gap = 12, head = (i.top ?? 0) + gap; // head: por baixo do que tapa o topo.
    let dx = 0, dy = 0;
    if (this.#docked) {
      const top = (i.top ?? 0) + 30, end = Math.max(top, height - (i.bottom ?? 0) - this.card.offsetHeight - foot - 24);
      dy = at.y > end ? end - at.y : at.y < top ? top - at.y : 0;
      dx = at.x < 40 ? 40 - at.x : at.x > width - 80 ? width - 80 - at.x : 0;
    } else {
      const w = this.card.offsetWidth, h = this.card.offsetHeight, above = at.y - h - 28 >= 8 || at.y > height / 2, y = above ? at.y - h - 26 : at.y + 26;
      dy = y < head ? head - y : y + h > height - gap - 24 ? height - gap - 24 - y - h : 0;
      dx = at.x - w / 2 < gap ? gap + w / 2 - at.x : at.x + w / 2 > width - 72 ? width - 72 - w / 2 - at.x : 0;
    }
    if (dx || dy) this.#fly(pan(view, dx, dy), MOVE);
  }

  #onScreen(p, v = this.#view) { const s = scaleOf(v.zoom); return { x: (p.x - v.x) * s + v.width / 2, y: (p.y - v.y) * s + v.height / 2 }; }
  /** Tamanho de uma etiqueta. As que faltam leem-se todas de uma vez, para o navegador não recalcular a página ponto a ponto. */
  #size(label) {
    if (!this.#sizes.has(label)) {
      const missing = [...new Set(['1', '10', '100', ...this.#sites.flatMap((g) => g.items.map((i) => i.label ?? ''))])].filter((l) => !this.#sizes.has(l));
      const probes = missing.map((l) => Object.assign(document.createElement('span'), { className: `mapa-ponto${/^1(0|00)?$/.test(l) ? ' mapa-conta' : l ? '' : ' mapa-marca'}`, textContent: l }));
      this.layer.append(...probes);
      probes.forEach((el, i) => this.#sizes.set(missing[i], { w: el.offsetWidth, h: el.offsetHeight }));
      probes.forEach((el) => el.remove());
    }
    return this.#sizes.get(label);
  }
  #count(n) { return this.#size(n < 10 ? '1' : n < 100 ? '10' : '100'); }
  /** As marcas que representam estes sítios a um certo nível. Cada registo está sempre numa, e só numa. */
  #join(sites, zoom) {
    const s = scaleOf(zoom);
    return clusterPoints(sites.map((g) => ({ ...g, x: g.x * s, y: g.y * s, ...(g.items.length > 1 ? this.#count(g.items.length) : this.#size(g.items[0].label ?? '')) })), { gap: 3, size: (n) => this.#count(n) })
      .map((m) => ({ ...m, x: m.x / s, y: m.y / s, parts: m.parts.map((p) => ({ ...p, x: p.x / s, y: p.y / s })) }));
  }
  /** Refaz as marcas. As que não mudam ficam com o mesmo botão, para não perderem o foco nem piscarem. */
  #mark(zoom) {
    const before = new Map(this.#marks.map((m) => [m.key, m.el])), active = this.layer.contains(document.activeElement) && this.#marks.find((m) => m.el === document.activeElement);
    this.#joined = zoom;
    this.#marks = this.#join(this.#sites, zoom).map((m) => {
      const key = `${m.parts.length}|${m.items.map((i) => i.id)}`;
      return { ...m, key, el: before.get(key) ?? document.createElement('button') };
    });
    for (const m of this.#marks) {
      const { el, items, parts } = m, n = items.length;
      if (!before.has(m.key)) {
        const text = n > 1 ? String(n) : items[0].label ?? '';
        el.type = 'button';
        el.className = `mapa-ponto${n > 1 ? ' mapa-conta' : text ? '' : ' mapa-marca'}`;
        el.innerHTML = `<span>${esc(text)}</span>`;
        const place = () => { const most = parts.toSorted((a, b) => b.items.length - a.items.length)[0]; return shapeAt(this.#options.map.shapes, most)?.name; };
        el.setAttribute('aria-label', n === 1 ? items[0].name : parts.length === 1 ? this.#texts.same(items.map((i) => i.name)) : this.#texts.cluster(n, place()));
      }
      el.onclick = () => this.#open(m);
      el.onpointerenter = (e) => { if (e.pointerType === 'mouse') this.#point(m); };
      el.onpointerleave = () => this.#point(null);
      el.onfocus = () => { this.#tab = items[0].id; this.#rove(); if (el.matches(':focus-visible')) { this.#lit = items[0].id; this.#point(m); this.#light(); } };
      el.onblur = () => { this.#point(null); this.#lit = null; this.#light(); };
    }
    const now = new Set(this.#marks.map((m) => m.el));
    [...this.layer.children].forEach((el) => { if (!now.has(el)) el.remove(); });
    this.#marks.forEach((m) => { if (!m.el.isConnected) this.layer.append(m.el); });
    this.#light();
    if (active && !now.has(active.el)) this.#markOf(active.items[0].id)?.el.focus({ preventScroll: true });
  }
  /** Mostra o que está escolhido ou realçado. */
  #light() {
    for (const { el, items, parts } of this.#marks) {
      const chosen = items.some((i) => i.id === this.#selected);
      el.classList.toggle('mapa-aceso', chosen || items.some((i) => i.id === this.#lit));
      if (this.#options.card && (parts.length === 1 || chosen)) el.setAttribute('aria-expanded', chosen);
      else el.removeAttribute('aria-expanded');
    }
  }
  /** Os pontos são uma só paragem do Tab; as setas passam de um a outro, de oeste para este. */
  #rove(step = 0) {
    const inView = this.#marks.filter((m) => !m.out).sort((a, b) => a.x - b.x || a.y - b.y);
    let at = Math.max(0, inView.findIndex((m) => m.items.some((i) => i.id === this.#tab)));
    if (step) at = Math.min(inView.length - 1, Math.max(0, at + step));
    this.#marks.forEach((m) => { m.el.tabIndex = m === inView[at] ? 0 : -1; });
    if (step) inView[at]?.el.focus({ preventScroll: true });
  }
  /** Põe as marcas no sítio. Só o nível as muda: arrastar não. live: a meio de um movimento, ficam as que há. */
  #layout(live = false) {
    if (!this.#view.width || !this.#ready) return;
    const { zoom } = this.#view, s = scaleOf(zoom);
    if (this.#joined === null || (!live && this.#joined !== zoom)) this.#mark(zoom);
    this.#anchor = { x: this.#view.x, y: this.#view.y, zoom };
    this.#busy = this.#marks.map((m) => {
      m.el.style.setProperty('translate', `${((m.x - this.#anchor.x) * s).toFixed(1)}px ${((m.y - this.#anchor.y) * s).toFixed(1)}px`);
      return { ...this.painter.toLocal(m, zoom), w: m.w, h: m.h };
    });
    this.#draw();
  }
  #draw() { this.#frame ||= requestAnimationFrame(() => { this.#frame = 0; this.#paint(); }); }
  #paint() {
    const v = this.#view;
    if (!v.width || !this.#ready) return;
    this.painter.draw(v, { ratio: this.ratio, avoid: this.#busy, circles: this.#circles, bottom: this.#inset.bottom });
    const s = scaleOf(v.zoom), x = (this.#anchor.x - v.x) * s + v.width / 2, y = (this.#anchor.y - v.y) * s + v.height / 2;
    this.layer.style.setProperty('translate', `${x.toFixed(1)}px ${y.toFixed(1)}px`);
    // O que está fora da vista não recebe o foco.
    let changed = false;
    for (const g of this.#marks) {
      const at = this.#onScreen(g), out = at.x < -g.w / 2 || at.y < -20 || at.x > v.width + g.w / 2 || at.y > v.height - (this.#inset.bottom ?? 0) + 20;
      if (g.out !== out) { changed = true; g.out = out; g.el.classList.toggle('mapa-fora', out); }
    }
    if (changed) this.#rove();
    this.#placeCard();
    const seen = `${v.x},${v.y},${v.zoom}`;
    if (seen !== this.#seen) { this.#seen = seen; this.#rest(); }
    if (this.scaleZoom !== v.zoom) {
      this.scaleZoom = v.zoom;
      const { metres, width } = scaleBar(metresPerPixel(unproject(v).lat, v.zoom)), bar = this.querySelector('.mapa-escala');
      bar.firstChild.style.setProperty('width', `${Math.round(width)}px`);
      bar.lastChild.textContent = metres >= 1000 ? `${metres / 1000} km` : `${metres} m`;
      for (const [name, end] of [['mais', this.#options.max], ['menos', this.#options.min]]) this.querySelector(`[data-mapa=${name}]`)?.setAttribute('aria-disabled', Math.abs(v.zoom - end) < .01);
    }
  }
  /** Muda a vista já. live: a meio de um gesto; as marcas só se refazem quando o nível muda bastante, ou ao parar. */
  #show(view, live = false) {
    const next = keepInside(view, this.#options.limits, [this.#options.min, this.#options.max]), zoomed = next.zoom !== this.#anchor.zoom || (!live && next.zoom !== this.#joined);
    this.#turn++; this.#goal = null;
    this.#view = next;
    zoomed ? this.#layout(live && Math.abs(next.zoom - this.#joined) < .3) : this.#draw();
  }
  /** Vai até uma vista, com movimento. person: foi pedido por alguém, com um gesto. */
  #fly(to, time = MOVE, person = false) {
    const end = keepInside(to, this.#options.limits, [this.#options.min, this.#options.max]);
    if (person) this.#moved();
    if (calm() || !this.isConnected) { this.#show(end); return; }
    const from = this.#view, start = performance.now();
    this.#show(from, true);
    this.#goal = { ...end, width: from.width, height: from.height };
    if (end.zoom > from.zoom) { this.#mark(end.zoom); this.#layout(true); } // A ampliar, separam-se logo e afastam-se durante a viagem.
    const turn = this.#turn, step = (now) => {
      if (turn !== this.#turn) return;
      const t = Math.min(1, Math.max(0, now - start) / time);
      this.#view = t < 1 ? { ...between(from, end, ease(t)), width: this.#view.width, height: this.#view.height } : { ...end, width: this.#view.width, height: this.#view.height };
      if (t === 1) this.#goal = null;
      from.zoom !== end.zoom ? this.#layout(t < 1) : this.#draw();
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /** Alguém mexeu no mapa: avisa quando parar. */
  #moved() {
    this.#byPerson = this.#asked = this.#say = true; this.#target = null;
    this.#rest();
  }
  /** Um instante depois do último movimento, venha ele de onde vier. */
  #rest() {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      if (!this.isConnected || !this.#view.width) return;
      if (this.#goal) return this.#rest();
      this.#layout();
      if (this.#say) this.#tell();
      if (this.#asked) this.#emit('mover', { bounds: this.bounds, place: this.place });
      this.#say = this.#asked = false;
      this.#emit('parar', { place: this.place, moved: this.#byPerson });
    }, 180);
  }
  /** Diz, a quem não vê o mapa, onde ele está. Sem cartões não há resultados a contar. */
  #tell() {
    const at = unproject(this.#view), b = this.bounds, seen = this.#options.card ? this.#sites.filter((g) => inBounds(g, b)).reduce((n, g) => n + g.items.length, 0) : null;
    this.status.textContent = this.#texts.centre(shapeAt(this.#options.map.shapes, at)?.name ?? '', seen);
  }
  /** Mostra ou esconde os botões de direção, para quem não arrasta. */
  #steer(on) { this.pad.hidden = !on; this.querySelector('[data-mapa=rumo]').setAttribute('aria-expanded', on); }
  /** Explica um gesto recusado. Uma vez por mapa: quem só está a passar a página não o quer ver sempre. */
  #hint(text) {
    if (this.hinted === text) return;
    this.hinted = text;
    const el = this.querySelector('.mapa-dica');
    el.textContent = text;
    el.classList.add('visivel');
    clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => el.classList.remove('visivel'), 1400);
  }
  #measure(now = false) {
    const width = this.clientWidth, height = this.clientHeight;
    if (!width || !height || !this.#ready) return;
    const first = !this.#view.width, changed = this.#view.width !== width || this.#view.height !== height, ratio = Math.min(3, devicePixelRatio || 1);
    if (changed || this.ratio !== ratio) {
      this.ratio = ratio;
      this.#view = { ...this.#ahead, width, height }; // Uma viagem interrompida acaba onde ia acabar.
      this.#turn++; this.#goal = null;
      this.canvas.width = Math.round(width * ratio); this.canvas.height = Math.round(height * ratio);
    }
    if (this.#held) this.#hold();
    else if (this.#target && (first || changed || now)) this.#show(this.#fitted());
    this.#layout();
    if (changed && this.#selected && !this.card.hidden) this.#makeRoom();
    cancelAnimationFrame(this.#frame); this.#frame = 0;
    this.#paint(); // Já: uma tela com novo tamanho fica em branco até ser pintada.
  }
  grow(on = !this.hasAttribute('aumentado')) {
    this.toggleAttribute('aumentado', on);
    const b = this.querySelector('[data-mapa=aumentar]'), label = on ? this.#texts.shrink : this.#texts.grow;
    if (b) { b.setAttribute('aria-label', label); b.title = label; b.innerHTML = icon(on ? 'reduzir' : 'ampliar'); }
    this.#emit('ampliar', { on });
  }
  #watch() {
    const resize = new ResizeObserver(() => this.#measure());
    resize.observe(this);
    const theme = () => { if (!this.#ready) return; this.painter.readTheme(); this.#sizes.clear(); this.#joined = null; this.#target && !this.#byPerson && !this.#selected ? this.#measure(true) : this.#layout(); };
    const look = new MutationObserver(theme), dark = matchMedia('(prefers-color-scheme: dark)');
    look.observe(document.documentElement, { attributeFilter: ['data-theme', 'data-mode', 'data-text', 'data-radius', 'style'] });
    dark.addEventListener('change', theme);
    const mode = () => (this.hasAttribute('aumentado') ? 'livre' : this.getAttribute('gestos') ?? 'pagina');
    const stop = followGestures(this, {
      skip: '.mapa-botoes, .mapa-rumo, .mapa-cartao, .mapa-acordar, .mapa-pe',
      free: (kind) => !this.hasAttribute('parado') && (mode() === 'livre' || (kind === 'dedo' && mode() === 'lado')),
      on: {
        grab: () => { this.#turn++; this.#goal = null; },
        move: (dx, dy) => { this.#show(pan(this.#view, dx, dy), true); this.#moved(); },
        zoom: (step, at, smooth) => { const to = zoomAround(this.#view, this.#clamp(this.#view.zoom + step), at); smooth ? this.#fly(to, 160, true) : (this.#show(to, true), this.#moved()); },
        throw: (vx, vy) => { const fast = Math.hypot(vx, vy); if (fast > .25 && !calm()) this.#fly(pan(this.#view, vx * 130, vy * 130), GLIDE, true); else this.#moved(); },
        end: () => {},
        tap: () => this.close(),
        double: (at) => this.zoomBy(1, at),
        refuse: (kind) => { if (!this.hasAttribute('parado')) this.#hint(kind === 'dedo' ? this.#texts.fingers : this.#texts.wheel(/Mac|iP/.test(navigator.platform) ? '⌘' : 'Ctrl')); },
      },
    });
    const click = (e) => {
      const name = e.target.closest('[data-mapa]')?.dataset.mapa;
      if (name === 'mais') this.zoomBy(1);
      if (name === 'menos') this.zoomBy(-1);
      if (name === 'tudo') { this.close({ focus: false }); this.fit(this.#home ?? boundsOf(this.#sites)); this.#say = true; this.#rest(); this.#emit('centrar'); }
      if (name === 'aumentar') this.grow();
      if (name === 'rumo') this.#steer(this.pad.hidden);
      if (STEER[name]) this.#fly(pan(this.#ahead, STEER[name][0] * this.#view.width * .3, STEER[name][1] * this.#view.height * .3), 240, true);
    };
    const key = (e) => {
      if (e.key === 'Escape') {
        if (this.#selected) { e.preventDefault(); this.close(); }
        else if (this.pad.contains(e.target)) { e.preventDefault(); this.#steer(false); this.querySelector('[data-mapa=rumo]').focus(); }
        else if (this.hasAttribute('aumentado')) { e.preventDefault(); this.grow(false); }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest('.mapa-ponto')) {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -1e6, End: 1e6 }[e.key];
        if (step) { e.preventDefault(); this.#rove(step); }
        return;
      }
      if (e.target !== this.stage) return;
      const by = e.shiftKey ? 240 : 90, move = { ArrowLeft: [by, 0], ArrowRight: [-by, 0], ArrowUp: [0, by], ArrowDown: [0, -by] }[e.key];
      if (move) this.#fly(pan(this.#ahead, ...move), 160, true);
      else if (['+', '='].includes(e.key)) this.zoomBy(1);
      else if (['-', '_'].includes(e.key)) this.zoomBy(-1);
      else if (e.key === '0') this.querySelector('[data-mapa=tudo]').click();
      else return;
      e.preventDefault();
    };
    this.addEventListener('click', click);
    this.addEventListener('keydown', key);
    this.#off.push(() => resize.disconnect(), () => look.disconnect(), () => dark.removeEventListener('change', theme), stop, () => this.removeEventListener('click', click), () => this.removeEventListener('keydown', key));
  }
});

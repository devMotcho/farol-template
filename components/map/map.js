import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { between, boundsOf, boundsOfView, crowded, fitBounds, groupPoints, inBounds, isPoint, joinBounds, keepInside, metresPerPixel, pan, project, scaleBar, scaleOf, shapeAt, unproject, zoomAround } from '../../js/core/geo.js';
import { calm } from '../reveal/reveal.js';
import { colorProbes, createPainter } from './map-draw.js';
import { followGestures } from './map-gestures.js';
const TEXTS = {
  label: 'Mapa', keys: 'Setas para mover, mais e menos para ampliar, zero para ver tudo.', points: 'Resultados no mapa', zoomIn: 'Ampliar', zoomOut: 'Afastar', all: 'Ver tudo',
  grow: 'Aumentar o mapa', shrink: 'Reduzir o mapa', close: 'Fechar', previous: 'Anterior', next: 'Seguinte', wake: 'Mexer no mapa',
  wheel: (key) => `Use ${key} e a roda do rato para ampliar`, fingers: 'Use dois dedos para mover o mapa',
  many: (n) => `${n} aqui`, manyNames: (names) => `${names.length} no mesmo sítio: ${names.join(', ')}`, of: (i, n) => `${i} de ${n}`,
  centre: (place, n) => `${place ? `Centro em ${place}. ` : ''}${n} ${n === 1 ? 'resultado' : 'resultados'} à vista.`,
};
const MOVE = 340, GLIDE = 380; // Milissegundos.
const ease = (t) => 1 - (1 - t) ** 3;
/**
 * Mapa desenhado aqui, sem serviços externos. Ver README.md.
 * Defina options antes do resto. Eventos: “mover”, “escolher”, “apontar”, “fechar”, “ampliar”, “centrar”.
 */
customElements.define('area-map', class extends HTMLElement {
  #view = { x: 0, y: 0, zoom: 6, width: 0, height: 0 };
  #options = {}; #texts = TEXTS; #groups = []; #circles = []; #target = null; #ready = false; #inset = {};
  #selected = null; #lit = null; #anchor = { x: 0, y: 0 }; #busy = []; #turn = 0; #frame = 0; #timer = 0; #byPerson = false; #off = [];

  connectedCallback() {
    if (!this.firstChild) this.#build();
    this.#watch();
  }
  disconnectedCallback() {
    cancelAnimationFrame(this.#frame); clearTimeout(this.#timer);
    this.#frame = 0; this.#turn++;
    this.#off.forEach((f) => f()); this.#off = [];
  }
  #build() {
    this.innerHTML = `${colorProbes()}<canvas aria-hidden="true"></canvas><div class="mapa-tela" role="application"></div><div class="mapa-pontos" role="group"></div>
      <p class="mapa-dica" aria-hidden="true"></p><div class="mapa-botoes"></div>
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
    const button = (name, glyph, label) => `<button type="button" class="mapa-botao" data-mapa="${name}" aria-label="${esc(label)}" title="${esc(label)}">${glyph}</button>`;
    this.querySelector('.mapa-botoes').innerHTML = `${this.hasAttribute('sem-aumentar') ? '' : button('aumentar', icon('ampliar'), t.grow)}
      <div class="mapa-zoom">${button('mais', icon('nova'), t.zoomIn)}${button('menos', icon('menos'), t.zoomOut)}</div>${button('tudo', icon('enquadrar'), t.all)}`;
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
    this.#groups = groupPoints(list);
    this.layer.replaceChildren(...this.#groups.map((g) => {
      const many = g.items.length > 1, el = document.createElement('button'), text = many ? this.#texts.many(g.items.length) : g.items[0].label ?? '';
      el.type = 'button';
      el.className = `mapa-ponto${text ? '' : ' mapa-marca'}`;
      el.innerHTML = `<span>${esc(text)}</span>`;
      el.setAttribute('aria-label', many ? this.#texts.manyNames(g.items.map((i) => i.name)) : g.items[0].name);
      el.onclick = () => (this.#selected && g.items.some((i) => i.id === this.#selected) ? this.close() : this.select(g.id, { by: 'pessoa' }));
      el.onpointerenter = (e) => { if (e.pointerType === 'mouse') this.#point(g); };
      el.onpointerleave = () => this.#point(null);
      el.onfocus = () => { if (el.matches(':focus-visible')) { this.#lit = g.id; this.#point(g); this.#layout(); } };
      el.onblur = () => { this.#point(null); this.#lit = null; this.#layout(); };
      g.el = el;
      return el;
    }));
    // As larguras leem-se todas de uma vez, para o navegador não recalcular a página ponto a ponto.
    this.#groups.forEach((g) => { g.w = g.el.offsetWidth; g.h = g.el.offsetHeight; Object.assign(g, project(g)); });
    if (had && !this.#groupOf(had)) this.close();
    this.#layout();
  }
  /** Zonas aproximadas: [{ lat, lng, radius }], em metros. */
  set circles(list) { this.#circles = list.filter(isPoint); this.#draw(); }
  /** Ids das formas a destacar, por exemplo os concelhos de um distrito. */
  set area(ids) { this.painter.choose(ids ?? []); this.#draw(); }
  /** Realça o ponto de um registo, por exemplo quando o rato passa no cartão dele. */
  set highlight(id) { const g = id && this.#groupOf(id); if ((g?.id ?? null) === this.#lit) return; this.#lit = g?.id ?? null; this.#layout(); }
  /** Margens tapadas por outra coisa: { top, right, bottom, left }. */
  set inset(v) {
    const by = ((this.#inset.bottom ?? 0) - (v.bottom ?? 0) - (this.#inset.top ?? 0) + (v.top ?? 0)) / 2;
    this.#inset = v;
    this.style.setProperty('--mapa-baixo', `${v.bottom ?? 0}px`);
    if (!this.#view.width || !this.#ready || !by) return;
    if (this.#target && !this.#byPerson) { if (this.#selected) this.#late = true; else this.#fly(this.#fitted()); } else if (!this.#selected) this.#fly(pan(this.#view, 0, by)); // O que estava ao centro continua ao centro.
  }
  #late = false; // A margem mudou com um cartão aberto: volta a centrar quando ele fechar.
  /** O que se vê: { south, west, north, east }. */
  get bounds() { return boundsOfView(this.#view, this.#inset); }
  /** { lat, lng, zoom }, para guardar e repor. */
  get place() { return { ...unproject(this.#view), zoom: this.#view.zoom }; }
  set place({ lat, lng, zoom }) { this.#byPerson = true; this.#target = null; this.#held = { lat, lng, zoom }; if (this.#view.width) this.#hold(); }
  #held = null; #home = null;
  #hold() { this.#show({ ...this.#view, ...project(this.#held), zoom: this.#held.zoom }); this.#held = null; }
  /** Limites que juntam formas, por id. */
  boundsOfShapes(ids) { const own = this.#options.map.shapes.filter((s) => ids.includes(s.id)); return own.length ? joinBounds(own.map((s) => s.bounds)) : null; }
  /** Mostra estes limites. smooth: com movimento. exact: sem margem, como estavam quando foram guardados. */
  fit(bounds, { smooth = true, exact = false } = {}) {
    this.#target = this.#home = { ...(bounds ?? this.#options.home), exact };
    this.#byPerson = false; this.#held = null;
    if (!this.#view.width || !this.#ready) return;
    const to = this.#fitted();
    // Longe demais, a viagem não ajuda a perceber onde se está.
    const far = Math.hypot(to.x - this.#view.x, to.y - this.#view.y) * scaleOf(Math.min(to.zoom, this.#view.zoom)) > this.#view.width * 2;
    smooth && !far ? this.#fly(to) : this.#show(to);
  }
  #fitted() {
    const { width, height } = this.#view, i = this.#inset, small = width < 480 || height < 360, room = this.#target.exact || this.hasAttribute('parado') ? { top: 0, right: 0, bottom: 0, left: 0 } : small ? { top: 32, right: 60, bottom: this.querySelector('.mapa-pe').offsetHeight + 14, left: 24 } : { top: 40, right: 72, bottom: 48, left: 48 };
    return fitBounds(this.#target, { width, height }, { padding: Object.fromEntries(Object.entries(room).map(([k, v]) => [k, v + (i[k] ?? 0)])), min: this.#options.min, max: this.#target.exact ? this.#options.max : this.#options.maxFit });
  }
  zoomBy(step, at) { this.#fly(zoomAround(this.#view, this.#clamp(this.#view.zoom + step), at), 240, true); }

  #groupOf(id) { return this.#groups.find((g) => g.items.some((i) => i.id === id)); }
  #emit(name, detail) { this.dispatchEvent(new CustomEvent(name, { bubbles: true, detail })); }
  #point(g) { this.#emit('apontar', { ids: g ? g.items.map((i) => i.id) : [] }); }
  #clamp(zoom) { return Math.min(this.#options.max, Math.max(this.#options.min, zoom)); }

  /** Abre o cartão de um registo. */
  select(id, { by = 'site' } = {}) {
    const g = this.#groupOf(id), item = g?.items.find((i) => i.id === id);
    if (!g) return;
    this.#selected = id;
    const node = this.#options.card?.(id), t = this.#texts, n = g.items.length, at = g.items.indexOf(item);
    if (node) {
      const pager = n > 1 ? `<div class="mapa-vez"><button type="button" class="botao-discreto" data-vez="-1" aria-label="${esc(t.previous)}">${icon('voltar')}</button><span>${esc(t.of(at + 1, n))}</span><button type="button" class="botao-discreto" data-vez="1" aria-label="${esc(t.next)}">${icon('seta')}</button></div>` : '';
      this.card.innerHTML = `${pager}<button type="button" class="botao-icone mapa-fechar" aria-label="${esc(t.close)}">${icon('fechar')}</button>`;
      this.card.prepend(node);
      this.card.setAttribute('aria-label', item.name);
      this.card.querySelector('.mapa-fechar').onclick = () => this.close();
      this.card.querySelectorAll('[data-vez]').forEach((b) => { b.onclick = () => { const v = Number(b.dataset.vez); this.select(g.items[(at + v + n) % n].id, { by }); this.card.querySelector(`[data-vez="${v}"]`)?.focus(); }; });
      this.card.hidden = false;
    }
    this.#layout();
    this.#emit('escolher', { id, by }); // Antes de arranjar espaço: quem ouve pode destapar o mapa.
    if (!node || this.#selected !== id) return;
    this.#placeCard(g);
    this.#makeRoom(g);
    if (by === 'pessoa') this.card.focus({ preventScroll: true });
  }
  close({ focus = true } = {}) {
    if (!this.#selected) return;
    const g = this.#groupOf(this.#selected), inside = this.card.contains(document.activeElement);
    this.#selected = null;
    this.card.hidden = true;
    this.card.replaceChildren();
    this.#layout();
    if (focus && inside) (g?.el ?? this.stage).focus({ preventScroll: true });
    if (this.#late && this.#target && !this.#byPerson) this.#fly(this.#fitted());
    this.#late = false;
    this.#emit('fechar');
  }
  /** Em ecrã estreito, o cartão fica no fundo; senão, junto do ponto. */
  get #docked() { return this.#view.width < 560; }
  #placeCard(g) {
    if (this.card.hidden || !g) return;
    this.card.classList.toggle('mapa-cartao-fundo', this.#docked);
    if (this.#docked) { this.card.style.removeProperty('translate'); return; }
    const w = this.card.offsetWidth, h = this.card.offsetHeight, at = this.#onScreen(g), above = at.y - h - 28 >= 8 || at.y > this.#view.height / 2;
    this.card.style.setProperty('translate', `${Math.round(Math.min(Math.max(at.x - w / 2, at.x - w + 40), at.x - 40))}px ${Math.round(above ? at.y - h - 26 : at.y + 26)}px`);
  }
  /** Se o cartão não couber, o mapa afasta-se o preciso. */
  #makeRoom(g) {
    const at = this.#onScreen(g), { width, height } = this.#view, i = this.#inset, gap = 12;
    let dx = 0, dy = 0;
    if (this.#docked) {
      const top = (i.top ?? 0) + 30, end = height - (i.bottom ?? 0) - this.card.offsetHeight - 44;
      dy = at.y > end ? end - at.y : at.y < top ? top - at.y : 0;
      dx = at.x < 40 ? 40 - at.x : at.x > width - 80 ? width - 80 - at.x : 0;
    } else {
      const w = this.card.offsetWidth, h = this.card.offsetHeight, above = at.y - h - 28 >= 8 || at.y > height / 2, y = above ? at.y - h - 26 : at.y + 26;
      dy = y < gap ? gap - y : y + h > height - gap - 24 ? height - gap - 24 - y - h : 0;
      dx = at.x - w / 2 < gap ? gap + w / 2 - at.x : at.x + w / 2 > width - 72 ? width - 72 - w / 2 - at.x : 0;
    }
    if (dx || dy) this.#fly(pan(this.#view, dx, dy), MOVE);
  }

  #onScreen(p) { const s = scaleOf(this.#view.zoom); return { x: (p.x - this.#view.x) * s + this.#view.width / 2, y: (p.y - this.#view.y) * s + this.#view.height / 2 }; }
  /** Decide o que fica inteiro. Só depende do nível: arrastar não muda nada. */
  #layout() {
    if (!this.#view.width || !this.#ready) return;
    const { zoom } = this.#view, s = scaleOf(zoom), chosen = this.#selected && this.#groupOf(this.#selected)?.id;
    this.#anchor = { x: this.#view.x, y: this.#view.y, zoom };
    const items = this.#groups.map((g) => ({ id: g.id, x: g.x * s, y: g.y * s, w: g.w, h: g.h }));
    const dots = crowded(items, { gap: 3, top: [chosen, this.#lit].filter(Boolean) });
    this.#busy = this.#groups.map((g) => {
      const dot = dots.has(g.id), { el } = g;
      el.classList.toggle('mapa-pequeno', dot);
      el.classList.toggle('mapa-aceso', g.id === this.#lit || g.id === chosen);
      if (this.card.isConnected && this.#options.card) el.setAttribute('aria-expanded', g.id === chosen);
      el.style.setProperty('translate', `${((g.x - this.#anchor.x) * s).toFixed(1)}px ${((g.y - this.#anchor.y) * s).toFixed(1)}px`);
      return { ...this.painter.toLocal(g, zoom), w: dot ? 12 : g.w, h: dot ? 12 : g.h };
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
    for (const g of this.#groups) {
      const at = this.#onScreen(g), out = at.x < -g.w / 2 || at.y < -20 || at.x > v.width + g.w / 2 || at.y > v.height - (this.#inset.bottom ?? 0) + 20;
      if (g.out !== out) { g.out = out; g.el.classList.toggle('mapa-fora', out); }
    }
    this.#placeCard(this.#selected && this.#groupOf(this.#selected));
    if (this.scaleZoom !== v.zoom) {
      this.scaleZoom = v.zoom;
      const { metres, width } = scaleBar(metresPerPixel(unproject(v).lat, v.zoom)), bar = this.querySelector('.mapa-escala');
      bar.firstChild.style.setProperty('width', `${Math.round(width)}px`);
      bar.lastChild.textContent = metres >= 1000 ? `${metres / 1000} km` : `${metres} m`;
      for (const [name, end] of [['mais', this.#options.max], ['menos', this.#options.min]]) this.querySelector(`[data-mapa=${name}]`)?.setAttribute('aria-disabled', Math.abs(v.zoom - end) < .01);
    }
  }
  /** Muda a vista já. */
  #show(view) {
    const next = keepInside(view, this.#options.limits, [this.#options.min, this.#options.max]), zoomed = next.zoom !== this.#anchor.zoom;
    this.#turn++;
    this.#view = next;
    zoomed ? this.#layout() : this.#draw();
  }
  /** Vai até uma vista, com movimento. person: foi pedido por alguém, com um gesto. */
  #fly(to, time = MOVE, person = false) {
    const end = keepInside(to, this.#options.limits, [this.#options.min, this.#options.max]);
    if (person) this.#moved();
    if (calm() || !this.isConnected) { this.#show(end); return; }
    const from = this.#view, start = performance.now();
    this.#show(from);
    const turn = this.#turn, step = (now) => {
      if (turn !== this.#turn) return;
      const t = Math.min(1, Math.max(0, now - start) / time);
      this.#view = t < 1 ? { ...between(from, end, ease(t)), width: this.#view.width, height: this.#view.height } : { ...end, width: this.#view.width, height: this.#view.height };
      from.zoom !== end.zoom ? this.#layout() : this.#draw();
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /** Alguém mexeu no mapa: avisa quando parar. */
  #moved() {
    this.#byPerson = true; this.#target = null;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      if (!this.isConnected) return;
      this.#tell();
      this.#emit('mover', { bounds: this.bounds, place: this.place });
    }, 420);
  }
  /** Diz, a quem não vê o mapa, onde ele está. */
  #tell() {
    const at = unproject(this.#view), seen = this.#groups.filter((g) => inBounds(this.bounds, g)).reduce((n, g) => n + g.items.length, 0);
    this.status.textContent = this.#texts.centre(shapeAt(this.#options.map.shapes, at)?.name ?? '', seen);
  }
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
      this.#view = { ...this.#view, width, height };
      this.canvas.width = Math.round(width * ratio); this.canvas.height = Math.round(height * ratio);
    }
    if (this.#held) this.#hold();
    else if (this.#target && (first || changed || now)) this.#show(this.#fitted());
    this.#layout();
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
    const theme = () => { if (!this.#ready) return; this.painter.readTheme(); this.#groups.forEach((g) => { g.el.classList.remove('mapa-pequeno'); }); this.#groups.forEach((g) => { g.w = g.el.offsetWidth; g.h = g.el.offsetHeight; }); this.#target && !this.#byPerson && !this.#selected ? this.#measure(true) : this.#layout(); };
    const look = new MutationObserver(theme), dark = matchMedia('(prefers-color-scheme: dark)');
    look.observe(document.documentElement, { attributeFilter: ['data-theme', 'data-mode', 'data-text', 'data-radius', 'style'] });
    dark.addEventListener('change', theme);
    const mode = () => (this.hasAttribute('aumentado') ? 'livre' : this.getAttribute('gestos') ?? 'pagina');
    const stop = followGestures(this, {
      skip: '.mapa-botoes, .mapa-cartao, .mapa-acordar, .mapa-pe',
      free: (kind) => !this.hasAttribute('parado') && (mode() === 'livre' || (kind === 'dedo' && mode() === 'lado')),
      on: {
        grab: () => { this.#turn++; },
        move: (dx, dy) => { this.#show(pan(this.#view, dx, dy)); this.#moved(); },
        zoom: (step, at, smooth) => { const to = zoomAround(this.#view, this.#clamp(this.#view.zoom + step), at); smooth ? this.#fly(to, 160, true) : (this.#show(to), this.#moved()); },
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
      if (name === 'tudo') { this.fit(this.#home ?? boundsOf(this.#groups)); this.#tell(); this.#emit('centrar'); }
      if (name === 'aumentar') this.grow();
    };
    const key = (e) => {
      if (e.key === 'Escape') {
        if (this.#selected) { e.preventDefault(); this.close(); }
        else if (this.hasAttribute('aumentado')) { e.preventDefault(); this.grow(false); }
        return;
      }
      if (e.target !== this.stage || e.ctrlKey || e.metaKey || e.altKey) return;
      const by = e.shiftKey ? 240 : 90, move = { ArrowLeft: [by, 0], ArrowRight: [-by, 0], ArrowUp: [0, by], ArrowDown: [0, -by] }[e.key];
      if (move) this.#fly(pan(this.#view, ...move), 160, true);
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

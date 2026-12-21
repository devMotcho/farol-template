// Peças com que se montam as cenas da galeria. Só formas: as cores vêm das classes, em illustration.css.
// a marca · b luz · c branco · d suave · m médio · k fundo · p parede · q chão · e quente
// Linhas: l marca · g marca, grossa · h luz, grossa · n branca · n2 escura sobre branco · t junta fina
/** Retângulo, círculo, forma livre e grupo com posição, escala e rotação. */
export const R = (cls, x, y, w, h, r = 0) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ''}/>`;
export const C = (cls, x, y, r) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
export const P = (cls, d) => `<path class="${cls}" d="${d}"/>`;
export const G = (x, y, body, s = 1, turn = 0) => `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${s === 1 ? '' : ` scale(${s})`}">${body}</g>`;
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

// Fundos, para uma cena de 360×240.
/** Divisão: parede, rodapé e chão. */
export const room = (wall = 'p', y = 192) => R(wall, 0, 0, 360, 240) + R('q', 0, y, 360, 240 - y) + R('c', 0, y - 6, 360, 6);
/** Bancada vista de cima, para dispor material. */
export const bench = () => R('e', 0, 0, 360, 240) + R('p', 22, 20, 316, 200, 14);
/** Rua: sol, monte e passeio. */
export const street = (sky = 'p') => `${R(sky, 0, 0, 360, 240)}${C('b', 58, 52, 20)}${P(sky === 'k' ? 'a' : 'd', 'M0 200v-46q60-40 130-16t110-14 120 14v62z')}${R('q', 0, 198, 360, 42)}`;
export const tiles = (x, y, w, h, s = 24) => P('t', times(Math.floor(w / s) - 1, (i) => `M${x + s * (i + 1)} ${y}v${h}`) + times(Math.floor(h / s), (i) => `M${x} ${y + s * (i + 1)}h${w}`));

// Casa. A base assenta em y=0.
export const windowBox = (w = 80, h = 80, sky = 'e') => R('c', -w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 4) + R(sky, -w / 2, -h / 2, w, h) + P('n', `M0 ${-h / 2}V${h / 2}M${-w / 2} 0H${w / 2}`) + R('c', -w / 2 - 12, h / 2 + 6, w + 24, 7, 3);
export const frame = (w = 44, h = 54, inside = '') => R('a', -w / 2, -h / 2, w, h, 3) + R('c', -w / 2 + 5, -h / 2 + 5, w - 10, h - 10) + inside;
export const plant = (pot = 'b') => P('a', 'M0-26Q-34-36-32-70-6-64 0-34-4-76 12-92 24-66 4-34 18-60 38-56 32-30 0-26z') + P(pot, 'M-17-30h34l-5 30h-24z');
export const lamp = () => P('g', 'M0 0v-120') + R('a', -20, -6, 40, 6, 3) + P('b', 'M-16-156h32l16 40h-64z');
export const hanging = (len = 40) => P('l', `M0 0v${len}`) + P('b', `M-10 ${len}h20l20 28h-60z`) + C('c', 0, len + 30, 7);
export const table = (w = 180, h = 62, top = 'b') => R('a', -w / 2 + 14, -h, 8, h) + R('a', w / 2 - 22, -h, 8, h) + R(top, -w / 2, -h - 8, w, 10, 3);
export const sofa = (w = 130) => R('a', -w / 2 + 8, -58, w - 16, 44, 12) + R('m', -w / 2 + 16, -34, w - 32, 20, 6) + R('a', -w / 2, -42, 20, 36, 9) + R('a', w / 2 - 20, -42, 20, 36, 9) + R('a', -w / 2 + 10, -10, 7, 10) + R('a', w / 2 - 17, -10, 7, 10);
export const books = (kinds = 'abacab', h = 34) => [...kinds].map((k, i) => R(k, i * 11, -h + (i * 7) % 11, 9, h - (i * 7) % 11, 1)).join('');
export const door = (h = 104, cls = 'a') => R('c', -34, -h - 7, 68, h + 7, 3) + R(cls, -27, -h, 54, h) + C('b', 18, -h / 2 + 4, 4);
export const house = (roof = 'b') => R('c', -62, -92, 124, 92) + P(roof, 'M-76-90 0-146 76-90z') + G(32, 0, R('a', -14, -52, 28, 52, 2) + C('b', 7, -25, 3)) + R('a', -44, -72, 36, 32) + P('n', 'M-26-72v32M-44-56h36');
export const tree = (cls = 'm') => R('a', -4, -44, 8, 44) + C(cls, 0, -64, 30) + C(cls, -17, -48, 18) + C(cls, 17, -48, 18);
export const box = (w = 60, h = 46) => R('b', -w / 2, -h, w, h, 2) + R('a', -5, -h, 10, 16) + P('t', `M${-w / 2 + 8} -9h16`);
export const cone = () => P('b', 'M-4-34h8L14 0h-28z') + P('n', 'M-7-14H7');
export const ladder = (h = 130) => P('l', `M-16 0-6 ${-h}M22 0 12 ${-h}` + times(Math.floor(h / 24), (i) => { const y = 14 + i * 24, k = y / h; return `M${-16 + 10 * k} ${-y}H${22 - 10 * k}`; }));
export const spark = (cls = 'b') => P(cls, 'M0-16 4-4 16 0 4 4 0 16-4 4-16 0-4-4z');
export const lights = (y = 24, n = 6) => P('l', `M0 ${y}q90 40 180 0t180 0`) + times(n, (i) => C('b', 30 + i * (300 / (n - 1)), y + (i % 3 === 1 ? 22 : 12) * (i < n / 2 ? 1 : -0.2), 6));
export const bunting = (y = 20, n = 9) => P('l', `M0 ${y}Q180 ${y + 46} 360 ${y}`) + times(n, (i) => { const x = 24 + i * (312 / (n - 1)), u = x / 360, top = y + 92 * u * (1 - u); return P('bac'[i % 3], `M${x - 12} ${top}h24l-12 24z`); });
export const lighthouse = () => P('c', 'M-14-96h28l8 96h-44z') + P('a', 'M-16.500-66h33l2 24h-37z') + R('a', -19, -102, 38, 8, 2) + R('b', -10, -118, 20, 16) + P('a', 'M-14-118 0-132 14-118z');

// Como o serviço chega. emblem: desenho com cerca de 32×32, centrado.
export const van = (emblem, body = 'a') => R(body, 0, -112, 152, 92, 10) + P(body, 'M146-90h34q9 0 14 8l20 32q4 6 4 13v17h-72z') + P('c', 'M160-79h17q6 0 9 5l15 25h-41z') + R('b', 0, -42, 218, 8) + C('c', 74, -78, 26) + G(74, -78, emblem) + R('b', 210, -32, 8, 9, 2) + [44, 172].map((x) => C('c', x, -18, 23) + C('k', x, -18, 19) + C('c', x, -18, 8)).join('');
/** Loja: letreiro com emblema, toldo, montra com goods (base em y=0, 128 de largura) e porta. */
export const shop = (emblem, goods, wall = 'd') => street() + G(62, 38, R(wall, 0, 0, 236, 160, 4) + R('c', 18, 62, 134, 78, 3) + G(85, 140, goods) + R('a', 170, 62, 48, 98, 2) + R('c', 177, 70, 34, 50, 2) + C('b', 210, 126, 3) + R('m', 10, 140, 150, 20) + times(6, (i) => P(i % 2 ? 'c' : 'b', `M${-10 + i * 42.6} 34h42.6v22q-10 12-21.300 12t-21.300-12z`)) + R('a', -10, 28, 256, 8, 2) + C('c', 118, 4, 30) + G(118, 4, emblem));
/** Portátil. screen: desenho no ecrã, com 156×92, a partir do canto. */
export const laptop = (screen) => R('a', -88, -122, 176, 112, 8) + R('c', -78, -112, 156, 92, 2) + G(-78, -112, screen) + P('m', 'M-112-10h224v4q0 8-10 8h-204q-10 0-10-8z');
/** Aula ou reunião à distância, numa secretária em casa. */
export const online = (screen, extra = '') => room() + G(296, 62, windowBox(66, 66)) + R('a', 20, 186, 320, 10, 3) + R('a', 40, 196, 9, 44) + R('a', 311, 196, 9, 44) + G(170, 184, laptop(screen), 1.12) + G(304, 186, mug()) + extra;
export const mug = () => R('b', -12, -26, 24, 26, 4) + P('l', 'M12-20q12 0 10 9-2 6-10 6');
/** Pessoa em silhueta, dentro de um ecrã. */
export const person = (x, y, s = 1, cls = 'a') => G(x, y, C(cls, 0, -30, 13) + P(cls, 'M-24 0q0-15 24-15t24 15z'), s);

// Ferramentas e objetos, centrados em 0,0.
export const items = {
  drop: P('a', 'M0-20Q15-2 15 7A15 15 0 0 1-15 7Q-15-2 0-20z'),
  bolt: P('a', 'M5-20-13 4H-1L-5 20 13-5H1z'),
  wrench: P('a', 'M-8 48V-6a20 20 0 0 1-7-36v18l15 9 15-9v-18A20 20 0 0 1 8-6v54a8 8 0 0 1-16 0z'),
  hammer: R('b', -5, -24, 10, 74, 4) + P('a', 'M-26-44h36q14 0 20 16h-16v6h-40z'),
  screwdriver: R('b', -8, -48, 16, 40, 7) + R('a', -3, -10, 6, 44) + P('a', 'M-5 32h10l-2 16h-6z'),
  pliers: P('h', 'M-4 2Q-18 20-12 44M4 2Q18 20 12 44') + P('a', 'M-13 2-10-26-3-40V-8h6v-32l7 14 3 28z') + C('a', 0, 0, 10) + C('c', 0, 0, 3),
  tape: R('b', 20, 12, 44, 9) + P('l', 'M64 10v14') + R('a', -26, -26, 52, 50, 13) + C('b', 0, 0, 15) + C('a', 0, 0, 5),
  level: R('a', -54, -11, 108, 22, 4) + R('c', -16, -6, 32, 12, 6) + C('b', 2, 0, 5) + C('c', -40, 0, 5) + C('c', 40, 0, 5),
  drill: P('a', 'M-40-28h62q8 0 8 8v12q0 8-8 8H4l7 34h14v14h-46v-14h6L-22 0h-18q-6 0-6-8v-12q0-8 6-8z') + R('b', 30, -20, 12, 12, 2) + R('a', 42, -16, 22, 4) + R('b', -14, 2, 8, 12, 2),
  screws: times(5, (i) => G(-32 + i * 16, (i % 2) * 8, R('a', -5, -14, 10, 5, 2) + R('a', -2, -10, 4, 22, 1))),
  pipe: P('a', 'M-46-14h48q26 0 26 26v26H4V20q0-10-10-10h-40z') + R('b', -52, -18, 12, 32, 2) + R('b', 0, 34, 32, 12, 2),
  plunger: R('b', -4, -54, 8, 68, 3) + P('a', 'M-26 40q0-28 26-28t26 28z') + R('a', -29, 38, 58, 7, 3),
  bulb: P('b', 'M-14 18q0-8-8-15a27 27 0 1 1 44 0q-8 7-8 15z') + R('a', -12, 21, 24, 7, 2) + R('a', -12, 31, 24, 7, 2) + P('a', 'M-7 40H7l-4 6h-6z') + P('n2', 'M-7 16-9-6l9 7 9-7-2 22'),
  plug: P('l', 'M0 26q0 20 22 20h16') + R('a', -10, -44, 6, 22, 2) + R('a', 5, -44, 6, 22, 2) + P('a', 'M-20-24h40v22q0 18-14 18v12H-6V16q-14 0-14-18z'),
  socket: R('c', -26, -26, 52, 52, 8) + C('d', 0, 0, 18) + C('a', -7, 0, 3.5) + C('a', 7, 0, 3.5),
  cable: P('g', 'M-22 0a22 22 0 1 0 44 0 22 22 0 1 0-44 0M-13 0a13 13 0 1 0 26 0 13 13 0 1 0-26 0M22 6q14 24 34 14') + R('b', 52, 12, 20, 14, 3),
  brush: R('b', -6, 4, 12, 46, 5) + R('a', -19, -12, 38, 18, 3) + P('m', 'M-19-12h38v-28q-8 9-14 0-6 8-12-1-6 8-12 1z'),
  roller: R('b', -36, -44, 66, 24, 6) + P('l', 'M30-32h14v24H2v14') + R('a', -5, 6, 14, 42, 5),
  can: R('a', -28, -26, 56, 58, 4) + R('c', -28, -8, 56, 24) + R('b', -18, -2, 36, 12, 2) + R('m', -31, -32, 62, 9, 3) + P('l', 'M-30-30q30-38 60 0'),
  swatches: [-26, -8, 10, 28].map((turn, i) => G(0, 44, R('c', -13, -88, 26, 88, 4) + R('abmd'[i], -9, -84, 18, 48, 2), 1, turn)).join(''),
  spray: P('a', 'M-17-8q0-14 12-16v-14h-16v-12h36q8 0 10 12h-10v14q10 3 10 16v50q0 6-6 6h-30q-6 0-6-6z') + R('b', -13, 6, 30, 24, 2),
  bucket: P('l', 'M-30-22q30-46 60 0') + P('a', 'M-34-24h68l-9 60h-50z') + R('b', -37, -29, 74, 9, 3),
  sponge: R('b', -30, -8, 60, 24, 6) + R('a', -30, -20, 60, 14, 5) + C('c', -14, 5, 3) + C('c', 6, 8, 3) + C('c', 18, 2, 2.5),
  glove: P('b', 'M-18 42V-2l-12-14q-4-8 4-10l12 10v-24q0-7 7-7 5 0 5 7v-6q1-6 6-6 6 0 6 7v5q1-5 6-5 5 0 5 7v40l-5 40z') + R('a', -20, 32, 40, 14, 3),
  broom: R('b', -4, -92, 8, 78, 3) + P('a', 'M-26 0q2-18 26-18t26 18z') + P('a', 'M-26 2h52l5 26h-62z') + P('n', 'M-12 8l-3 18M0 8v18M12 8l3 18'),
  calculator: R('a', -28, -42, 56, 84, 7) + R('c', -20, -34, 40, 18, 2) + times(9, (i) => R(i === 8 ? 'b' : 'c', -20 + (i % 3) * 15, -8 + Math.floor(i / 3) * 15, 10, 10, 2)),
  ruler: R('b', -68, -10, 136, 20, 3) + P('n2', times(8, (i) => `M${-56 + i * 16}-8v${i % 2 ? 5 : 9}`)),
  square: `<path class="a" fill-rule="evenodd" d="M-42 38v-84l84 84zM-28 24h36l-36-36z"/>`,
  pencil: R('b', -7, -44, 14, 66, 2) + R('a', -7, -52, 14, 12, 4) + P('c', 'M-7 22H7L0 42z') + P('a', 'M-3 33h6l-3 10z'),
  compass: P('g', 'M-2-30-22 34M2-30 22 30') + C('b', 0, -36, 10) + R('a', -3, -58, 6, 14, 2) + P('l', 'M-13 6h26') + P('a', 'm18 28 8-2 0 18z'),
  notebook: R('a', -34, -44, 68, 88, 5) + R('c', -24, -44, 58, 88, 3) + P('n2', 'M-12-24h34M-12-8h34M-12 8h34M-12 24h20') + P('l', 'M-38-28h10M-38 0h10M-38 28h10'),
  book: R('a', -32, -42, 64, 84, 5) + R('b', -18, -26, 36, 18, 2) + P('n', 'M-22 30h44'),
  headphones: P('g', 'M-34 12v-12a34 34 0 0 1 68 0v12') + R('b', -42, 6, 18, 34, 7) + R('b', 24, 6, 18, 34, 7),
  mic: G(0, 0, R('a', -8, -4, 16, 58, 6) + C('b', 0, -22, 20) + R('a', -20, -14, 40, 9, 3) + P('n2', 'M-9-32 8-24M-12-24 4-17'), 1, 24),
  metronome: P('a', 'M-14-46h28l20 86h-68z') + P('c', 'M-9-36H9l11 50h-40z') + P('n2', 'M0 12 16-32') + C('b', 10, -15, 6) + R('b', -38, 38, 76, 9, 3),
  note: P('a', 'M-8-30 20-36v44a11 9 0 1 1-7-8v-22l-14 3v32a11 9 0 1 1-7-8z'),
  bubble: P('a', 'M-24-20h48q8 0 8 8v22q0 8-8 8H0l-14 14V18h-10q-8 0-8-8v-22q0-8 8-8z') + P('n', 'M-16-6h32M-16 6h20'),
  chip: P('l', times(4, (i) => `M${-18 + i * 12}-32v64M-32 ${-18 + i * 12}h64`)) + R('a', -25, -25, 50, 50, 5) + R('b', -12, -12, 24, 24, 3),
  ram: R('a', -52, -16, 104, 28, 3) + [-42, -20, 2, 24].map((x) => R('b', x, -9, 16, 13, 1)).join('') + P('n', 'M-46 11h40M4 11h42'),
  mouse: R('a', -20, -30, 40, 62, 20) + P('n', 'M0-20v12') + P('l', 'M0-30q2-22-18-22'),
  phone: R('a', -22, -44, 44, 88, 8) + R('c', -17, -34, 34, 66, 1) + C('b', 0, 38, 3),
  router: P('g', 'M-34 0v-42M34 0v-42') + R('a', -56, -6, 112, 32, 8) + C('b', -40, 10, 4) + C('b', -26, 10, 4) + P('n', 'M6 10h34'),
  camera: P('a', 'M-46-26h18l8-14h40l8 14h18q6 0 6 6v50q0 6-6 6h-92q-6 0-6-6v-50q0-6 6-6z') + C('c', 0, 4, 24) + C('a', 0, 4, 18) + C('b', 0, 4, 9) + R('b', 30, -18, 14, 8, 2),
  lens: R('a', -26, -32, 52, 62, 5) + R('b', -26, -8, 52, 8) + R('m', -22, -42, 44, 12, 3) + P('n', 'M-18 12h36'),
  tripod: P('g', 'M0-30-34 60M0-30 34 60M0-30v84') + R('a', -12, -44, 24, 16, 4) + P('l', 'M-18 20h36'),
  card: R('a', -20, -26, 40, 52, 5) + R('b', -12, -18, 24, 18, 2) + P('n', 'M-12 14h24'),
  gift: R('b', -30, -18, 60, 48, 3) + R('a', -35, -28, 70, 16, 3) + R('a', -6, -28, 12, 58) + P('l', 'M0-28q-26-4-20-18 12-8 20 18 8-26 20-18 6 14-20 18'),
  balloon: P('l', 'M0 30q8 22-4 44') + P('b', 'M0-40q28 0 28 32 0 26-28 36-28-10-28-36 0-32 28-32z') + P('b', 'm0 25 7 10H-7z') + P('n', 'M-15-10q0-14 9-18'),
  ribbon: C('b', 0, 0, 28) + C('c', 0, 0, 10) + P('h', 'M22 14q8 26 34 18'),
  speaker: R('a', -30, -54, 60, 108, 7) + C('c', 0, 16, 23) + C('a', 0, 16, 16) + C('b', 0, 16, 7) + C('b', 0, -30, 11),
  vinyl: C('a', 0, 0, 40) + P('n', 'M-28-6a29 29 0 0 1 22-22M28 6A29 29 0 0 1 6 28') + C('b', 0, 0, 14) + C('c', 0, 0, 4),
  bone: P('c', 'M-22-8h44a11 11 0 1 1 14 8 11 11 0 1 1-14 8h-44a11 11 0 1 1-14-8 11 11 0 1 1 14-8z'),
  ball: C('b', 0, 0, 22) + P('n2', 'M-18-11q14 11 0 24M18-11q-14 11 0 24'),
  bowl: P('b', 'M-34-4h68l10 28h-88z') + P('a', 'M-30-4q30-24 60 0z') + G(0, 12, P('a', 'M-9-4h18v6H-9z')),
  lead: P('g', 'M-34 34q-26-40 10-48t28 30 32-6') + R('b', 30, 2, 26, 12, 6) + P('l', 'M-46 30a12 12 0 1 0 24 2'),
  scissors: P('g', 'M-14 18 12-46M14 18-12-46') + `<g class="h"><circle cx="-18" cy="30" r="11"/><circle cx="18" cy="30" r="11"/></g>` + C('c', 0, -14, 3),
  comb: R('a', -46, -18, 92, 14, 5) + P('l', times(10, (i) => `M${-41 + i * 9.100}-6v24`)),
  shampoo: R('a', -20, -20, 40, 64, 7) + R('b', -9, -38, 18, 18, 3) + R('c', -14, -4, 28, 26, 2) + G(0, 10, items0('drop'), 0.45),
  towel: R('b', -38, -14, 76, 40, 7) + P('n', 'M-28 0h56') + R('e', -38, 10, 76, 8),
  gear: P('g', times(8, (i) => { const a = (i * Math.PI) / 4, x = Math.cos(a), y = Math.sin(a); return `M${(x * 22).toFixed(1)} ${(y * 22).toFixed(1)}L${(x * 34).toFixed(1)} ${(y * 34).toFixed(1)}`; })) + C('a', 0, 0, 26) + C('c', 0, 0, 10),
  tyre: C('a', 0, 0, 42) + C('c', 0, 0, 25) + C('m', 0, 0, 20) + C('c', 0, 0, 6) + times(5, (i) => { const a = i * 1.2566 - 1.57; return C('c', (Math.cos(a) * 13).toFixed(1), (Math.sin(a) * 13).toFixed(1), 2.6); }),
  oil: P('a', 'M-26-14h12v-16h20v16h16l16-16 7 7-15 24v38q0 5-5 5h-46q-5 0-5-5z') + R('b', -17, 4, 34, 24, 2) + G(0, 16, items0('drop'), 0.45),
  battery: R('a', -38, -22, 76, 52, 5) + R('b', -38, -10, 76, 10) + R('a', -28, -32, 14, 12, 2) + R('a', 14, -32, 14, 12, 2) + P('n', 'M-26 14h12M14 14h12M20 8v12'),
  pump: R('a', -12, -14, 24, 60, 4) + R('b', -4, -44, 8, 32) + R('a', -24, -52, 48, 11, 5) + R('b', -26, 42, 52, 8, 3) + P('l', 'M12 30q30 0 28-30t14-22'),
  helmet: P('a', 'M-44 16q-4-52 42-52 44 0 48 46l-10 6z') + P('n', 'M-24 2q4-20 18-24M-2 4q2-18 8-24M20 6q-2-14-4-20') + P('l', 'M-30 18q14 26 30 24t20-26'),
  lock: P('g', 'M-20-4v-14a20 20 0 0 1 40 0v14') + R('b', -28, -6, 56, 44, 6) + C('a', 0, 12, 6) + R('a', -3, 12, 6, 14, 2),
  marker: R('a', -9, -34, 18, 62, 4) + R('b', -9, -10, 18, 20) + P('a', 'M-6 28H6l-3 14h-6z'),
  bottle: P('a', 'M-15-18q0-10 8-14v-10H7v10q8 4 8 14v54q0 6-6 6H-9q-6 0-6-6z') + R('b', -9, -54, 18, 13, 3) + R('c', -15, -4, 30, 22),
  pin: P('a', 'M0 30Q-24 0-24-14a24 24 0 1 1 48 0Q24 0 0 30z') + C('b', 0, -14, 9),
};
/** Só para as peças que levam outra dentro: items ainda não existe nessa altura. */
function items0(name) { return name === 'drop' ? P('a', 'M0-20Q15-2 15 7A15 15 0 0 1-15 7Q-15-2 0-20z') : ''; }
/** Dispõe peças numa bancada: [[nome ou desenho, x, y, escala, rotação]]. */
export const layout = (...list) => bench() + list.map(([what, x, y, s = 1, turn = 0]) => G(x, y, items[what] ?? what, s, turn)).join('');

// Animais e veículos, com a base em y=0.
export const dog = () => P('a', 'M-58 0V-44q0-14 14-14H4l8-28 14 10h18l6 14-10 10H28V0H15v-26h-56V0zM-54-52-74-74l6-5 22 20z') + C('c', 28, -67, 3) + R('b', 8, -56, 22, 7, 2);
export const cat = (cls = 'b') => P(cls, 'M-22 0v-30q0-14 10-18v-18l8 8H6l8-8v24q6 8 6 20V0zM20-6q22 2 20-22l-7 0q0 14-13 14z') + C('a', -4, -48, 2.4) + C('a', 7, -48, 2.4);
export const sleepingDog = () => P('a', 'M-52 0q-14-34 22-40 50-8 74 22l0 18z') + P('a', 'M20 0q-4-34 28-34 24 0 26 22l4 12z') + P('k', 'M34-32q-12 6-8 24 10-2 14-20z') + P('n', 'M50-16q6 4 12 0') + C('c', 76, -8, 3);
export const bike = (wheel = 'l') => `<g class="${wheel}"><circle cx="-48" cy="-29" r="27"/><circle cx="48" cy="-29" r="27"/></g>${P('g', 'M-48-29-22-70h52M-48-29H-6L-24-76M-6-29 32-70M48-29 28-84h14')}${R('b', -38, -82, 28, 7, 3)}${C('b', -6, -29, 7)}`;
export const car = (body = 'a') => P(body, 'M-84-14v-22q0-9 9-11l28-6 21-24q4-5 12-5H22q8 0 13 5l20 24 20 5q9 2 9 11v23z') + P('c', 'M-32-52-18-69H0v17zM8-69h16l15 17H8z') + R('b', 74, -36, 10, 9, 2) + [-46, 46].map((x) => C('c', x, -14, 18) + C('k', x, -14, 15) + C('c', x, -14, 6)).join('');

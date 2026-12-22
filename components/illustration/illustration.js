import { cover, galleryScenes } from './gallery-scenes.js';
import { specialtyScenes } from './specialties.js';
// Ilustrações originais. As classes usam as cores do tema:
// a = marca, b = luz, c = claro, d = tom intermédio, l = só linha.
const wrap = (w, h, body, cls, fit = '') => `<svg class="ilustracao ${cls}" viewBox="0 0 ${w} ${h}"${fit} aria-hidden="true">${body}</svg>`;
const win = (x, y, on) => `<path class="${on ? 'b' : 'a'}" d="M${x} ${y}h16v22h-16z"/>`;

/** Símbolo do site, com as cores do tema. O ícone da app instalada continua em assets/. */
export const brandMark = () => '<svg class="logotipo" viewBox="0 0 512 512" aria-hidden="true"><path class="a" d="M0 0h512v512H0z"/><path class="b" d="M196 206 432 112v188z"/><path class="c" d="M126 164h70v84h-70zM120 268h82l18 132H102z"/></svg>';
/** Rua com farol. A base assenta no topo da caixa de pesquisa. */
export const heroScene = (cls = 'cena-topo') => wrap(600, 290, `
  <defs><linearGradient id="luz-feixe" gradientUnits="userSpaceOnUse" x1="488" y1="0" x2="-420" y2="0"><stop class="f1" offset="0"/><stop class="f2" offset="1"/></linearGradient></defs><path fill="url(#luz-feixe)" d="M488 62-420-42v268z"/>
  <path class="d" d="M0 290v-38c70-34 130-30 196-10s120 4 190-14 150-20 214 6v56z"/>
  <path class="c" d="M36 178h92v112H36z"/><path class="b" d="m26 180 56-46 56 46z"/>${win(52, 198, 1)}${win(96, 198)}<path class="a" d="M70 242h26v48H70z"/>
  <path class="m" d="M140 146h78v144h-78z"/><path class="c" d="M134 138h90v12h-90z"/>${win(154, 166)}${win(188, 166, 1)}${win(154, 204, 1)}${win(188, 204)}<path class="c" d="M166 246h28v44h-28z"/>
  <path class="c" d="M232 196h118v94H232z"/><path class="b" d="M224 196h134l-10 28H234z"/><path class="a" d="M251 196h18l-3 28h-17zM288 196h18v28h-18zM324 196h17l2 28h-18z"/><path class="a" d="M246 238h54v36h-54zM312 238h26v52h-26z"/><circle class="b" cx="332" cy="266" r="2.5"/>
  <path class="c" d="M464 92h48l16 198h-80z"/><path class="b" d="m460 138 56 0 2 28h-60zM456 200h65l3 30h-71z"/><path class="c" d="M454 82h68v12h-68z"/><path class="b" d="M468 50h40v32h-40z"/><path class="c" d="m460 50 28-26 28 26z"/><path class="a" d="M476 252h24v38h-24z"/>
  <path class="m" d="M388 290v-54h8v54z"/><circle class="m" cx="392" cy="218" r="27"/><path class="m" d="M560 290v-40h8v40z"/><circle class="m" cx="564" cy="236" r="21"/>
  <g class="l"><circle cx="392" cy="276" r="13"/><circle cx="432" cy="276" r="13"/><path d="m392 276 12-24h20l8 24M404 252l12 24h-24M400 246h9M424 252l-3-10h9"/></g>`, cls);

const scenes = {
  casa: `<path class="d" d="M22 130V62l54-40 54 40v68z"/><path class="c" d="M42 74h30v26H42zM88 78h26v52H88z"/><g class="l" transform="scale(1.5)"><path d="M109 87 94 14M125 87 110 14M97 28h16M100 43h16M103 58h16M106 73h16"/></g><path class="b" d="M196 78h30v52h-30z"/><path class="l" d="M200 78c0-22 22-22 22 0"/>`,
  aulas: `<path class="a" d="M20 14h122v82H20z"/><path class="n" d="M36 74 62 34l26 40zM102 36h26M102 50h26M102 64h16"/><path class="b" d="M160 110h64v20h-64z"/><path class="c" d="M166 92h52v18h-52z"/><path class="d" d="M158 74h58v18h-58z"/><path class="b" d="m190 26 6 40h-12z"/><path class="a" d="M66 96h8v34h-8zM92 96h8v34h-8z"/>`,
  tecnologia: `<path class="a" d="M30 20h126v80H30z"/><path class="c" d="M39 29h108v62H39z"/><path class="n2" d="m62 48-13 12 13 12M88 48l13 12-13 12M112 72h24"/><path class="d" d="M80 100h26v18H80z"/><path class="a" d="M62 118h62v12H62z"/><path class="b" d="M176 48h42v82h-42z"/><path class="c" d="M182 58h30v56h-30z"/><circle class="a" cx="197" cy="122" r="3"/>`,
  eventos: `<path class="l" d="M0 14q60 40 120 14t120-8"/><path class="b" d="m24 26 24 4-15 23zM128 28l24-5-9 26z"/><path class="a" d="m76 33 24 0-12 24zM182 20l24-1-11 25z"/><path class="d" d="M52 106h136v24H52z"/><path class="c" d="M74 80h92v26H74z"/><path class="b" d="M74 80h92v9q-8 10-16 0-8 10-15 0-8 10-15 0-8 10-15 0-8 10-16 0-8 10-15 0z"/><path class="a" d="M96 62h5v18h-5zM118 58h5v22h-5zM140 62h5v18h-5z"/>`,
  animais: `<path class="d" d="M0 118h240v12H0z"/><path class="a" d="M52 118V74q0-14 14-14h48l8-28 14 10h18l6 14-10 10h-12v52h-13V92H70v26zM56 66 36 44l6-5 22 20z"/><circle class="c" cx="138" cy="51" r="3"/><path class="b" d="M118 62h22v7h-22z"/><path class="b" d="M178 118V88q0-14 10-18V52l8 8h10l8-8v24q6 8 6 20v22z"/><circle class="a" cx="196" cy="70" r="2.4"/><circle class="a" cx="207" cy="70" r="2.4"/>`,
  mobilidade: `<path class="d" d="M0 118h240v12H0z"/><path class="b" d="M22 46h92v60H22z"/><path class="a" d="M114 62h30l20 24v20h-50z"/><path class="c" d="M122 70h18l13 16h-31z"/><circle class="a" cx="50" cy="108" r="13"/><circle class="c" cx="50" cy="108" r="5"/><circle class="a" cx="138" cy="108" r="13"/><circle class="c" cx="138" cy="108" r="5"/><path class="a" d="M200 40h6v78h-6z"/><path class="b" d="m203 14 22 18-22 18-22-18z"/>`,
};
export const categoryScene = (id) => scenes[id] ? wrap(240, 130, scenes[id], 'cena-cartao') : '';
/** Cena da especialidade; sem cena própria, usa a da categoria. */
export const specialtyScene = (specialty, category) => Object.hasOwn(specialtyScenes, specialty ?? '') ? wrap(240, 130, specialtyScenes[specialty], 'cena-cartao') : categoryScene(category);
/**
 * Cenas para uma galeria: [{ html, alt, caption, group }]. A primeira é o objeto da especialidade, em grande.
 * Sem conjunto próprio, devolve só essa; sem especialidade nem categoria conhecidas, nada.
 * first: qual vem à frente, para prestadores da mesma especialidade não parecerem iguais.
 */
export function sceneSet(specialty, category, name = '', first = 0) {
  const object = specialtyScenes[specialty] ?? scenes[category];
  if (!object) return [];
  const full = (body) => wrap(360, 240, body, 'cena-inteira', ' preserveAspectRatio="xMidYMid slice"');
  const groups = ['O serviço', 'O serviço', 'O serviço', 'Material e local', 'Material e local'];
  const set = [[name || 'Símbolo do serviço', cover(object)], ...(galleryScenes[specialty] ?? [])]
    .map(([caption, body], i, all) => ({ html: full(body), alt: `Ilustração: ${caption}`, caption, group: all.length > 1 ? groups[i] : '' }));
  const [chosen] = set.splice(first % set.length, 1);
  return [chosen, ...set];
}

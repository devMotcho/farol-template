// A galeria da ficha: que imagens mostra e como cada nível fica no endereço e no histórico.
import { announce } from '../core/dom.js';
import { data } from '../core/data.js';
import { to } from '../routes.js';
import { sceneSet } from '../../components/illustration/illustration.js';
import { recall, remember } from '../../components/page-transition/page-transition.js';

const EXAMPLES = 'Ilustrações de exemplo. Não mostram trabalhos deste prestador.';
const scenesOf = (l) => sceneSet(l.specialty, l.category, data.taxonomy.specialties.find((s) => s.id === l.specialty)?.name);
/** As fotografias do prestador ou, sem elas, as ilustrações da especialidade: { images, note }. */
export function imagesOf(l) {
  if (!l.images?.length) return { images: scenesOf(l), note: EXAMPLES };
  return { images: l.images.map((x, i, all) => ({ ...x, alt: x.alt || `${l.name}, imagem ${i + 1} de ${all.length}` })), note: '' };
}
/** Lê o endereço: ?imagens=todas, ?imagem=3, ou os dois. Função pura. */
export function readLevel(query) {
  const p = new URLSearchParams(query), n = Number(p.get('imagem'));
  return { all: p.get('imagens') === 'todas', index: Number.isInteger(n) && n > 0 ? n - 1 : null };
}
/** O contrário de readLevel(). Função pura. */
export const writeLevel = ({ all, index }) => ({ imagens: all ? 'todas' : '', imagem: index === null ? '' : index + 1 });

/** Liga a galeria. follow(query) mostra o nível do endereço; chama-se em cada passo do histórico. */
export function startGallery(gallery, l, query, moved = () => {}) {
  const { images, note } = imagesOf(l);
  let passing = null; // O que passa para a entrada seguinte do histórico, enquanto não se chega lá.
  let leaving = false; // Já se pediu para voltar: um segundo toque não recua duas vezes.
  gallery.note = note;
  if (l.images?.length) gallery.fallback = { images: scenesOf(l), note: EXAMPLES };
  gallery.images = images;
  gallery.level = readLevel(query);
  const replace = (level) => { history.replaceState(history.state, '', to.listing(l.id, writeLevel(level))); gallery.level = level; };
  gallery.addEventListener('galeria', (e) => {
    e.preventDefault();
    const { action, all, index } = e.detail, level = { all, index };
    if (leaving) return;
    if (action === 'abrir') {
      const { pagina, passagem, foco, ...own } = recall();
      passing = { ...own, aberta: true };
      location.hash = to.listing(l.id, writeLevel(level)); // Uma entrada nova: Voltar fecha só este nível.
    } else if (action === 'mudar') replace(level);
    // Aberto a partir de um endereço partilhado, não há nível atrás: sobe-se no mesmo lugar.
    else if (recall().aberta) { leaving = true; history.back(); } else replace(level);
  });
  gallery.follow = (now) => {
    leaving = false;
    if (passing) { remember(passing); passing = null; }
    gallery.level = readLevel(now);
    moved();
  };
}

/** Partilha com o menu do dispositivo; sem ele, copia a ligação. */
export async function share(l) {
  const url = `${location.href.split('#')[0]}${to.listing(l.id)}`;
  if (navigator.share) {
    try { await navigator.share({ title: l.name, url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); announce('Ligação copiada'); }
  catch { announce('Não foi possível copiar. Copie o endereço no navegador.'); }
}

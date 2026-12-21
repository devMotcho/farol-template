import { esc } from '../../js/core/dom.js';
/** O que quer dizer cada nota, de 1 a 5. */
export const WORDS = ['Fraco', 'Insuficiente', 'Razoável', 'Bom', 'Excelente'];
const STAR = 'm12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.1l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z';
const row = (kind) => `<g class="estrelas-${kind}">${[0, 1, 2, 3, 4].map((i) => `<path transform="translate(${i * 24})" d="${STAR}"/>`).join('')}</g>`;
/** 4,6: sempre com uma casa, para se comparar. */
export const decimal = (n) => n.toLocaleString('pt-PT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const countText = (n) => `${n} ${n === 1 ? 'avaliação' : 'avaliações'}`;
/** “4,6 de 5, 18 avaliações” */
export const ratingText = ({ average, count }) => `${decimal(average)} de 5, ${countText(count)}`;
/** Cinco estrelas, cheias até ao valor, com partes. Só desenho: junte sempre o valor em texto. */
export function stars(value) {
  const v = Math.min(5, Math.max(0, Number(value) || 0)), whole = Math.floor(v), part = v - whole;
  // Cada estrela ocupa 18 das 24 unidades: uma parte mede-se dentro do desenho.
  const width = whole * 24 + (part ? 3 + part * 18 : 0);
  return `<svg class="estrelas" viewBox="0 0 120 24" aria-hidden="true">${row('vazias')}${width ? `<svg width="${width.toFixed(1)}" height="24" viewBox="0 0 ${width.toFixed(1)} 24">${row('cheias')}</svg>` : ''}</svg>`;
}
/** Numa linha: uma estrela, a média e quantas são. Sem avaliações, não mostra nada. */
export function rating({ average, count } = {}) {
  if (!count) return '';
  return `<span class="classificacao"><svg class="estrelas estrelas-uma" viewBox="0 0 24 24" aria-hidden="true"><path class="estrelas-cheias" d="${STAR}"/></svg><span class="so-leitor">${ratingText({ average, count })}</span><span aria-hidden="true"><strong>${decimal(average)}</strong> · ${countText(count)}</span></span>`;
}
/** Nota de uma só pessoa: as estrelas e a palavra. */
export const grade = (value) => `<p class="classificacao nota-dada">${stars(value)}<span><span class="so-leitor">${Number(value)} de 5: </span>${WORDS[value - 1] ?? ''}</span></p>`;
/** Escolha de 1 a 5, com botões de rádio. Serve em watchFields(), com type: 'choice'. */
export function ratingInput({ name, label, value = 0, required = true, id = `campo-${name}` }) {
  return `<fieldset class="campo-bloco classificar" data-campo="${esc(name)}" aria-describedby="${esc(id)}-erro"><legend>${esc(label)}${required ? '<span class="obrigatorio" aria-hidden="true">*</span><span class="so-leitor"> (obrigatório)</span>' : ''}</legend>
    <div class="classificar-linha"><div class="classificar-notas">${WORDS.map((word, i) => `<label><input type="radio" name="${esc(name)}" value="${i + 1}"${required ? ' required' : ''}${Number(value) === i + 1 ? ' checked' : ''}><svg class="estrelas estrelas-uma" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg><span class="so-leitor">${i + 1}, ${word}</span></label>`).join('')}</div>
      <p class="classificar-palavra" aria-hidden="true"><span>De Fraco a Excelente</span>${WORDS.map((word) => `<span>${word}</span>`).join('')}</p></div>
    <div class="campo-pe"><p class="erro" id="${esc(id)}-erro"></p></div></fieldset>`;
}

import { esc } from '../../js/core/dom.js';
/** Etiqueta curta e neutra. */
export const tag = (text) => `<span class="etiqueta">${esc(text)}</span>`;
/** Estado do horário, com texto e forma, sem depender só da cor. status: { open, text }, de openStatus(). Sem texto, não mostra nada. */
export const statusTag = ({ open, text }) => text && `<span class="estado${open ? ' aberto' : ''}">${esc(text)}</span>`;

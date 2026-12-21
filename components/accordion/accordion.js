import { esc } from '../../js/core/dom.js';
/** items: [{ q: pergunta, a: resposta }]. */
export const accordion = (items) => items.map((i) => `<details class="acordeao"><summary>${esc(i.q)}</summary><p>${esc(i.a)}</p></details>`).join('');

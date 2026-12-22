import { esc, options } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
const LABELS = { what: 'O que procura?', example: '', where: 'Onde?', anywhere: 'Todo o país', category: 'Categoria', allCategories: 'Todas as categorias', button: 'Procurar' };
/**
 * options: { categories: [{ id, name }], suggest(texto) → [{ label, exact?, value }], flags?: [[nome, texto]], labels? }. suggest pode ser assíncrona.
 * Evento emitido: "procurar", com { q, cat, …, …value } em detail, ou { onde } com o que se escreveu, se não for um sítio conhecido. Quem o usa decide para onde vai.
 */
customElements.define('search-box', class extends HTMLElement {
  set options({ categories = [], suggest = () => [], flags = [], labels }) {
    const t = { ...LABELS, ...labels };
    this.innerHTML = `<form class="caixa" role="search">
      <label class="campo caixa-nome">${esc(t.what)}<input type="search" name="q" placeholder="${esc(t.example)}" enterkeyhint="search"></label>
      <label class="campo caixa-zona">${esc(t.where)}<input name="onde" list="caixa-sitios" placeholder="${esc(t.anywhere)}" autocomplete="off" enterkeyhint="search" maxlength="80"></label><datalist id="caixa-sitios"></datalist>
      <button class="botao caixa-procurar">${icon('pesquisar')}${esc(t.button)}</button>
      <button type="button" class="ligacao caixa-mais" aria-expanded="false" aria-controls="caixa-extra">Mais opções</button>
      <div class="caixa-extra" id="caixa-extra" hidden>
      <label class="campo">${esc(t.category)}<select name="cat">${options(categories, '', t.allCategories)}</select></label>
      ${flags.map(([name, text]) => `<label class="opcao"><input type="checkbox" name="${esc(name)}" value="1">${esc(text)}</label>`).join('')}</div></form>`;
    const form = this.firstChild, { elements } = form, more = this.querySelector('.caixa-mais'), extra = this.querySelector('.caixa-extra'), places = this.querySelector('datalist');
    /** Fechadas, as opções continuam a contar; o número diz que estão ativas. */
    const label = () => {
      const chosen = (elements.cat.value ? 1 : 0) + flags.filter(([n]) => elements[n].checked).length;
      more.textContent = extra.hidden ? `Mais opções${chosen ? ` (${chosen})` : ''}` : 'Menos opções';
    };
    more.onclick = () => { extra.hidden = !extra.hidden; more.setAttribute('aria-expanded', !extra.hidden); label(); };
    /** Sem sugestões, a pesquisa continua a funcionar com o que se escreveu. */
    const find = async (text) => { try { return await suggest(text); } catch (e) { console.warn('Sítios:', e.message); return []; } };
    elements.onde.addEventListener('input', async () => {
      const text = elements.onde.value.trim(), found = text ? await find(text) : [];
      if (text !== elements.onde.value.trim()) return; // Entretanto, escreveu-se mais.
      places.innerHTML = found.map((p) => `<option value="${esc(p.label)}"></option>`).join('');
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const { onde, ...detail } = Object.fromEntries(new FormData(form)), text = onde.trim();
      const place = text && (await find(text)).find((p) => p.exact);
      this.dispatchEvent(new CustomEvent('procurar', { bubbles: true, detail: { ...detail, ...(place ? place.value : text && { onde: text }) } }));
    });
  }
});

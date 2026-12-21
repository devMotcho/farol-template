import { esc, options } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
const LABELS = { what: 'O que procura?', example: '', where: 'Onde?', anywhere: 'Todo o país', town: 'Concelho', anyTown: 'Todos os concelhos', noDistrict: 'Escolha um distrito', category: 'Categoria', allCategories: 'Todas as categorias', button: 'Procurar' };
/**
 * options: { categories: [{ id, name }], districts: [{ id, name, towns: [{ id, name }] }], flags?: [[nome, texto]], labels? }.
 * Evento emitido: "procurar", com { q, distrito, concelho?, cat, … } em detail. Quem o usa decide para onde vai.
 */
customElements.define('search-box', class extends HTMLElement {
  set options({ categories = [], districts = [], flags = [], labels }) {
    const t = { ...LABELS, ...labels };
    this.innerHTML = `<form class="caixa" role="search">
      <label class="campo caixa-nome">${esc(t.what)}<input type="search" name="q" placeholder="${esc(t.example)}" enterkeyhint="search"></label>
      <label class="campo caixa-zona">${esc(t.where)}<select name="distrito">${options(districts, '', t.anywhere)}</select></label>
      <button class="botao caixa-procurar">${icon('pesquisar')}${esc(t.button)}</button>
      <button type="button" class="ligacao caixa-mais" aria-expanded="false" aria-controls="caixa-extra">Mais opções</button>
      <div class="caixa-extra" id="caixa-extra" hidden><label class="campo">${esc(t.town)}<select name="concelho" disabled>${options([], '', t.noDistrict)}</select></label>
      <label class="campo">${esc(t.category)}<select name="cat">${options(categories, '', t.allCategories)}</select></label>
      ${flags.map(([name, text]) => `<label class="opcao"><input type="checkbox" name="${esc(name)}" value="1">${esc(text)}</label>`).join('')}</div></form>`;
    const form = this.firstChild, { elements } = form, more = this.querySelector('.caixa-mais'), extra = this.querySelector('.caixa-extra');
    /** Fechadas, as opções continuam a contar; o número diz que estão ativas. */
    const label = () => {
      const chosen = ['concelho', 'cat'].filter((n) => elements[n].value).length + flags.filter(([n]) => elements[n].checked).length;
      more.textContent = extra.hidden ? `Mais opções${chosen ? ` (${chosen})` : ''}` : 'Menos opções';
    };
    more.onclick = () => { extra.hidden = !extra.hidden; more.setAttribute('aria-expanded', !extra.hidden); label(); };
    elements.distrito.addEventListener('input', () => {
      const d = districts.find((x) => x.id === elements.distrito.value);
      elements.concelho.innerHTML = options(d?.towns ?? [], '', d ? t.anyTown : t.noDistrict);
      elements.concelho.disabled = !d;
      label();
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.dispatchEvent(new CustomEvent('procurar', { bubbles: true, detail: Object.fromEntries(new FormData(form)) }));
    });
  }
});

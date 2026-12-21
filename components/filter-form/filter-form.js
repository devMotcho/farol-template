import { esc, options } from '../../js/core/dom.js';
const EMPTY = { cat: '', distrito: '', concelho: '', modo: '' };
const LABELS = { category: 'Categoria', district: 'Distrito', town: 'Concelho', mode: 'Atendimento', noDistrict: 'Escolha um distrito' };
/**
 * options: { categories: [{ id, name }], districts: [{ id, name, towns: [{ id, name }] }], modes: [{ id, name }], labels? }. Defina-as antes de value.
 * Evento emitido: "filtros", com { cat, distrito, concelho, modo } em detail.
 */
customElements.define('filter-form', class extends HTMLElement {
  options = {};
  set value(f) {
    const { categories = [], districts = [], modes = [], labels } = this.options, t = { ...LABELS, ...labels };
    const district = (id) => districts.find((d) => d.id === id);
    this.innerHTML = `<form class="filtros">
      <label class="campo">${esc(t.category)}<select name="cat">${options(categories, f.cat, 'Todos')}</select></label>
      <label class="campo">${esc(t.district)}<select name="distrito">${options(districts, f.distrito, 'Todos')}</select></label>
      <label class="campo">${esc(t.town)}<select name="concelho"${f.distrito ? '' : ' disabled'}>${options(district(f.distrito)?.towns ?? [], f.concelho, f.distrito ? 'Todos' : t.noDistrict)}</select></label>
      <label class="campo">${esc(t.mode)}<select name="modo">${options(modes, f.modo, 'Qualquer')}</select></label>
      <button type="button" class="ligacao" data-limpar>Limpar filtros</button></form>`;
    const form = this.firstChild;
    // Um campo indisponível não vai no FormData: sem EMPTY, o concelho antigo ficava ligado.
    const emit = (detail) => this.dispatchEvent(new CustomEvent('filtros', { bubbles: true, detail }));
    form.addEventListener('submit', (e) => e.preventDefault());
    // Corre antes de emitir, para não enviar um concelho do distrito anterior.
    form.elements.distrito.addEventListener('input', () => {
      const d = district(form.elements.distrito.value);
      form.elements.concelho.innerHTML = options(d?.towns ?? [], '', d ? 'Todos' : t.noDistrict);
      form.elements.concelho.disabled = !d;
    });
    form.addEventListener('input', () => emit({ ...EMPTY, ...Object.fromEntries(new FormData(form)) }));
    form.querySelector('[data-limpar]').onclick = () => { this.value = {}; this.querySelector('[data-limpar]').focus(); emit({ ...EMPTY }); };
  }
});

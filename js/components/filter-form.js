import { data, district } from '../core/data.js';
import { esc, options } from '../core/dom.js';
const MODES = [{ id: 'presencial', name: 'No local' }, { id: 'domicilio', name: 'Ao domicílio' }, { id: 'online', name: 'Online' }];
/** Evento emitido: "filtros", com o objeto de filtros em detail. */
customElements.define('filter-form', class extends HTMLElement {
  error(text) { this.querySelector('.erro').textContent = text; }
  set value(f) {
    this.innerHTML = `<form class="filtros">
      <label class="campo">Nome ou palavra<input type="search" name="q" value="${esc(f.q)}" placeholder="Ex.: guitarra" enterkeyhint="search"></label>
      <label class="campo">Serviço<select name="cat">${options(data.taxonomy.categories, f.cat, 'Todos')}</select></label>
      <label class="campo">Distrito<select name="distrito">${options(data.taxonomy.districts, f.distrito, 'Todos')}</select></label>
      <label class="campo">Concelho<select name="concelho"${f.distrito ? '' : ' disabled'}>${options(district(f.distrito)?.towns ?? [], f.concelho, f.distrito ? 'Todos' : 'Escolha um distrito')}</select></label>
      <label class="campo">Atendimento<select name="modo">${options(MODES, f.modo, 'Qualquer')}</select></label>
      <label class="opcao"><input type="checkbox" name="aberto" value="1"${f.aberto ? ' checked' : ''}>Aberto agora</label>
      <label class="opcao"><input type="checkbox" name="perto" value="1"${f.perto ? ' checked' : ''}>Perto de mim</label>
      <p class="erro" role="alert"></p><button type="button" class="ligacao" data-limpar>Limpar filtros</button></form>`;
    const form = this.firstChild;
    const emit = () => { this.error(''); this.dispatchEvent(new CustomEvent('filtros', { bubbles: true, detail: Object.fromEntries(new FormData(form)) })); };
    form.addEventListener('submit', (e) => { e.preventDefault(); emit(); });
    // Corre antes de emitir, para não enviar um concelho do distrito anterior.
    form.elements.distrito.addEventListener('input', () => {
      const d = district(form.elements.distrito.value);
      form.elements.concelho.innerHTML = options(d?.towns ?? [], '', d ? 'Todos' : 'Escolha um distrito');
      form.elements.concelho.disabled = !d;
    });
    form.addEventListener('input', emit);
    form.querySelector('[data-limpar]').onclick = () => { this.value = {}; this.querySelector('[data-limpar]').focus(); this.dispatchEvent(new CustomEvent('filtros', { bubbles: true, detail: {} })); };
  }
});

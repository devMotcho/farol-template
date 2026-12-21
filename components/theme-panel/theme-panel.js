import { esc } from '../../js/core/dom.js';
import { closeOnBackdrop, panelHeader } from '../panel/panel.js';
import { segmented } from '../segmented/segmented.js';
const GROUPS = [['mode', 'Modo', [['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']]], ['radius', 'Cantos', [['reto', 'Retos'], ['medio', 'Suaves'], ['redondo', 'Redondos']]], ['text', 'Texto', [['normal', 'Normal'], ['grande', 'Grande'], ['maior', 'Maior']]]];
/**
 * options: { themes: [{ id, name, colors }], prefs, change, reset }.
 * prefs() devolve { theme, mode, radius, text, brandColor }; change(alteração) e reset() são chamadas a cada escolha.
 */
customElements.define('theme-panel', class extends HTMLElement {
  options = null;
  connectedCallback() {
    this.innerHTML = `<dialog class="painel" aria-labelledby="tema-titulo">${panelHeader({ id: 'tema-titulo', title: 'Aparência' })}<form class="painel-corpo" data-desvanecer="y"></form></dialog>`;
    this.dialog = this.querySelector('dialog');
    this.form = this.querySelector('form');
    closeOnBackdrop(this.dialog);
    document.addEventListener('abrir:tema', () => { if (!this.options) return; this.render(); this.dialog.showModal(); });
    this.form.addEventListener('submit', (e) => e.preventDefault());
    this.form.addEventListener('input', (e) => {
      const { name, value } = e.target, { themes, change } = this.options;
      // Escolher um tema repõe a cor original desse tema.
      change(name === 'theme' ? { theme: value, brandColor: '' } : { [name]: value });
      if (name === 'theme') this.form.elements.brandColor.value = themes.find((t) => t.id === value).colors[0];
    });
  }
  render() {
    const { themes, prefs, reset } = this.options, p = prefs();
    const radio = (name, id, label) => `<label><input type="radio" name="${name}" value="${esc(id)}"${p[name] === id ? ' checked' : ''}><span>${label}</span></label>`;
    const brand = p.brandColor || (themes.find((t) => t.id === p.theme) ?? themes[0]).colors[0];
    this.form.innerHTML = `<fieldset class="temas"><legend>Tema</legend>${themes.map((t) => radio('theme', t.id, `<i></i>${esc(t.name)}`)).join('')}</fieldset>
      ${GROUPS.map(([name, legend, options]) => segmented({ name, legend, options, value: p[name] })).join('')}
      <label class="cor">Cor da marca<input type="color" name="brandColor" value="${esc(brand)}"></label><p class="nota">Cores claras são escurecidas para o texto continuar legível.</p>
      <button type="button" class="ligacao">Repor aparência</button>`;
    // Um style="…" no HTML seria bloqueado por uma CSP estrita.
    this.form.querySelectorAll('.temas i').forEach((el, i) => themes[i].colors.forEach((c, n) => el.style.setProperty(`--cor-${n + 1}`, c)));
    this.form.querySelector('.ligacao').onclick = () => { reset(); this.render(); this.form.querySelector('.ligacao').focus(); };
  }
});

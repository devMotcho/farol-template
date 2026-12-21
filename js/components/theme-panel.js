import { THEMES } from '../core/theme.js';
import { store } from '../core/store.js';
import { closeOnBackdrop } from '../core/dom.js';
import { icon } from '../core/icons.js';
const GROUPS = [['mode', 'Modo', [['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']]], ['radius', 'Cantos', [['reto', 'Retos'], ['medio', 'Suaves'], ['redondo', 'Redondos']]], ['text', 'Texto', [['normal', 'Normal'], ['grande', 'Grande'], ['maior', 'Maior']]]];
customElements.define('theme-panel', class extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<dialog class="painel" aria-labelledby="tema-titulo"><header class="painel-topo"><h2 id="tema-titulo">Aparência</h2><button class="botao-icone" data-fechar aria-label="Fechar">${icon('fechar')}</button></header><form class="painel-corpo"></form></dialog>`;
    this.dialog = this.querySelector('dialog');
    this.form = this.querySelector('form');
    closeOnBackdrop(this.dialog);
    document.addEventListener('abrir:tema', () => { this.render(); this.dialog.showModal(); });
    this.form.addEventListener('submit', (e) => e.preventDefault());
    this.form.addEventListener('input', (e) => {
      const { name, value } = e.target;
      // Escolher um tema repõe a cor original desse tema.
      store.setPrefs(name === 'theme' ? { theme: value, brandColor: '' } : { [name]: value });
      if (name === 'theme') this.form.elements.brandColor.value = THEMES.find((t) => t.id === value).colors[0];
    });
  }
  render() {
    const p = store.prefs();
    const radio = (name, id, label) => `<label><input type="radio" name="${name}" value="${id}"${p[name] === id ? ' checked' : ''}><span>${label}</span></label>`;
    const brand = p.brandColor || (THEMES.find((t) => t.id === p.theme) ?? THEMES[0]).colors[0];
    this.form.innerHTML = `<fieldset class="temas"><legend>Tema</legend>${THEMES.map((t) => radio('theme', t.id, `<i style="background:linear-gradient(115deg,${t.colors[0]} 62%,${t.colors[1]} 62%)"></i>${t.name}`)).join('')}</fieldset>
      ${GROUPS.map(([n, l, o]) => `<fieldset class="segmentos"><legend>${l}</legend>${o.map(([id, label]) => radio(n, id, label)).join('')}</fieldset>`).join('')}
      <label class="cor">Cor da marca<input type="color" name="brandColor" value="${brand}"></label><p class="nota">Cores claras são escurecidas para o texto continuar legível.</p>
      <button type="button" class="ligacao">Repor aparência</button>`;
    this.form.querySelector('.ligacao').onclick = () => { store.resetPrefs(); this.render(); this.form.querySelector('.ligacao').focus(); };
  }
});

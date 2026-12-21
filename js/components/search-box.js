import { data, district } from '../core/data.js';
import { options } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { toQuery } from '../core/search.js';
customElements.define('search-box', class extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<form class="caixa">
      <label class="campo caixa-nome">O que procura?<input type="search" name="q" placeholder="Nome ou palavra, ex.: guitarra" enterkeyhint="search"></label>
      <button type="button" class="ligacao caixa-mais" aria-expanded="false">Mais opções</button><div class="caixa-extra"><label class="campo">Serviço<select name="cat">${options(data.taxonomy.categories, '', 'Todos os serviços')}</select></label>
      <label class="campo">Distrito<select name="distrito">${options(data.taxonomy.districts, '', 'Todo o país')}</select></label>
      <label class="campo">Concelho<select name="concelho" disabled>${options([], '', 'Escolha um distrito')}</select></label>
      </div><div class="caixa-fim"><label class="opcao"><input type="checkbox" name="aberto" value="1">Aberto agora</label><label class="opcao"><input type="checkbox" name="perto" value="1">Perto de mim</label><button class="botao">${icon('pesquisar')}Procurar</button></div></form>`;
    const { elements } = this.firstChild;
    this.querySelector('.caixa-mais').onclick = (e) => e.target.setAttribute('aria-expanded', e.target.getAttribute('aria-expanded') === 'false');
    elements.distrito.addEventListener('input', () => {
      const d = district(elements.distrito.value);
      elements.concelho.innerHTML = options(d?.towns ?? [], '', d ? 'Todos os concelhos' : 'Escolha um distrito');
      elements.concelho.disabled = !d;
    });
    this.firstChild.addEventListener('submit', (e) => {
      e.preventDefault();
      location.hash = `#/pesquisar?${toQuery(Object.fromEntries(new FormData(e.target)))}`;
    });
  }
});

import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { countUp } from '../reveal/reveal.js';
// Em ecrã largo há sempre um facto aberto, porque a coluna da direita ficaria vazia.
const wide = globalThis.matchMedia?.('(min-width: 56.26em)');
wide?.addEventListener('change', () => document.querySelectorAll('fact-explorer').forEach((el) => el.sync()));
let count = 0;
/** facts: [{ question, value, unit?, text, action?: { label, href } }]. Use só números que possa comprovar. */
customElements.define('fact-explorer', class extends HTMLElement {
  set facts(facts) {
    const id = `facto-${++count}`;
    this.innerHTML = `<div class="factos">${facts.map((f, i) => `<div class="facto"><h3><button type="button" id="${id}-b${i}" aria-expanded="${i === 0}" aria-controls="${id}-p${i}">${esc(f.question)}<span aria-hidden="true"></span></button></h3><div class="facto-painel" id="${id}-p${i}" role="region" aria-labelledby="${id}-b${i}"${i ? ' hidden' : ''}><p class="facto-valor"><b>${esc(f.value)}</b>${f.unit ? `<span>${esc(f.unit)}</span>` : ''}</p><p>${esc(f.text)}</p>${f.action ? `<a class="ligacao" href="${esc(f.action.href)}">${esc(f.action.label)} ${icon('seta')}</a>` : ''}</div></div>`).join('')}</div>`;
    this.firstElementChild.style.setProperty('--linhas', facts.length); // Um style="…" no HTML seria bloqueado por uma CSP estrita.
    const buttons = [...this.querySelectorAll('button')];
    this.sync();
    this.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const top = b.getBoundingClientRect().top;
      const close = b.getAttribute('aria-expanded') === 'true';
      if (close && wide.matches) return;
      buttons.forEach((x) => {
        const open = x === b && !close;
        x.setAttribute('aria-expanded', open);
        document.getElementById(x.getAttribute('aria-controls')).hidden = !open;
      });
      this.sync();
      if (!close) countUp(document.getElementById(b.getAttribute('aria-controls')).querySelector('b'), facts[buttons.indexOf(b)].value);
      // Fechar um facto acima não faz saltar a pergunta em que se tocou.
      scrollBy({ top: b.getBoundingClientRect().top - top, behavior: 'instant' });
      // Se a resposta ficar cortada, desliza só o necessário.
      if (!close) document.getElementById(b.getAttribute('aria-controls')).scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    };
  }
  /** Diz a leitores de ecrã que o facto aberto não se pode fechar em ecrã largo. */
  sync() {
    this.querySelectorAll('[aria-expanded]').forEach((b) => b.setAttribute('aria-disabled', wide.matches && b.getAttribute('aria-expanded') === 'true'));
  }
});

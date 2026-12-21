import { config } from '../config.js';
import { data, loadData } from '../core/data.js';
import { closeOnBackdrop, esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { getReply } from '../core/assistant-engine.js';
const IDEAS = ['Canalizador em Lisboa', 'Explicações online', 'Falar com o apoio'];
customElements.define('assistant-panel', class extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<dialog class="painel conversa" aria-labelledby="ass-titulo"><header class="painel-topo"><img src="assets/icon.svg" width="42" height="42" alt=""><div><h2 id="ass-titulo">${esc(config.assistant.name)}</h2><p class="nota">Respostas automáticas</p></div><button class="botao-icone" data-fechar aria-label="Fechar">${icon('fechar')}</button></header>
      <div class="mensagens" role="log" aria-live="polite" tabindex="0" aria-label="Conversa"></div><div class="ideias">${IDEAS.map((i) => `<button>${i}</button>`).join('')}</div>
      <form><input name="m" aria-label="Mensagem" placeholder="Que serviço procura?" autocomplete="off" maxlength="300" required><button class="botao" aria-label="Enviar">${icon('seta')}</button></form></dialog>`;
    this.dialog = this.querySelector('dialog');
    this.log = this.querySelector('.mensagens');
    this.add('Diga-me o que precisa e em que zona. Eu preparo a pesquisa.');
    document.addEventListener('abrir:assistente', () => { this.dialog.showModal(); this.querySelector('input').focus(); });
    this.dialog.addEventListener('click', (e) => { if (e.target.closest('.mensagens a')) this.dialog.close(); });
    closeOnBackdrop(this.dialog);
    this.querySelector('.ideias').addEventListener('click', (e) => { if (e.target.matches('button')) this.ask(e.target.textContent); });
    this.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const text = e.target.m.value.trim(); if (text) { e.target.reset(); this.ask(text); } });
  }
  add(text, actions = [], mine = false) {
    const el = document.createElement('div');
    el.className = mine ? 'mensagem minha' : 'mensagem';
    el.innerHTML = `<p>${esc(text)}</p>${actions.map((a) => `<a href="${esc(a.href)}">${esc(a.label)} ${icon('seta')}</a>`).join('')}`;
    this.log.append(el);
    this.log.scrollTop = this.log.scrollHeight;
  }
  async ask(text) {
    this.add(text, [], true);
    try { await loadData(); const r = await getReply(text, data.taxonomy, config.assistant.endpoint); this.add(r.text, r.actions); }
    catch (e) { console.error(e); this.add('Não consegui responder agora. Tente novamente ou fale com o apoio.', [{ label: 'Falar com o apoio', href: '#/apoio' }]); }
  }
});

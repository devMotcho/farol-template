import { icon } from '../../js/core/icons.js';
import { closeOnBackdrop, panelHeader } from '../panel/panel.js';
import { followKeyboard } from './keyboard.js';
import './chat.js';
import './chat-list.js';
/** A conversa em ecrã inteiro. Emite “sair” no botão de voltar; quem a usa decide para onde. Enquanto existe, marca <html data-ecra-inteiro> para as barras da página saírem. */
customElements.define('chat-page', class extends HTMLElement {
  /** Iguais às de <chat-view>. */
  session = null;
  options = {};
  connectedCallback() {
    const { session: chat, options } = this;
    const fresh = `<button type="button" class="chat-nova" data-nova>${icon('nova')}<span>Nova conversa</span></button>`;
    this.innerHTML = `<aside class="chat-lado" aria-label="Conversas">${fresh}</aside>
      <section class="chat-principal"><header class="chat-topo"><button type="button" class="botao-discreto chat-discreto" data-sair aria-label="Voltar">${icon('voltar')}</button><h1 tabindex="-1"></h1>
        <button type="button" class="botao-discreto chat-discreto" data-conversas aria-label="Conversas" aria-haspopup="dialog">${icon('conversas')}</button><button type="button" class="botao-discreto chat-discreto" data-nova aria-label="Nova conversa">${icon('nova')}</button></header></section>
      <dialog class="painel chat-folha" aria-labelledby="chat-folha-titulo">${panelHeader({ id: 'chat-folha-titulo', title: 'Conversas' })}<div class="chat-folha-corpo"></div></dialog>`;
    const sheet = this.querySelector('dialog'), side = this.querySelector('.chat-lado'), list = Object.assign(document.createElement('chat-list'), { session: chat }), view = Object.assign(document.createElement('chat-view'), { session: chat, options });
    side.append(list);
    this.querySelector('.chat-principal').append(view);
    const title = () => { this.querySelector('h1').textContent = chat.current?.title ?? 'Assistente'; };
    document.documentElement.setAttribute('data-ecra-inteiro', '');
    this.leave = [chat.subscribe(({ type }) => { if (type !== 'texto') title(); }), followKeyboard()];
    title();
    closeOnBackdrop(sheet);
    // A mesma lista muda de sítio: não há duas para manter iguais.
    sheet.addEventListener('close', () => side.append(list));
    this.addEventListener('escolhida', () => { if (sheet.open) sheet.close(); });
    this.onclick = (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if ('nova' in button.dataset) { chat.fresh(); view.focusField(); }
      if ('conversas' in button.dataset) { this.querySelector('.chat-folha-corpo').append(list); sheet.showModal(); }
      if ('sair' in button.dataset) this.dispatchEvent(new CustomEvent('sair'));
    };
  }
  disconnectedCallback() { this.leave.forEach((f) => f()); document.documentElement.removeAttribute('data-ecra-inteiro'); }
});

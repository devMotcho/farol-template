import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { followKeyboard } from '../chat/keyboard.js';
import { closeOnBackdrop, panelHeader } from '../panel/panel.js';
import '../chat/chat.js';
/**
 * A conversa num painel, por cima de qualquer página. Só existe enquanto está aberto.
 * setup: { title, session, options, page }. page é o endereço da conversa em ecrã inteiro. Definir uma vez.
 */
customElements.define('assistant-panel', class extends HTMLElement {
  set setup(setup) {
    if (this.dialog) return;
    this.given = setup;
    this.innerHTML = `<dialog class="painel conversa" aria-labelledby="ass-titulo">${panelHeader({ id: 'ass-titulo', title: setup.title, logo: true })}</dialog>`;
    this.dialog = this.querySelector('dialog');
    const extra = document.createElement('div');
    extra.className = 'conversa-acoes';
    extra.innerHTML = `<button type="button" class="botao-discreto chat-discreto" data-nova aria-label="Nova conversa" title="Nova conversa">${icon('nova')}</button><a class="botao-discreto chat-discreto" href="${esc(setup.page)}" aria-label="Abrir em ecrã inteiro" title="Abrir em ecrã inteiro">${icon('ampliar')}</a>`;
    this.querySelector('[data-fechar]').before(extra);
    closeOnBackdrop(this.dialog);
    document.addEventListener('abrir:assistente', () => this.open());
    this.dialog.addEventListener('close', () => { this.leave?.(); this.leave = null; });
    this.dialog.addEventListener('click', (e) => {
      if (e.target.closest('[data-nova]')) { setup.session.fresh(); this.view.focusField(); }
      const link = e.target.closest('a');
      if (!link) return;
      if (link.getAttribute('href') === setup.page) this.view.handOver();
      // Uma ligação para a página atual não muda de página: basta fechar.
      else if (link.hash === location.hash && !link.target) this.dialog.close();
    });
  }
  open() {
    // Na página do assistente já está tudo à vista.
    const page = document.querySelector('chat-page chat-view');
    if (page) { page.focusField(); return page; }
    this.view?.remove(); // Fica até à próxima abertura, para o painel não esvaziar enquanto sai.
    this.view = Object.assign(document.createElement('chat-view'), { session: this.given.session, options: this.given.options });
    this.dialog.append(this.view);
    this.dialog.showModal();
    this.view.reopen();
    this.view.focusField();
    this.leave ??= followKeyboard();
    return this.view;
  }
  /** Abre o painel e faz uma pergunta. */
  ask(text) { return (this.dialog.open ? this.view : this.open()).ask(text); }
});

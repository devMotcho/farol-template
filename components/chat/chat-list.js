import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
/** Lista das conversas guardadas. Emite “escolhida” quando se abre uma ou se começa outra. */
customElements.define('chat-list', class extends HTMLElement {
  /** De createSession(), definida antes de juntar o elemento à página. */
  session = null;
  connectedCallback() {
    this.asking = ''; // Conversa à espera de confirmação para apagar, ou “todas”.
    this.innerHTML = '<div class="chat-lista" data-desvanecer="y"></div><div class="chat-lista-fim"></div>';
    this.leave = this.session.subscribe(({ type }) => { if (type === 'lista' || type === 'conversa') this.draw(); });
    this.onclick = (e) => this.click(e);
    this.draw();
  }
  disconnectedCallback() { this.leave?.(); }
  draw() {
    const all = this.session.list(), today = new Date().toDateString(), current = this.session.current?.id;
    const row = (c) => `<li data-id="${esc(c.id)}">${this.asking === c.id ? this.question('Apagar esta conversa?')
      : `<button type="button" class="chat-abrir" data-fazer="abrir"${c.id === current ? ' aria-current="true"' : ''}>${esc(c.title)}</button><button type="button" class="botao-discreto chat-discreto" data-fazer="pedir" aria-label="Apagar ${esc(c.title)}">${icon('apagar')}</button>`}</li>`;
    const group = (name, list) => (list.length ? `<h2>${name}</h2><ul>${list.map(row).join('')}</ul>` : '');
    this.firstChild.innerHTML = all.length ? group('Hoje', all.filter((c) => new Date(c.at).toDateString() === today)) + group('Anteriores', all.filter((c) => new Date(c.at).toDateString() !== today)) : '<p class="chat-nota">As suas conversas aparecem aqui.</p>';
    this.lastChild.innerHTML = `<p class="chat-nota">${this.session.persisted ? 'Ficam só neste dispositivo, até 20.' : 'O navegador não deixa guardar. As conversas desaparecem ao fechar a página.'}</p>
      ${all.length ? (this.asking === 'todas' ? this.question('Apagar todas?') : '<button type="button" class="chat-texto-botao" data-fazer="pedir">Apagar todas</button>') : ''}`;
  }
  question(text) { return `<div class="chat-confirmar" role="group" aria-label="${text}"><span>${text}</span><button type="button" data-fazer="apagar">Apagar</button><button type="button" data-fazer="cancelar">Cancelar</button></div>`; }
  click(e) {
    const what = e.target.closest('[data-fazer]')?.dataset.fazer, id = e.target.closest('[data-id]')?.dataset.id;
    if (!what) return;
    if (what === 'abrir') { this.asking = ''; this.session.select(id); this.dispatchEvent(new CustomEvent('escolhida', { bubbles: true })); return; }
    const back = this.asking;
    this.asking = what === 'pedir' ? id ?? 'todas' : '';
    if (what === 'apagar') back === 'todas' ? this.session.removeAll() : this.session.remove(back);
    this.draw();
    // O foco acompanha a pergunta e volta ao sítio de onde veio.
    const row = back && back !== 'todas' ? this.querySelector(`[data-id="${CSS.escape(back)}"] [data-fazer=pedir]`) : null;
    (what === 'pedir' ? this.querySelector('[data-fazer=cancelar]') : row ?? this.querySelector('.chat-abrir') ?? this.lastChild.querySelector('button'))?.focus();
  }
});

import { plainText } from '../../js/core/chat-markdown.js';
import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { createScroller } from './scroller.js';
import { createWriter } from './writer.js';
const WAIT = 300; // Só depois deste tempo se mostra que está a responder.
const LONG = 320; // Uma pergunta maior do que isto abre recolhida.
const quiet = (action, ico, label, more = '') => `<button type="button" class="botao-discreto chat-discreto" data-acao="${action}" aria-label="${label}" title="${label}"${more}>${icon(ico)}</button>`;
const LIGHTHOUSE = `<svg class="chat-farol" viewBox="0 0 320 112" aria-hidden="true"><defs><linearGradient id="chat-feixe"><stop offset="0" stop-color="var(--luz)"/><stop offset=".96" stop-color="var(--luz)" stop-opacity="0"/></linearGradient></defs>
  <path d="M42 31 320 0v78L42 41z" fill="url(#chat-feixe)"/><path d="M20 24 31 14l11 10z" fill="var(--acao)"/><path d="M22 27h18v17H22z" fill="var(--luz)"/><path d="M17 47h28v5H17zM21 55h20l6 53H15z" fill="var(--acao)"/><path d="m19.6 69 22.8 0 1.5 13H18z" fill="var(--fundo)"/></svg>`;
const mouse = () => matchMedia('(pointer: fine)').matches;

customElements.define('chat-view', class extends HTMLElement {
  /** Conversa a mostrar, de createSession(). Obrigatória, e definida antes de juntar o elemento à página, tal como options. */
  session = null;
  /** { greeting, intro, suggestions: [{ text, icon }], note, help: { label, href } } */
  options = {};
  connectedCallback() {
    const { greeting = 'Como posso ajudar?', intro = '', suggestions = [], note = '' } = this.options;
    this.innerHTML = `<div class="chat-zona" data-desvanecer="y" role="log" aria-live="off" aria-label="Conversa" tabindex="0"><div class="chat-fio"></div>
        <div class="chat-vazio">${LIGHTHOUSE}<h2>${esc(greeting)}</h2>${intro ? `<p>${esc(intro)}</p>` : ''}<ul>${suggestions.map((s) => `<li><button type="button" data-sugestao>${icon(s.icon)}<span>${esc(s.text)}</span></button></li>`).join('')}</ul></div></div>
      <div class="chat-saltos" role="group" aria-label="Saltar na conversa">${quiet('previous', 'cima', 'Pergunta anterior')}${quiet('next', 'baixo', 'Pergunta seguinte')}<button type="button" class="chat-fim" data-acao="fim">Ir para o fim${icon('baixo')}</button></div>
      <form class="chat-escrever"><div class="chat-a-editar" hidden><span>A editar a última pergunta</span><button type="button" data-acao="cancelar">Cancelar</button></div>
        <div class="chat-campo"><textarea rows="1" data-desvanecer="y" aria-label="Mensagem" placeholder="Escreva a sua pergunta" enterkeyhint="${mouse() ? 'send' : 'enter'}"></textarea><button type="button" class="botao chat-enviar" data-acao="enviar"></button></div>
        <p class="chat-limite" role="status"></p>
        ${note ? `<p class="chat-nota">${esc(note)}</p>` : ''}</form>
      <p class="so-leitor" role="status"></p>`;
    const $ = (s) => this.querySelector(s);
    Object.assign(this, { zone: $('.chat-zona'), thread: $('.chat-fio'), field: $('textarea'), sendButton: $('.chat-enviar'), status: $('.so-leitor[role=status]'), turns: new Map(), live: null, editing: false });
    this.scroller = createScroller(this.zone, (j) => this.showJumps(j));
    this.field.value = this.session.draft;
    this.leave = this.session.subscribe((e) => this.on(e));
    if (!this.wired) this.wire();
    this.sync();
    this.reopen(this.session.place);
    this.session.place = null;
    this.fit();
  }
  disconnectedCallback() {
    this.leave?.();
    this.scroller?.leave();
    clearTimeout(this.waiting);
    cancelAnimationFrame(this.frame);
    this.live = null;
  }
  wire() {
    this.wired = true;
    this.addEventListener('click', (e) => this.click(e));
    this.addEventListener('submit', (e) => e.preventDefault());
    this.addEventListener('input', () => { if (!this.editing) this.session.draft = this.field.value; this.fit(); this.showSend(); });
    this.addEventListener('keydown', (e) => {
      if (e.target !== this.field || e.isComposing || e.keyCode === 229) return; // 229: composição, em navegadores antigos.
      if (e.key === 'Enter' && !e.shiftKey && mouse()) { e.preventDefault(); this.submit(); }
      if (e.key === 'ArrowUp' && !this.field.value && !this.editing && this.session.lastQuestion && !this.session.busy) { e.preventDefault(); this.edit(); }
      if (e.key === 'Escape' && this.editing) { e.preventDefault(); this.stopEditing(); }
    });
  }
  focusField() { this.field.focus({ preventScroll: true }); }
  /** Envia uma pergunta, como se tivesse sido escrita. */
  ask(text) { return this.session.send(text); }
  /** Guarda o ponto de leitura, para a página continuar onde o painel ia. */
  handOver() { this.session.place = this.scroller.place(); }

  on({ type, text, answer }) {
    if (type === 'texto') this.live?.writer.push(text, performance.now());
    if (type === 'pergunta') { this.sync(); this.scroller.pin(this.thread.lastElementChild); this.say('A responder'); }
    if (type === 'conversa') { this.stopEditing(); this.live = null; this.turns.clear(); this.thread.replaceChildren(); this.sync(); this.reopen(); }
    if (type === 'fim' && this.live) {
      this.live.writer.end(performance.now());
      if (answer.status === 'parada') { this.live.writer.flush(); this.finish(); }
    }
    this.showSend();
  }
  reopen(place) {
    // A barra de deslize ocupa lugar dos dois lados: o campo recua o mesmo, para tudo alinhar.
    this.style.setProperty('--chat-barra', `${(this.zone.offsetWidth - this.zone.clientWidth) / 2}px`);
    const last = this.thread.lastElementChild;
    if (place && last) this.scroller.restore(place); else if (last) this.scroller.pin(last, { instant: true }); else this.scroller.tell();
  }
  /** Põe no ecrã as trocas que faltam e retira as que já não existem. As outras não são tocadas. */
  sync() {
    const messages = this.session.current?.messages ?? [], pairs = [];
    for (const m of messages) if (m.role === 'user') pairs.push({ question: m }); else if (pairs.length) pairs.at(-1).answer = m;
    this.toggleAttribute('data-vazio', !pairs.length);
    for (const [id, turn] of this.turns) if (!pairs.some((p) => p.question.id === id)) { turn.el.remove(); this.turns.delete(id); }
    pairs.forEach(({ question, answer }, i) => {
      const turn = this.turns.get(question.id) ?? this.addTurn(question), isLast = i === pairs.length - 1;
      if (answer && turn.answer !== answer) this.addAnswer(turn, answer);
      if (turn.isLast !== isLast) { turn.isLast = isLast; if (turn !== this.live?.turn) this.showEnd(turn); }
    });
    this.showSend();
  }
  addTurn(question) {
    const el = document.createElement('section'), long = question.text.length > LONG || question.text.split('\n').length > 6;
    el.className = 'chat-turno';
    el.innerHTML = `<div class="chat-pergunta">${quiet('editar', 'editar', 'Editar pergunta')}<div class="chat-balao"><h3${long ? ' class="chat-recolhida"' : ''}><span class="so-leitor">A sua pergunta: </span>${esc(question.text)}</h3>${long ? '<button type="button" data-acao="abrir" aria-expanded="false">Mostrar tudo</button>' : ''}</div></div>`;
    this.thread.append(el);
    const turn = { el, answer: null, isLast: null };
    this.turns.set(question.id, turn);
    return turn;
  }
  addAnswer(turn, answer) {
    turn.el.querySelector('.chat-resposta')?.remove();
    const box = document.createElement('div');
    box.className = 'chat-resposta';
    box.innerHTML = '<p class="chat-espera" aria-hidden="true" hidden><i></i></p><div class="chat-texto"></div><div class="chat-depois"></div>';
    turn.el.append(box);
    turn.answer = answer;
    const writer = createWriter(box.querySelector('.chat-texto'));
    writer.load(answer.text);
    if (answer.status !== 'a-responder') { writer.end(); writer.flush(); this.showEnd(turn); return; }
    box.setAttribute('aria-busy', 'true');
    this.live = { writer, turn };
    clearTimeout(this.waiting);
    if (!answer.text) this.waiting = setTimeout(() => { box.querySelector('.chat-espera').hidden = !!box.querySelector('.chat-texto').firstChild; }, WAIT);
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame((now) => this.write(now));
  }
  write(now) {
    if (!this.live) return;
    const { writer, turn } = this.live, more = writer.tick(now), wait = turn.el.querySelector('.chat-espera');
    if (!wait.hidden && turn.el.querySelector('.chat-texto').firstChild) wait.hidden = true;
    if (more) this.frame = requestAnimationFrame((t) => this.write(t)); else this.finish();
    this.scroller.grew();
  }
  finish() {
    const { turn } = this.live;
    this.live = null;
    clearTimeout(this.waiting);
    turn.el.querySelector('.chat-espera').hidden = true;
    turn.el.querySelector('.chat-resposta').removeAttribute('aria-busy');
    this.showEnd(turn, true);
    this.say({ completa: 'Resposta completa', parada: 'Resposta interrompida' }[turn.answer.status] ?? turn.answer.error);
    this.showSend();
    this.scroller.grew();
  }
  /** O que aparece depois do texto: ligações, ações discretas e sugestões. */
  showEnd({ el, answer, isLast }, enter = false) {
    const box = el.querySelector('.chat-depois');
    if (!box || !answer) return;
    const { help } = this.options, failed = answer.status === 'falhou', rate = (v, ico, label) => quiet('opiniao', ico, label, ` data-valor="${v}" aria-pressed="${answer.rating === v}"`);
    box.classList.toggle('chat-entra', enter);
    box.innerHTML = `${answer.actions.length ? `<p class="chat-ligacoes">${answer.actions.map((a) => `<a href="${esc(a.href)}">${esc(a.label)}${icon('seta')}</a>`).join('')}</p>` : ''}
      ${answer.status === 'parada' ? '<p class="chat-aviso">Resposta interrompida.</p>' : ''}
      ${failed ? `<p class="chat-aviso chat-falhou">${esc(answer.error)}</p>` : ''}
      ${failed && isLast ? `<p class="chat-ligacoes"><button type="button" data-acao="repetir">Tentar de novo</button>${help ? `<a href="${esc(help.href)}">${esc(help.label)}</a>` : ''}</p>` : ''}
      ${answer.text ? `<div class="chat-acoes" role="group" aria-label="Ações da resposta">${quiet('copiar', 'copiar', 'Copiar resposta')}${isLast && !failed ? quiet('repetir', 'repetir', 'Gerar de novo') : ''}${failed ? '' : rate('util', 'util', 'Resposta útil') + rate('inutil', 'inutil', 'Resposta não útil')}</div>` : ''}
      ${isLast && answer.status === 'completa' && answer.suggestions.length ? `<ul class="chat-sugestoes" aria-label="Sugestões">${answer.suggestions.map((s) => `<li><button type="button" data-sugestao>${esc(s)}</button></li>`).join('')}</ul>` : ''}`;
  }
  showJumps({ previous, next, more, following }) {
    const set = (action, on) => this.querySelector(`[data-acao=${action}]`).setAttribute('aria-disabled', !on);
    set('previous', previous >= 0);
    set('next', next >= 0);
    this.toggleAttribute('data-saltos', previous >= 0 || next >= 0 || more);
    this.querySelector('.chat-fim').hidden = !more || following;
  }
  showSend() {
    const { busy } = this.session, label = busy ? 'Parar resposta' : 'Enviar';
    if (this.sendButton.getAttribute('aria-label') !== label) {
      this.sendButton.setAttribute('aria-label', label);
      this.sendButton.innerHTML = icon(busy ? 'parar' : 'enviar');
      this.changed = performance.now();
    }
    // O texto a mais não é cortado: diz-se quanto falta retirar.
    const { longest = Infinity } = this.session, extra = this.field.value.trim().length - longest, limit = this.querySelector('.chat-limite');
    const text = extra > 0 ? `Mensagem demasiado longa. Retire ${extra} ${extra === 1 ? 'carácter' : 'caracteres'}.` : '';
    if (limit.textContent !== text) limit.textContent = text;
    this.sendButton.setAttribute('aria-disabled', !busy && (!this.field.value.trim() || extra > 0));
    this.toggleAttribute('data-ocupado', busy || !!this.live);
  }
  /** O campo cresce com o texto. O máximo está no CSS. */
  fit() {
    if (CSS.supports('field-sizing', 'content')) return;
    this.field.style.height = 'auto';
    this.field.style.height = `${this.field.scrollHeight + 2}px`;
  }
  say(text) { this.status.textContent = ''; setTimeout(() => { this.status.textContent = text; }, 60); }
  put(text) { this.field.value = text; this.fit(); this.showSend(); }

  submit() {
    const text = this.field.value, wasEditing = this.editing;
    if (this.session.busy || !text.trim() || text.trim().length > (this.session.longest ?? Infinity)) return;
    if (wasEditing) this.stopEditing(); else { this.put(''); this.session.draft = ''; }
    if (wasEditing) this.session.editLast(text); else this.session.send(text);
  }
  edit() {
    this.editing = true;
    this.querySelector('.chat-a-editar').hidden = false;
    this.put(this.session.lastQuestion.text);
    this.focusField();
    this.field.setSelectionRange(this.field.value.length, this.field.value.length);
  }
  stopEditing() {
    if (!this.editing) return;
    this.editing = false;
    this.querySelector('.chat-a-editar').hidden = true;
    this.put(this.session.draft); // Volta o que se estava a escrever antes.
  }
  async copy(button, answer) {
    const text = plainText(answer.text);
    try { await navigator.clipboard.writeText(text); }
    catch {
      const area = Object.assign(document.createElement('textarea'), { value: text, className: 'so-leitor' });
      this.append(area);
      area.select();
      const done = document.execCommand('copy');
      area.remove();
      button.focus({ preventScroll: true });
      if (!done) return this.say('Não foi possível copiar');
    }
    button.innerHTML = icon('certo');
    this.say('Resposta copiada');
    setTimeout(() => { button.innerHTML = icon('copiar'); }, 1600);
  }
  click(e) {
    const button = e.target.closest('button');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const turn = [...this.turns.values()].find((t) => t.el.contains(button)), { acao } = button.dataset;
    if ('sugestao' in button.dataset) this.ask(button.textContent.trim());
    else if (acao === 'enviar') {
      if (!this.session.busy) this.submit();
      else if (performance.now() - this.changed > 400) this.session.stop(); // Um toque duplo em Enviar não pode parar logo a resposta.
    }
    else if (acao === 'previous' || acao === 'next') this.scroller.jump(acao);
    else if (acao === 'fim') { this.scroller.toEnd(); this.zone.focus({ preventScroll: true }); }
    else if (acao === 'editar') this.edit();
    else if (acao === 'cancelar') { this.stopEditing(); this.focusField(); }
    else if (acao === 'repetir') this.session.again();
    else if (acao === 'copiar') this.copy(button, turn.answer);
    else if (acao === 'opiniao') {
      this.session.rate(turn.answer.id, button.dataset.valor);
      button.parentElement.querySelectorAll('[data-valor]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.valor === turn.answer.rating));
    }
    else if (acao === 'abrir') { const open = !button.previousElementSibling.classList.toggle('chat-recolhida'); button.setAttribute('aria-expanded', open); button.textContent = open ? 'Mostrar menos' : 'Mostrar tudo'; }
    // Se o botão usado desapareceu, o foco fica na conversa em vez de se perder.
    if (!button.isConnected) this.zone.focus({ preventScroll: true });
  }
});

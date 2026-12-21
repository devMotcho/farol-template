import { exactDate, relativeDate, toDate } from '../../js/core/dates.js';
import { esc } from '../../js/core/dom.js';
import { icon } from '../../js/core/icons.js';
import { emptyState } from '../empty-state/empty-state.js';
import { field, requiredNote, watchFields } from '../field/field.js';
const PAGE = 5; // Quantas entradas se veem de cada vez.
const WAIT = 300; // Só depois deste tempo se mostra que está a carregar, como na conversa.
const LONG = 320; // Um texto maior do que isto abre recolhido.
/** Textos para um fio de comentários. Outro uso, como avaliações ou perguntas, passa os seus em options.texts. */
export const TEXTS = {
  list: 'Comentários', write: 'Escrever comentário', resume: 'Continuar comentário', change: 'Editar comentário', publish: 'Publicar comentário',
  label: 'O seu comentário', example: 'Ex.: Foi fácil combinar a hora', mine: 'O seu comentário', removed: 'Comentário apagado.', published: 'Comentário publicado',
  emptyTitle: 'Ainda não há comentários', emptyText: 'Seja a primeira pessoa a escrever.', loading: 'A carregar comentários…', failed: 'Não foi possível carregar os comentários', more: 'Mostrar mais comentários',
  owner: 'Resposta do prestador',
};
const ORDERS = [['recentes', 'Mais recentes'], ['uteis', 'Mais úteis']];
const quiet = (action, ico, label, { text = '', pressed } = {}) => `<button type="button" class="botao-discreto${text ? ' com-texto' : ''}" data-acao="${action}"${text ? '' : ` aria-label="${esc(label)}" title="${esc(label.split(':')[0])}"`}${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${icon(ico)}${text ? `<span>${esc(text)}</span><span class="so-leitor">: ${esc(label)}</span>` : ''}</button>`;
let threads = 0;

customElements.define('comment-thread', class extends HTMLElement {
  /** Lista a mostrar, de createThread(). Obrigatória, e definida antes de juntar o elemento à página, tal como options. */
  session = null;
  /** { texts, name, fields: [{ spec, draw(valor) }], badge(entrada), textRequired, verified, help: { label, href } }, tudo opcional. */
  options = {};
  connectedCallback() {
    Object.assign(this, { number: ++threads, t: { ...TEXTS, ...this.options.texts }, order: 'recentes', limit: PAGE, rows: new Map(), gone: new Map(), open: new Set(), exact: new Set(), notes: new Map(), asking: '', form: null, only: null, rank: null, shownState: null });
    this.innerHTML = `<div class="comentarios-topo"><button type="button" class="botao botao-contorno" data-acao="escrever"></button><div class="comentarios-novo"></div>
        <label class="comentarios-ordem"><span>Ordenar</span><select>${ORDERS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label></div>
      <p class="comentarios-filtro" hidden><span></span> <button type="button" class="ligacao" data-acao="todas">Ver todas</button></p>
      <div class="comentarios-estado"></div><ul class="comentarios-lista" aria-label="${esc(this.t.list)}"></ul>
      <div class="comentarios-fim"><button type="button" class="botao botao-contorno" data-acao="mais"></button><button type="button" class="comentarios-inicio" data-acao="inicio">Ir para o início${icon('cima')}</button></div>
      <p class="so-leitor" role="status"></p>`;
    const $ = (s) => this.querySelector(s);
    Object.assign(this, { list: $('.comentarios-lista'), status: $('.so-leitor[role=status]'), writeButton: $('[data-acao=escrever]'), stateBox: $('.comentarios-estado') });
    this.leave = this.session.subscribe(() => this.sync());
    if (!this.wired) this.wire();
    this.sync();
  }
  disconnectedCallback() { this.leave?.(); clearTimeout(this.waiting); }
  wire() {
    this.wired = true;
    this.addEventListener('click', (e) => this.click(e));
    this.addEventListener('submit', (e) => { e.preventDefault(); this.submit(); });
    this.addEventListener('change', (e) => { if (e.target.closest('.comentarios-ordem')) { this.order = e.target.value; this.rank = null; this.gone.clear(); this.limit = PAGE; this.sync(); this.say(`Ordenado por ${e.target.selectedOptions[0].text.toLowerCase()}`); } });
    this.addEventListener('input', (e) => { if (this.form?.el.contains(e.target)) { this.keepDraft(); this.fit(e.target); } });
    this.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing && this.form?.el.contains(e.target)) { e.preventDefault(); this.closeForm(); } });
  }
  /** Mostra só algumas entradas: { keep(entrada), text, clear() }, ou null para todas. */
  set filter(value) {
    this.only = value;
    this.rank = null;
    this.limit = PAGE;
    this.gone.clear();
    this.sync();
    this.say(value ? value.text : 'A mostrar todas');
  }
  get filter() { return this.only; }
  say(text) { this.status.textContent = ''; clearTimeout(this.saying); this.saying = setTimeout(() => { this.status.textContent = text; }, 60); }

  // Desenhar. Só muda o que é diferente: o que se está a escrever ou a ler não salta.
  sync() {
    const { session, t } = this, ready = session.state === 'pronto', mine = session.mine, all = ready ? session.list({ order: this.order, keep: this.only?.keep }) : [];
    // Marcar como útil não pode fazer saltar o que se está a ler: a ordem só muda quando se pede.
    if (all.length && !this.rank) this.rank = new Map(all.map((e, i) => [e.id, i]));
    all.sort((a, b) => (this.rank.get(a.id) ?? -1) - (this.rank.get(b.id) ?? -1));
    this.writeButton.textContent = mine ? t.change : session.draft('novo') ? t.resume : t.write;
    this.writeButton.hidden = !ready || (this.form && ['novo', `e:${mine?.id}`].includes(this.form.key));
    this.querySelector('.comentarios-ordem').hidden = !ready || session.count < 2;
    const line = this.querySelector('.comentarios-filtro');
    line.hidden = !this.only;
    if (this.only) line.firstElementChild.textContent = this.only.text;
    this.showState(ready && !session.count && !this.gone.size);
    // O aviso de que algo foi apagado fica no lugar onde estava.
    const shown = all.slice(0, this.limit);
    for (const [id, g] of this.gone) if (!g.parent) shown.splice(Math.min(g.index, shown.length), 0, { id, gone: true });
    const ids = new Set(shown.map((e) => e.id));
    // Um formulário aberto numa entrada que desapareceu: o rascunho já está guardado.
    if (this.form && !['novo', ''].includes(this.form.root) && !ids.has(this.form.root)) this.form = null;
    for (const [id, li] of this.rows) if (!ids.has(id)) { li.remove(); this.rows.delete(id); }
    shown.forEach((e, i) => {
      let li = this.rows.get(e.id);
      if (!li) {
        li = document.createElement('li');
        li.innerHTML = '<div class="comentario-corpo"></div><div class="comentario-vaga"></div>';
        this.rows.set(e.id, li);
      }
      const html = e.gone ? this.goneHtml(e.id) : this.threadHtml(e);
      if (li.html !== html) this.fill(li, html);
      if (this.list.children[i] !== li) this.list.insertBefore(li, this.list.children[i] ?? null);
    });
    const more = this.querySelector('[data-acao=mais]'), left = all.length - this.limit;
    more.hidden = left <= 0;
    more.textContent = t.more;
    this.querySelector('[data-acao=inicio]').hidden = all.length <= PAGE || this.limit <= PAGE;
  }
  /** Troca o conteúdo de uma entrada e devolve o foco ao mesmo botão. */
  fill(li, html) {
    const body = li.firstElementChild, on = body.contains(document.activeElement) ? document.activeElement : null, id = on?.closest('[data-entrada]')?.dataset.entrada, action = on?.dataset.acao;
    body.innerHTML = li.html = html;
    if (!on) return;
    const box = body.querySelector(`[data-entrada="${CSS.escape(id ?? '')}"]`) ?? body;
    (box.querySelector(action ? `[data-acao="${action}"]` : 'h3,h4') ?? box.querySelector('h3,h4,button'))?.focus({ preventScroll: true });
  }
  showState(empty) {
    const { state, error } = this.session, { t } = this, now = state === 'pronto' ? empty ? 'vazia' : '' : state;
    if (this.shownState === now) return;
    this.shownState = now;
    clearTimeout(this.waiting);
    this.stateBox.innerHTML = '';
    if (now === 'vazia') this.stateBox.innerHTML = emptyState({ title: t.emptyTitle, text: t.emptyText });
    if (now === 'falhou') { this.stateBox.innerHTML = `<p class="comentarios-falha">${esc(t.failed)}. ${esc(error)}</p><button type="button" class="ligacao" data-acao="carregar">Tentar de novo</button>`; this.say(t.failed); }
    if (now === 'a-carregar') this.waiting = setTimeout(() => { this.stateBox.innerHTML = `<p class="nota">${esc(t.loading)}</p>`; this.say(t.loading); }, WAIT);
  }
  goneHtml(id) { return `<div class="comentario-apagado" data-entrada="${esc(id)}"><p>${esc(this.gone.get(id).text)}</p><button type="button" class="ligacao" data-acao="anular">Anular</button></div>`; }
  threadHtml(e) {
    const replies = [...e.replies];
    for (const [id, g] of this.gone) if (g.parent === e.id) replies.splice(Math.min(g.index, replies.length), 0, { id, gone: true });
    return this.entryHtml(e) + (replies.length ? `<ul class="comentario-respostas" aria-label="Respostas a ${esc(e.name)}">${replies.map((r) => `<li>${r.gone ? this.goneHtml(r.id) : this.entryHtml(r)}</li>`).join('')}</ul>` : '');
  }
  entryHtml(e) {
    const { t, session, options } = this, long = e.text.length > LONG || e.text.split('\n').length > 6, open = this.open.has(e.id), h = e.parent ? 'h4' : 'h3', when = relativeDate(e.at), day = exactDate(e.at), note = this.notes.get(e.id);
    const whose = e.parent ? 'a resposta' : 'o texto', of = `${whose} de ${e.name}`, editing = this.form?.key === `e:${e.id}`;
    const about = [
      e.owner && `<strong>${esc(t.owner)}</strong>`, e.own && `<span>${e.parent ? 'A sua resposta' : esc(t.mine)}</span>`,
      when && `<button type="button" class="comentario-data" data-acao="data" title="${esc(day)}"><time datetime="${toDate(e.at).toISOString().slice(0, 10)}">${esc(this.exact.has(e.id) ? day : when)}</time><span class="so-leitor">, ${esc(this.exact.has(e.id) ? when : day)}</span></button>`,
      e.edited && '<span>Editado</span>', e.sending && '<span>A publicar…</span>', e.own && session.local && `<span>${session.persisted ? 'Só neste dispositivo' : 'Só até fechar a página'}</span>`,
      e.verified && options.verified && `<span>${esc(options.verified)}</span>`,
    ].filter(Boolean).join('');
    const reply = !e.parent && (!e.own || e.replies.length) ? quiet('responder', 'responder', `${of}`, { text: 'Responder' }) : '';
    const actions = e.sending ? '' : e.own ? `${e.useful ? `<span class="comentario-uteis">${icon('util')}${e.useful}<span class="so-leitor"> ${e.useful === 1 ? 'pessoa achou útil' : 'pessoas acharam útil'}</span></span>` : ''}${reply}${quiet('editar', 'editar', 'Editar')}${quiet('apagar', 'apagar', 'Apagar')}`
      : `${quiet('util', 'util', of, { text: `Útil${e.useful ? ` (${e.useful})` : ''}`, pressed: e.marked })}${reply}${e.reported ? '' : quiet('denunciar', 'denunciar', `Denunciar: ${of}`)}`;
    const reported = !e.reported ? '' : `<p class="comentario-aviso">${session.local ? 'Denúncia registada só neste dispositivo; ainda não foi enviada.' : 'Denúncia enviada. Vamos rever este texto.'}${session.local && options.help ? ` <a href="${esc(options.help.href)}">${esc(options.help.label)}</a>` : ''}</p>`;
    return `<article class="comentario${e.own ? ' comentario-meu' : ''}${e.owner ? ' comentario-dono' : ''}" data-entrada="${esc(e.id)}"${editing ? ' hidden' : ''}>
      <div class="comentario-quem"><${h} tabindex="-1">${esc(e.name)}</${h}><p class="comentario-sobre">${about}</p></div>${options.badge?.(e) ?? ''}
      ${e.text ? `<p class="comentario-texto${long && !open ? ' comentario-recolhido' : ''}">${esc(e.text)}</p>${long ? `<button type="button" class="comentario-abrir" data-acao="abrir" aria-expanded="${open}">${open ? 'Mostrar menos' : 'Mostrar mais'}<span class="so-leitor"> d${of}</span></button>` : ''}` : ''}
      ${note ? `<p class="comentario-aviso erro">${esc(note)}</p>` : ''}${reported}
      ${this.asking === e.id ? `<div class="comentario-confirmar" role="group" aria-label="Denunciar ${esc(of)}?"><span>Denunciar este texto?</span><button type="button" class="ligacao" data-acao="confirmar">Denunciar</button><button type="button" class="ligacao" data-acao="desistir">Cancelar</button></div>` : actions ? `<div class="comentario-acoes" role="group" aria-label="Ações: ${esc(of)}">${actions}</div>` : ''}</article>`;
  }

  // Escrever. Um formulário aberto de cada vez; o que se escreveu fica em rascunho.
  /** Abre o formulário: sem argumentos, para uma entrada nova ou para mudar a da própria pessoa. */
  write() {
    const { mine } = this.session;
    if (mine && this.only && !this.only.keep(mine)) this.only.clear();
    return mine ? this.openForm({ key: `e:${mine.id}`, edit: mine }) : this.openForm({ key: 'novo' });
  }
  openForm({ key, edit = null, parent = '', error = '' }) {
    if (this.form?.key === key && !error) return this.form.el.querySelector('input,textarea').focus();
    if (this.form) this.closeForm({ focus: false });
    const { session, options, t, number } = this, answer = !!(parent || edit?.parent), extra = answer ? [] : options.fields ?? [];
    const old = { texto: edit?.text ?? '', nome: edit?.name ?? options.name?.() ?? '', ...Object.fromEntries(extra.map((f) => [f.spec.name, edit?.[f.spec.name] ?? ''])), ...session.draft(key) };
    const id = (name) => `comentario-${number}-${name}`;
    const specs = [...extra.map((f) => ({ ...f.spec, id: id(f.spec.name) })),
      { name: 'texto', id: id('texto'), type: 'textarea', rows: answer ? 2 : 3, max: session.longest, required: answer || options.textRequired !== false, label: answer ? 'A sua resposta' : t.label, placeholder: answer ? 'Ex.: Comigo também correu assim' : t.example, hint: 'Não inclua telefones, moradas nem outros dados pessoais.' },
      { name: 'nome', id: id('nome'), label: 'Nome a mostrar', required: true, max: 60, autocomplete: 'nickname', placeholder: 'Ex.: Ana S.' }];
    const el = document.createElement('form'), root = edit?.parent || parent || edit?.id || 'novo';
    el.className = 'comentario-form';
    el.noValidate = true;
    el.innerHTML = `${error ? `<p class="erro" tabindex="-1" data-falha>${esc(error)} O texto não se perdeu.</p>` : ''}${requiredNote()}${extra.map((f) => f.draw(old[f.spec.name], id(f.spec.name))).join('')}${specs.slice(extra.length).map((s) => field({ ...s, value: old[s.name] })).join('')}
      <div class="comentario-enviar"><button class="botao botao-contorno">${edit ? 'Guardar alterações' : answer ? 'Publicar resposta' : esc(t.publish)}</button><button type="button" class="ligacao" data-acao="cancelar">Cancelar</button>${session.local ? '<p class="nota">Fica só neste dispositivo.</p>' : ''}</div>`;
    (root === 'novo' ? this.querySelector('.comentarios-novo') : this.rows.get(root)?.lastElementChild)?.append(el);
    if (!el.isConnected) return;
    this.form = { key, edit, parent, root, el, watched: watchFields(el, specs) };
    this.sync();
    this.fit(el.querySelector('textarea'));
    const first = el.querySelector('[data-falha]') ?? el.querySelector('input:checked') ?? el.querySelector('input,textarea');
    first.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest' });
  }
  keepDraft() { this.session.saveDraft(this.form.key, this.form.watched.values()); }
  /** Fecha. O rascunho de um texto novo fica guardado; ao editar, volta o que estava publicado. */
  closeForm({ focus = true } = {}) {
    if (!this.form) return;
    const { key, edit, parent, el, watched } = this.form, v = watched.values();
    if (edit && focus) this.session.saveDraft(key, null);
    else if (!edit && !v.texto && !(this.options.fields ?? []).some((f) => v[f.spec.name])) this.session.saveDraft(key, null);
    this.form = null;
    el.remove();
    this.sync();
    if (focus) ((edit ? this.at(edit.id, '[data-acao=editar]') : parent ? this.at(parent, '[data-acao=responder]') : null) ?? this.writeButton).focus({ preventScroll: true });
  }
  at(id, selector = 'h3,h4') { return this.querySelector(`[data-entrada="${CSS.escape(id)}"] :is(${selector})`); }
  async submit() {
    if (!this.form) return;
    const { key, edit, parent, el, watched } = this.form, wrong = watched.check(), { session, t } = this;
    if (wrong) return wrong.focus();
    const { texto, nome, ...rest } = watched.values(), values = { ...rest, text: texto, name: nome };
    this.keepDraft();
    this.form = null;
    el.remove();
    // Se outro separador apagou o que se estava a editar, publica-se de novo: o texto não se perde.
    const still = edit && session.find(edit.id), { id, done } = still ? { id: edit.id, done: session.edit(edit.id, values, key) } : session.add({ ...values, parent: edit?.parent || parent }, key);
    const entry = session.find(id);
    if (this.only && entry && !entry.parent && !this.only.keep(entry)) this.only.clear();
    this.sync();
    const title = this.at(id);
    title?.focus({ preventScroll: true });
    title?.scrollIntoView({ block: 'nearest' });
    const { ok, error } = await done;
    if (!this.isConnected) return;
    if (ok) this.say(edit ? 'Alterações guardadas' : `${edit?.parent || parent ? 'Resposta publicada' : t.published}${session.local ? ', só neste dispositivo' : ''}`);
    // Se entretanto a pessoa está a escrever noutro formulário, esse não se fecha.
    else if (this.form) { this.say(error); this.sync(); }
    else { this.sync(); this.openForm({ key, edit: still ? edit : null, parent: edit?.parent || parent, error }); }
  }
  /** O campo cresce com o texto. O máximo está no CSS. */
  fit(area) {
    if (area?.localName !== 'textarea' || CSS.supports('field-sizing', 'content')) return;
    area.style.height = 'auto';
    area.style.height = `${area.scrollHeight + 2}px`;
  }

  async remove(id) {
    const { session, t } = this, e = session.find(id), siblings = e.parent ? session.list().find((x) => x.id === e.parent).replies : session.list({ order: this.order, keep: this.only?.keep });
    this.gone.set(id, { index: siblings.findIndex((x) => x.id === id), parent: e.parent, text: e.parent ? 'Resposta apagada.' : t.removed });
    const run = session.remove(id);
    this.sync();
    this.at(id, '[data-acao=anular]')?.focus({ preventScroll: true });
    this.say(this.gone.get(id).text);
    const { ok, error } = await run;
    if (ok || !this.isConnected) return;
    this.gone.delete(id);
    this.fail(id, error);
  }
  async restore(id) {
    this.gone.delete(id);
    const run = this.session.restore(id);
    this.sync();
    this.at(id)?.focus({ preventScroll: true });
    const { ok, error } = await run;
    if (ok) this.say('Voltou a ficar publicado'); else if (error) this.say(error);
  }
  /** Diz junto da entrada que uma mudança não ficou guardada. */
  fail(id, error) {
    if (!error || !this.isConnected) return;
    this.notes.set(id, error);
    this.sync();
    this.say(error);
  }
  async click(e) {
    const button = e.target.closest('[data-acao]'), id = button?.closest('[data-entrada]')?.dataset.entrada, { session } = this;
    if (!button) return;
    const act = button.dataset.acao, flip = (set) => { if (!set.delete(id)) set.add(id); this.sync(); };
    if (id && this.notes.delete(id)) this.sync();
    if (act === 'escrever') this.write();
    else if (act === 'cancelar') this.closeForm();
    else if (act === 'editar') this.openForm({ key: `e:${id}`, edit: session.find(id) });
    else if (act === 'responder') this.openForm({ key: `r:${id}`, parent: id });
    else if (act === 'apagar') this.remove(id);
    else if (act === 'anular') this.restore(id);
    else if (act === 'abrir') flip(this.open);
    else if (act === 'data') flip(this.exact);
    else if (act === 'util') { const { ok, error } = await session.mark(id); if (!ok) this.fail(id, error); }
    else if (act === 'denunciar') { this.asking = id; this.sync(); this.at(id, '[data-acao=desistir]')?.focus(); }
    else if (act === 'desistir') { this.asking = ''; this.sync(); this.at(id, '[data-acao=denunciar]')?.focus(); }
    else if (act === 'confirmar') { this.asking = ''; const { ok, error } = await session.report(id); if (ok) this.say(session.local ? 'Denúncia registada só neste dispositivo' : 'Denúncia enviada'); else this.fail(id, error); }
    else if (act === 'carregar') session.load();
    else if (act === 'todas') { this.only?.clear(); this.writeButton.focus({ preventScroll: true }); }
    else if (act === 'mais') { const next = this.limit + [...this.gone.values()].filter((g) => !g.parent).length; this.limit += PAGE; this.sync(); this.list.children[next]?.querySelector('h3')?.focus({ preventScroll: true }); }
    else if (act === 'inicio') { this.scrollIntoView({ block: 'start' }); (this.writeButton.hidden ? this.list.querySelector('h3') : this.writeButton)?.focus({ preventScroll: true }); }
  }
});

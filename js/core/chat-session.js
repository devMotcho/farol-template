// Uma só conversa, partilhada pelo painel e pela página. Sem DOM: quem mostra subscreve e desenha.
import { config } from '../config.js';
import { isInternal, to } from '../routes.js';
import { ReplyError } from './chat-stream.js';
import { streamReply } from './assistant-engine.js';
import { store } from './store.js';
export const LONGEST = 2000; // Tamanho máximo de uma pergunta.
let made = 0;
const newId = () => `${Date.now().toString(36)}-${(made++).toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const title = (text) => (text.length > 60 ? `${text.slice(0, 57).trimEnd()}…` : text);
/** Mesmo formato que store.js, só em memória. Para testes e exemplos. */
export function memoryStore() {
  let list = '[]', draft = '';
  return { conversations: () => JSON.parse(list), saveConversations(v) { list = JSON.stringify(v.slice(0, 20)); return true; }, draft: () => draft, saveDraft(v) { draft = v; return true; } };
}
const texts = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
/** Aceita só o que tem o formato certo. Uma resposta que ficou a meio, por exemplo ao recarregar, pode repetir-se. */
function tidy(list) {
  return (Array.isArray(list) ? list : []).filter((c) => c && c.id && Array.isArray(c.messages)).map((c) => ({
    id: String(c.id), title: String(c.title ?? ''), at: Number(c.at) || 0,
    messages: c.messages.filter((m) => m && m.id && typeof m.text === 'string').map((m) => (m.role === 'user' ? { id: m.id, role: 'user', text: m.text } : {
      id: m.id, role: 'assistant', text: m.text, attempt: Number(m.attempt) || 0, rating: m.rating ?? '',
      actions: Array.isArray(m.actions) ? m.actions.filter((a) => a?.label && isInternal(a.href)) : [], suggestions: texts(m.suggestions),
      status: m.status === 'a-responder' ? 'falhou' : m.status, error: m.status === 'a-responder' ? 'A resposta ficou a meio.' : m.error ?? '',
    })),
  })).filter((c) => c.messages.length);
}
/**
 * saved: ver memoryStore() · reply(pergunta, { history, attempt, signal }): gerador de { text }, { action } e { suggestion }.
 * Avisa quem subscreve com { type }:
 *   pergunta (nova troca) · texto (chegou { text }) · fim (acabou { answer }) · conversa (mudou a conversa) · lista (mudou a lista).
 */
export function createSession({ saved, reply }) {
  const listeners = new Set(), runs = new Map(); // Respostas a chegar, por conversa.
  let current = null, persisted = true, backup = [], backupDraft = '';
  const tell = (type, more) => listeners.forEach((fn) => fn({ type, ...more }));
  const attempt = (fn, fallback) => { try { return fn(); } catch { persisted = false; return fallback; } };
  const list = () => attempt(() => tidy(saved.conversations()), backup).sort((a, b) => b.at - a.at);
  const write = (all) => { backup = all; persisted = attempt(() => saved.saveConversations(all), false); tell('lista'); };
  /** Grava só esta conversa e respeita as outras, que podem ter mudado noutro separador. */
  const keep = (conversation, touch = true) => {
    if (touch) conversation.at = Math.max(Date.now(), (list()[0]?.at ?? 0) + 1);
    write([structuredClone(conversation), ...list().filter((c) => c.id !== conversation.id)].sort((a, b) => b.at - a.at).slice(0, 20));
  };
  const latest = () => current?.messages.at(-1);
  async function run(conversation, number = 0) {
    const question = conversation.messages.at(-1), control = new AbortController();
    const history = conversation.messages.slice(0, -1).filter((m) => m.text).map(({ role, text }) => ({ role, text }));
    const answer = { id: newId(), role: 'assistant', text: '', actions: [], suggestions: [], status: 'a-responder', error: '', rating: '', attempt: number };
    const own = { conversation, control, dropped: false };
    conversation.messages.push(answer);
    runs.set(conversation.id, own);
    keep(conversation);
    tell('pergunta');
    try {
      for await (const part of reply(question.text, { history, attempt: number, signal: control.signal })) {
        if (control.signal.aborted) break;
        if (part.action) answer.actions.push(part.action);
        if (part.suggestion) answer.suggestions.push(part.suggestion);
        if (part.text) { answer.text += part.text; if (conversation === current) tell('texto', { text: part.text }); }
      }
      answer.status = 'completa';
      if (!control.signal.aborted && !answer.text.trim()) throw new ReplyError('servidor');
    } catch (e) {
      answer.status = 'falhou';
      if (!control.signal.aborted) {
        if (!(e instanceof ReplyError)) console.error(e);
        answer.error = e instanceof ReplyError ? e.message : new ReplyError('servidor').message;
      }
    }
    if (control.signal.aborted) answer.status = 'parada';
    runs.delete(conversation.id);
    if (own.dropped) return;
    keep(conversation, false);
    if (conversation === current) tell('fim', { answer });
  }
  return {
    longest: LONGEST,
    place: null, // Ponto de leitura deixado pelo painel, para a página continuar aí.
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    list,
    get current() { return current; },
    /** Há uma resposta a chegar a esta conversa. */
    get busy() { return runs.has(current?.id); },
    /** false quando o navegador não deixa guardar: a conversa só dura até fechar a página. */
    get persisted() { return persisted; },
    get draft() { return attempt(() => saved.draft(), backupDraft); },
    set draft(text) { backupDraft = text; attempt(() => saved.saveDraft(text)); },
    get lastQuestion() { return current?.messages.findLast((m) => m.role === 'user'); },
    send(value) {
      const text = String(value).trim();
      if (!text || text.length > LONGEST || this.busy) return false;
      current ??= { id: newId(), title: title(text), at: 0, messages: [] };
      current.messages.push({ id: newId(), role: 'user', text });
      run(current);
      return true;
    },
    stop() { runs.get(current?.id)?.control.abort(); },
    /** Gera outra resposta à última pergunta. Serve também para tentar de novo. */
    again() {
      if (this.busy || latest()?.role !== 'assistant') return false;
      const { attempt: n } = current.messages.pop();
      run(current, n + 1);
      return true;
    },
    /** Muda a última pergunta e volta a responder. */
    editLast(value) {
      const text = String(value).trim(), at = current?.messages.findLastIndex((m) => m.role === 'user') ?? -1;
      if (!text || text.length > LONGEST || this.busy || at < 0) return false;
      current.messages.splice(at);
      if (!at) current.title = title(text);
      return this.send(text);
    },
    rate(id, value) {
      const m = current?.messages.find((x) => x.id === id);
      if (!m) return;
      m.rating = m.rating === value ? '' : value;
      keep(current, false);
    },
    fresh() { current = null; tell('conversa'); },
    select(id) {
      const found = runs.get(id)?.conversation ?? list().find((c) => c.id === id);
      if (found && id !== current?.id) { current = found; tell('conversa'); }
      return !!found;
    },
    remove(id) {
      const own = runs.get(id);
      if (own) { own.dropped = true; own.control.abort(); }
      write(list().filter((c) => c.id !== id));
      if (current?.id === id) this.fresh();
    },
    removeAll() {
      runs.forEach((own) => { own.dropped = true; own.control.abort(); });
      write([]);
      this.fresh();
    },
    /** Grava o que já chegou, por exemplo quando a página vai fechar. */
    keepAll() { runs.forEach(({ conversation }) => keep(conversation, false)); },
  };
}
/** A conversa do site. */
export const chat = createSession({ saved: store, reply: streamReply });
/** O que as duas formas da conversa mostram, para passar a <chat-view> e <chat-page>. */
export const chatOptions = () => {
  const { greeting, intro, suggestions } = config.assistant;
  return { greeting, intro, suggestions, note: 'Respostas automáticas. Confirme preços e horários.', help: { label: 'Falar com o apoio', href: to.support() } };
};
globalThis.addEventListener?.('pagehide', () => chat.keepAll());

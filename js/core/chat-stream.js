// Lê a resposta de um servidor, em text/event-stream ou JSON. Sem DOM. O formato está em docs/CHAT.md.
import { isInternal } from './links.js';
export const IDLE = 15000; // Tempo máximo sem chegar nada, em milissegundos.
const MESSAGES = {
  tempo: 'A resposta está a demorar demasiado.',
  ligacao: 'A ligação caiu a meio da resposta.',
  servidor: 'Não consegui responder agora.',
};
/** kind: tempo, ligacao ou servidor. A mensagem pode mostrar-se à pessoa. */
export class ReplyError extends Error {
  constructor(kind, message) { super(message || MESSAGES[kind]); this.name = 'ReplyError'; this.kind = kind; }
}
/** Junta pedaços de texto, cortados em qualquer sítio, e entrega eventos completos: { event, data }. */
export function sseParser(emit) {
  let buffer = '', name = '', data = [];
  const line = (text) => {
    if (!text) {
      if (name || data.length) emit({ event: name || 'message', data: data.join('\n') });
      name = '';
      data = [];
      return;
    }
    const [, field, value = ''] = /^([^:]*)(?:: ?(.*))?$/s.exec(text);
    if (field === 'event') name = value;
    else if (field === 'data') data.push(value); // O resto, como comentários e id, não nos interessa.
  };
  return {
    push(chunk) {
      // Um \r no fim pode ser metade de um \r\n: espera pelo pedaço seguinte.
      const lines = (buffer + chunk).split(/\r\n|\n|\r(?!$)/);
      buffer = lines.pop();
      lines.forEach(line);
    },
    /** Entrega o que ficou sem a linha vazia final. */
    end() { line(buffer.replace(/\r$/, '')); buffer = ''; line(''); },
  };
}
const parse = (data) => { try { return JSON.parse(data) ?? {}; } catch { return {}; } };
/** Traduz um evento. Um evento desconhecido ou estragado é ignorado, para o servidor poder evoluir. */
function partOf({ event, data }) {
  const d = parse(data);
  if (event === 'texto' && typeof d.text === 'string' && d.text) return { text: d.text };
  if (event === 'acao' && d.label && isInternal(d.href)) return { action: { label: String(d.label), href: String(d.href) } };
  if (event === 'sugestao' && d.text) return { suggestion: String(d.text) };
  if (event === 'erro') throw new ReplyError('servidor', typeof d.message === 'string' ? d.message : '');
  return null;
}
async function* fromJson(response, within) {
  const d = (await within(response.json())) ?? {}, list = (v) => (Array.isArray(v) ? v : []);
  if (d.text) yield { text: String(d.text) };
  for (const a of list(d.actions)) if (a?.label && isInternal(a.href)) yield { action: { label: String(a.label), href: String(a.href) } };
  for (const s of list(d.suggestions)) yield { suggestion: String(s) };
}
async function* fromEvents(response, within) {
  const reader = response.body.getReader(), decoder = new TextDecoder(), events = [];
  const sse = sseParser((e) => events.push(e));
  try {
    for (;;) {
      const { done, value } = await within(reader.read());
      if (done) { sse.push(decoder.decode()); sse.end(); } else sse.push(decoder.decode(value, { stream: true }));
      for (const e of events.splice(0)) {
        if (e.event === 'fim') return;
        const part = partOf(e);
        if (part) yield part;
      }
      if (done) throw new ReplyError('ligacao'); // Acabou sem “fim”: falta texto.
    }
  } finally { reader.cancel().catch(() => {}); }
}
/**
 * Entrega a resposta aos poucos: { text }, { action } ou { suggestion }.
 * open(signal) devolve a Response. Ao fim de `idle` sem novidades, desiste. signal interrompe logo.
 */
export async function* readReply(open, { signal, idle = IDLE } = {}) {
  const control = new AbortController();
  const stop = () => control.abort(signal.reason);
  if (signal?.aborted) stop(); else signal?.addEventListener('abort', stop, { once: true });
  const aborted = new Promise((_, fail) => {
    const give = () => fail(control.signal.reason);
    if (control.signal.aborted) give(); else control.signal.addEventListener('abort', give, { once: true });
  });
  aborted.catch(() => {});
  const within = async (promise) => {
    const timer = setTimeout(() => control.abort(new ReplyError('tempo')), idle);
    try { return await Promise.race([aborted, promise]); }
    catch (e) {
      if (control.signal.aborted) throw control.signal.reason;
      throw e instanceof ReplyError ? e : new ReplyError(e instanceof SyntaxError ? 'servidor' : 'ligacao');
    } finally { clearTimeout(timer); }
  };
  try {
    const response = await within(open(control.signal));
    if (!response.ok) throw new ReplyError('servidor');
    const events = /event-stream/i.test(response.headers.get('Content-Type') ?? '');
    yield* (events ? fromEvents : fromJson)(response, within);
  } finally { signal?.removeEventListener('abort', stop); control.abort(); }
}

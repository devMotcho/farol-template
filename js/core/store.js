import { config } from '../config.js';
const PREFIX = `${config.id}:`;
// Só guarda aqui o que o navegador recusou gravar; desaparece ao fechar a página.
const memory = new Map();
const events = new EventTarget();
function read(key, fallback) {
  if (memory.has(key)) return memory.get(key);
  try { return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback; } catch { return fallback; }
}
function write(key, value) {
  let persisted = true;
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); memory.delete(key); }
  catch { persisted = false; memory.set(key, value); }
  events.dispatchEvent(new CustomEvent(key, { detail: value }));
  return persisted;
}
// Mudou noutro separador do navegador: avisa este também.
globalThis.addEventListener?.('storage', (e) => {
  if (!e.key?.startsWith(PREFIX)) return;
  const key = e.key.slice(PREFIX.length);
  if (!memory.has(key)) events.dispatchEvent(new CustomEvent(key, { detail: read(key, key === 'saved' ? [] : {}) }));
});
export const store = {
  /** Segue uma lista. Devolve a função que deixa de a seguir. */
  on(key, fn) { const run = (e) => fn(e.detail); events.addEventListener(key, run); return () => events.removeEventListener(key, run); },
  saved: () => read('saved', []),
  toggleSaved(id) {
    const now = this.saved(), active = !now.includes(id);
    const persisted = write('saved', active ? [...now, id] : now.filter((x) => x !== id));
    return { active, persisted };
  },
  prefs: () => ({ ...config.defaults, ...read('prefs', {}) }),
  setPrefs(patch) { return write('prefs', { ...this.prefs(), ...patch }); },
  resetPrefs() { return write('prefs', {}); },
  requests: () => read('requests', []),
  addRequest(r) { return write('requests', [r, ...this.requests()]); },
  // Assistente: no máximo 20 conversas, da mais recente para a mais antiga, e o texto por enviar.
  conversations: () => read('conversations', []),
  saveConversations: (list) => write('conversations', list.slice(0, 20)),
  draft: () => String(read('draft', '')),
  saveDraft: (text) => write('draft', text),
  // Avaliações e perguntas escritas aqui, por lista, e os textos por publicar.
  threads: () => read('threads', {}),
  thread: (id) => read('threads', {})[id] ?? {},
  saveThread: (id, value) => write('threads', { ...read('threads', {}), [id]: value }),
  threadDraft: (id) => read('thread-drafts', {})[id] ?? null,
  saveThreadDraft(id, value) { const { [id]: old, ...rest } = read('thread-drafts', {}); return write('thread-drafts', value ? { ...rest, [id]: value } : rest); },
};

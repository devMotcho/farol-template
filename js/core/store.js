import { config } from '../config.js';
const PREFIX = 'farol:';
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
export const store = {
  on: (key, fn) => events.addEventListener(key, (e) => fn(e.detail)),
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
};

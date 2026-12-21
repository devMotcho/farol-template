// Uma lista de avaliações ou de comentários. Sem DOM, sem dados e sem configuração: quem mostra subscreve e desenha.
// Igual para o que fica só no dispositivo e para o que vem de um servidor.
export const LONGEST = 600; // Tamanho máximo de um texto.
export const LONGEST_NAME = 60;
let made = 0;
const newId = () => `${Date.now().toString(36)}-${(made++).toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const chars = (t) => [...t].length;
const text = (v) => (['string', 'number'].includes(typeof v) ? String(v).replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim() : '');
const array = (v) => (Array.isArray(v) ? v : []);
const FAILS = {
  rede: 'Não foi possível ligar. Verifique a ligação e tente de novo.',
  tempo: 'O serviço demorou demasiado a responder. Tente de novo.',
  servidor: 'O serviço não aceitou o pedido. Tente de novo.',
};
export class RemoteError extends Error { constructor(kind) { super(FAILS[kind] ?? FAILS.servidor); this.kind = kind; } }
/** Guarda só em memória. Para testes e exemplos. Tem o formato que a sessão espera de saved. */
export function memoryThread() {
  let kept = '{}', drafts = {};
  const fns = new Set();
  return { read: () => JSON.parse(kept), write(v) { kept = JSON.stringify(v); fns.forEach((f) => f()); return true; }, watch(f) { fns.add(f); return () => fns.delete(f); }, draft: (k) => drafts[k] ?? null, saveDraft(k, v) { if (v) drafts[k] = v; else delete drafts[k]; } };
}
/** Aceita só o que tem o formato certo. Uma resposta a uma resposta passa para a conversa principal: há um só nível. */
export function normalizeEntries(list, { rated = false } = {}) {
  const raw = new Map(), seen = new Map();
  for (const x of array(list)) { const id = text(x?.id); if (id && !raw.has(id)) raw.set(id, x); }
  const main = (id) => { for (let i = 0; i < 20 && raw.has(id); i++) { const up = text(raw.get(id).parent); if (!up) return id; id = up; } return ''; };
  const grade = (x) => (Number.isInteger(x.rating) && x.rating >= 1 && x.rating <= 5 ? x.rating : 0);
  const valid = (x, needsGrade) => text(x.name) && (needsGrade ? grade(x) : text(x.text));
  for (const [id, x] of raw) {
    const parent = text(x.parent) ? main(id) : '', needs = rated && !parent;
    if (text(x.parent) && (!parent || !valid(raw.get(parent), rated))) continue; // Sem a conversa principal, não há onde a mostrar.
    if (!valid(x, needs)) continue;
    seen.set(id, {
      id, parent, name: text(x.name), text: text(x.text), rating: needs ? grade(x) : 0, at: text(x.at), edited: text(x.edited),
      owner: x.owner === true, own: x.own === true, verified: x.verified === true, useful: Math.max(0, Math.floor(Number(x.useful)) || 0), marked: x.marked === true, reported: x.reported === true, sending: false,
    });
  }
  return [...seen.values()];
}
/** Média com uma casa, a partir de quantas há de 1 a 5. Só dá 5,0 ou 1,0 se todas forem 5 ou 1. */
export function average(levels) {
  const n = levels.reduce((a, b) => a + b, 0);
  if (!n) return null;
  const exact = levels.reduce((sum, many, i) => sum + many * (i + 1), 0) / n, round = Math.round(exact * 10) / 10;
  return round === 5 && exact < 5 ? 4.9 : round === 1 && exact > 1 ? 1.1 : round;
}
export const summaryOf = (levels) => ({ count: levels.reduce((a, b) => a + b, 0), average: average(levels), levels });
/** { count, average, levels }, calculado só das avaliações. As respostas não contam. */
export function summarize(entries) {
  const levels = [0, 0, 0, 0, 0];
  for (const e of entries) if (!e.parent && e.rating) levels[e.rating - 1]++;
  return summaryOf(levels);
}
const WEIGHT = 5; // Quantas avaliações médias se juntam a cada prestador antes de comparar.
/** Para ordenar. Com poucas avaliações, a média aproxima-se da média geral do site: um só 5 não passa à frente de muitos 4,8. */
export function trustScore(levels, mean) {
  const n = levels.reduce((a, b) => a + b, 0);
  return n ? (levels.reduce((sum, many, i) => sum + many * (i + 1), 0) + WEIGHT * mean) / (n + WEIGHT) : 0;
}
const time = (e) => +new Date(e.at) || 0;
/** Ordens possíveis. O que a própria pessoa escreveu vem sempre primeiro. */
const SORT = { recentes: (a, b) => time(b) - time(a), uteis: (a, b) => b.useful - a.useful || time(b) - time(a) };
/**
 * items: o que vem com a página · saved: ver memoryThread() · remote: servidor, ver reviews-remote.js. Com remote, items e saved só servem para os rascunhos.
 * rated: cada entrada tem nota · single: uma entrada por pessoa; escrever outra vez muda a primeira.
 * Avisa quem subscreve, sem argumentos, sempre que a lista ou o estado mudam.
 */
export function createThread({ items = [], saved = memoryThread(), remote = null, rated = false, single = rated, longest = LONGEST } = {}) {
  const listeners = new Set(), removed = new Map(), marking = new Map();
  const base = normalizeEntries(items, { rated }).map((e) => ({ ...e, own: false }));
  let entries = [], state = remote ? 'a-carregar' : 'pronto', error = '', persisted = true, memory = null, unwatch = null;
  const tell = () => listeners.forEach((fn) => fn());
  const attempt = (fn, fallback) => { try { return fn(); } catch { persisted = false; return fallback; } };

  // Só neste dispositivo: junta o que vem com a página ao que a pessoa escreveu.
  const kept = () => { const v = memory ?? attempt(() => saved.read(), {}) ?? {}; return { own: array(v.own), useful: array(v.useful), reported: array(v.reported) }; };
  const compose = () => {
    if (remote) return;
    const { own, useful, reported } = kept();
    const mine = own.filter((e) => e && typeof e === 'object').map((e) => ({ ...e, own: true, owner: false, verified: false, useful: 0, marked: false }));
    entries = normalizeEntries([...base, ...mine], { rated }).map((e) => (e.own ? e : { ...e, marked: useful.includes(e.id), useful: e.useful + useful.includes(e.id), reported: reported.includes(e.id) }));
  };
  /** Lê sempre o que está guardado antes de mudar: outro separador pode ter escrito entretanto. */
  const keep = (change) => {
    const next = change(kept());
    persisted = attempt(() => saved.write(next) !== false, false);
    memory = persisted ? null : next;
    compose();
    tell();
  };
  compose();

  const find = (id) => entries.find((e) => e.id === id);
  const put = (id, patch) => { entries = entries.map((e) => (e.id === id ? { ...e, ...patch } : e)); tell(); };
  const serverId = (id) => find(id)?.remoteId ?? id;
  const clean = ({ name, text: body, rating }, parent) => {
    const v = { name: text(name), text: text(body), rating: rated && !parent ? Number(rating) || 0 : 0 };
    const wrong = !v.name || chars(v.name) > LONGEST_NAME || chars(v.text) > longest || (rated && !parent ? !(v.rating >= 1 && v.rating <= 5) : !v.text);
    return wrong ? null : v;
  };
  const REFUSED = { ok: false, error: 'Confirme os campos e tente de novo.' };
  /** Envia e, se falhar, desfaz só esta mudança. */
  const send = async (call, undo) => {
    try { return { ok: true, value: await call() }; }
    catch (e) {
      if (!(e instanceof RemoteError)) console.error(e);
      undo();
      return { ok: false, error: e instanceof RemoteError ? e.message : FAILS.servidor };
    }
  };
  const session = {
    longest, rated, single,
    /** Sem servidor: o que se escreve fica só neste dispositivo. */
    local: !remote,
    /** false quando o navegador não deixa guardar. */
    get persisted() { return persisted; },
    /** pronto, a-carregar ou falhou; neste caso, error diz porquê. */
    get state() { return state; },
    get error() { return error; },
    subscribe(fn) {
      if (!listeners.size && !remote) { unwatch = saved.watch?.(() => { compose(); tell(); }); compose(); }
      listeners.add(fn);
      return () => { listeners.delete(fn); if (!listeners.size) { unwatch?.(); unwatch = null; } };
    },
    async load() {
      if (!remote) return;
      state = 'a-carregar'; error = '';
      tell();
      try { entries = normalizeEntries(await remote.load(), { rated }); state = 'pronto'; }
      catch (e) { if (!(e instanceof RemoteError)) console.error(e); state = 'falhou'; error = e instanceof RemoteError ? e.message : FAILS.servidor; }
      tell();
    },
    find,
    /** Entradas principais, cada uma com replies. keep: função que escolhe as que ficam. */
    list({ order = 'recentes', keep: only = () => true } = {}) {
      return entries.filter((e) => !e.parent && only(e)).sort((a, b) => b.own - a.own || (SORT[order] ?? SORT.recentes)(a, b))
        .map((e) => ({ ...e, replies: entries.filter((r) => r.parent === e.id).sort((a, b) => time(a) - time(b)) }));
    },
    get count() { return entries.filter((e) => !e.parent).length; },
    get summary() { return summarize(entries); },
    /** O que a própria pessoa publicou, quando só pode haver um. */
    get mine() { return single ? entries.find((e) => e.own && !e.parent) : undefined; },
    draft: (key) => attempt(() => saved.draft(key), null) ?? null,
    saveDraft(key, values) { attempt(() => saved.saveDraft(key, values && { ...values, key: values.key ?? session.draft(key)?.key ?? newId() })); },

    /** Publica. Aparece logo; done diz como acabou: { ok, error? }. draftKey: rascunho a apagar quando ficar publicado. */
    add(values, draftKey) {
      const above = values.parent ? find(values.parent) : null, parent = above ? above.parent || above.id : '';
      if (values.parent && !above) return { id: '', done: Promise.resolve({ ok: false, error: 'O texto a que responde já não existe.' }) };
      if (!parent && session.mine) { const { id } = session.mine; return { id, done: session.edit(id, values, draftKey) }; }
      const v = clean(values, parent);
      if (!v) return { id: '', done: Promise.resolve(REFUSED) };
      const id = newId(), entry = { id, parent, ...v, at: new Date().toISOString() };
      if (!remote) {
        keep((k) => ({ ...k, own: [...k.own, entry] }));
        session.saveDraft(draftKey, null);
        return { id, done: Promise.resolve({ ok: true }) };
      }
      const key = session.draft(draftKey)?.key ?? id;
      entries = [...entries, { ...normalizeEntries([{ ...entry, parent: '', own: true }], { rated: rated && !parent })[0], parent, sending: true }];
      tell();
      const done = send(async () => {
        const saidId = text((await remote.add({ ...v, parent: parent && serverId(parent), key }))?.id);
        if (!saidId) throw new RemoteError('servidor');
        put(id, { remoteId: saidId, sending: false });
        session.saveDraft(draftKey, null);
      }, () => { entries = entries.filter((e) => e.id !== id && e.parent !== id); tell(); });
      return { id, done };
    },
    async edit(id, values, draftKey) {
      const old = find(id), v = old?.own && clean(values, old.parent);
      if (!v) return REFUSED;
      const edited = new Date().toISOString();
      if (!remote) {
        keep((k) => ({ ...k, own: k.own.map((e) => (e.id === id ? { ...e, ...v, edited } : e)) }));
        session.saveDraft(draftKey, null);
        return { ok: true };
      }
      put(id, { ...v, edited, sending: true });
      return send(async () => { await remote.edit(serverId(id), v); put(id, { sending: false }); session.saveDraft(draftKey, null); }, () => put(id, { ...old, sending: false }));
    },
    /** Apaga o que é da própria pessoa. restore(id) repõe tudo, com as respostas. */
    async remove(id) {
      const old = find(id);
      if (!old?.own) return { ok: false, error: '' };
      const gone = (e) => e.id === id || e.parent === id;
      if (!remote) {
        removed.set(id, kept().own.filter(gone));
        keep((k) => ({ ...k, own: k.own.filter((e) => !gone(e)) }));
        return { ok: true };
      }
      const taken = entries.filter(gone);
      removed.set(id, taken);
      entries = entries.filter((e) => !gone(e));
      tell();
      return send(() => remote.remove(old.remoteId ?? id), () => { removed.delete(id); entries = [...entries, ...taken]; tell(); });
    },
    async restore(id) {
      const back = removed.get(id);
      if (!back) return { ok: false, error: '' };
      removed.delete(id);
      if (!remote) { keep((k) => ({ ...k, own: [...k.own.filter((e) => !back.some((b) => b.id === e.id)), ...back] })); return { ok: true }; }
      entries = [...entries, ...back];
      tell();
      return send(() => remote.restore(back[0].remoteId ?? id), () => { removed.set(id, back); entries = entries.filter((e) => !back.some((b) => b.id === e.id)); tell(); });
    },
    /** Marca ou desmarca como útil. Uma vez por pessoa, e nunca o que é da própria. */
    async mark(id) {
      const e = find(id);
      if (!e || e.own) return { ok: false, error: '' };
      if (!remote) { keep((k) => ({ ...k, useful: k.useful.includes(id) ? k.useful.filter((x) => x !== id) : [...k.useful, id] })); return { ok: true }; }
      const turn = () => { const { marked, useful } = find(id); put(id, { marked: !marked, useful: useful + (marked ? -1 : 1) }); };
      turn();
      if (marking.has(id)) return marking.get(id); // Toques seguidos: o pedido em curso envia o último estado.
      let known = e.marked;
      const run = send(async () => { while (find(id) && find(id).marked !== known) { const want = find(id).marked; await remote.mark(serverId(id), want); known = want; } }, () => { if (find(id)?.marked !== known) turn(); });
      marking.set(id, run);
      const result = await run;
      marking.delete(id);
      return result;
    },
    async report(id) {
      const e = find(id);
      if (!e || e.own || e.reported) return { ok: false, error: '' };
      if (!remote) { keep((k) => ({ ...k, reported: [...k.reported, id] })); return { ok: true }; }
      put(id, { reported: true });
      return send(() => remote.report(serverId(id)), () => put(id, { reported: false }));
    },
  };
  return session;
}

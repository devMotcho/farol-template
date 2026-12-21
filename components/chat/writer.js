import { isInline, markdownParser } from '../../js/core/chat-markdown.js';
import { calm as reduced } from '../reveal/reveal.js';
export const LAG = 700; // Uma palavra aparece, no máximo, este tempo depois de chegar. O limite prometido é 1 segundo.
const BASE = 14; // Palavras por segundo quando há pouco em espera.
const HALF = 800; // Pausa a partir da qual se mostra uma palavra a meio.
const VOID = ['br', 'hr'];
/** Palavras por segundo para nenhuma passar do prazo. times: chegada de cada uma, por ordem. Função pura. */
export const paceRate = (times, now) => times.reduce((rate, at, i) => Math.max(rate, ((i + 1) * 1000) / Math.max(at + LAG - now, 16)), BASE);
/** Entre duas fronteiras nada se separa: "Nota" e ":" aparecem juntas. */
const isBoundary = ({ word, close, pause }) => pause || (word ? /\s$/.test(word) : close && !isInline(close));
const endsSentence = ({ word, close, pause }) => pause || (word ? /[.!?…:]["”’»)]*\s*$/.test(word) : close && !isInline(close));

/**
 * Escreve uma resposta em `root`, palavra a palavra, só a acrescentar. Não usa HTML do servidor.
 * push(texto, agora) recebe; tick(agora) mostra o que é devido e devolve true enquanto houver trabalho.
 */
export function createWriter(root, { calm = reduced, doc = globalThis.document } = {}) {
  const parser = markdownParser(), stack = [root];
  let queue = [], unit = []; // Unidades à espera, { steps, at, last }, e a que ainda não está completa.
  let credit = 1, before = null, heard = 0, ended = false;
  /** Passada a animação, a palavra volta a ser texto simples: melhor para selecionar e para leitores de ecrã. */
  const settle = (span) => {
    const text = span.firstChild, near = span.previousSibling;
    if (near?.nodeType === 3) { near.appendData(text.data); span.remove(); } else span.replaceWith(text);
  };
  root.addEventListener('animationend', (e) => { if (e.target.className === 'chat-palavra') settle(e.target); });
  function write(word, animate) {
    const parent = stack.at(-1), near = parent.lastChild;
    if (animate && word.trim()) {
      const span = doc.createElement('span');
      span.className = 'chat-palavra';
      span.append(doc.createTextNode(word));
      parent.append(span);
    } else if (near?.nodeType === 3) near.appendData(word);
    else parent.append(doc.createTextNode(word));
  }
  function open({ open: name, href, start, columns }) {
    const el = doc.createElement(name);
    if (href) { el.href = href; if (!href.startsWith('#')) Object.assign(el, { target: '_blank', rel: 'noopener noreferrer' }); }
    if (start) el.start = start;
    if (name === 'th') el.scope = 'col';
    let place = el;
    if (columns) {
      place = doc.createElement('div');
      place.className = 'chat-tabela';
      el.style.setProperty('--colunas', columns);
      // As colunas todas de início: sem isto, os cabeçalhos mexiam-se à medida que chegavam.
      const group = doc.createElement('colgroup');
      for (let i = 0; i < columns; i++) group.append(doc.createElement('col'));
      el.append(group);
      place.append(el);
    }
    if (columns || name === 'pre') {
      place.dataset.desvanecer = 'x';
      place.tabIndex = 0;
      place.setAttribute('role', 'region');
      place.setAttribute('aria-label', columns ? 'Tabela' : 'Código');
    }
    stack.at(-1).append(place);
    if (!VOID.includes(name)) stack.push(el);
  }
  const apply = (steps, animate) => steps.forEach((s) => { if (s.word) write(s.word, animate); else if (s.open) open(s); else if (s.close) stack.pop(); });
  const close = (now) => { if (unit.length) queue.push({ steps: unit, at: now, last: unit.at(-1) }); unit = []; };
  const add = (steps, now) => steps.forEach((s) => { unit.push(s); if (isBoundary(s)) close(now); });
  const show = (n, animate) => queue.splice(0, n).forEach(({ steps }) => apply(steps, animate));
  return {
    /** Mostra já, sem movimento. Serve para abrir uma conversa ou continuar noutro sítio. */
    load(text) { add(parser.push(text), 0); show(queue.length, false); },
    push(text, now) { heard = now; add(parser.push(text), now); },
    /** Não chega mais nada. O que falta ainda é escrito ao mesmo ritmo. */
    end(now = 0) { ended = true; add(parser.end(), now); close(now); },
    /** Mostra tudo o que está à espera. */
    flush() { show(queue.length, false); },
    tick(now) {
      if (!queue.length && !ended && now - heard > HALF) { add(parser.half(), now); close(now); }
      const elapsed = before === null ? 0 : now - before;
      before = now;
      if (!queue.length) { credit = 1; return !ended; }
      if (calm()) {
        const late = now - queue[0].at > HALF;
        show(late ? queue.length : queue.findLastIndex((u) => endsSentence(u.last)) + 1, false);
      } else {
        credit += (paceRate(queue.map((u) => u.at), now) * elapsed) / 1000;
        const n = Math.min(Math.floor(credit), queue.length);
        credit -= n;
        show(n, true);
      }
      return queue.length > 0 || !ended;
    },
  };
}

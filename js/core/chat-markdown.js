import { isInternal } from './links.js';
// Um subconjunto de Markdown, lido à medida que chega. Sem DOM.
// Cada decisão é final: o que é ambíguo espera, e o que já saiu nunca muda. Assim nada salta no ecrã.
//
// Devolve passos: { open, … }, { close }, { word } e { pause }, que é só uma fronteira. `br` e `hr` não têm close.
// Aceita títulos, parágrafos, listas, citações, tabelas, código, negrito, itálico e ligações.
export const isInline = (name) => ['strong', 'em', 'code', 'a'].includes(name);
/** Só páginas do site ou https. Tudo o resto devolve ''. */
export function safeHref(href) {
  const v = String(href).trim();
  return (isInternal(v) && !/[\s"<>]/.test(v)) || /^https:\/\/[^\s/"<>]+[^\s"<>]*$/i.test(v) ? v : '';
}
const LINK = /^\[((?:\\.|[^\]\\\n]){1,200})\]\(\s*((?:[^()\s]|\([^()\s]*\))*)(?:\s+"[^"\n]*")?\s*\)/;
/** O que chegou ainda pode vir a ser uma ligação? */
function maybeLink(text) {
  if (text.length > 1500 || text.includes('\n')) return false;
  const end = /^\[(?:\\.|[^\]\\])*\]/.exec(text)?.[0].length;
  return !end ? text.length < 204 : end === text.length || text[end] === '(';
}
const cells = (row) => row.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim());
const SEPARATOR = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

export function markdownParser() {
  let buffer = '', ops = [];
  let atStart = true; // No início de uma linha, onde se decide que bloco é.
  let word = '', before = ' '; // Palavra a meio e último carácter lido.
  let marks = []; // Negrito, itálico e código abertos: { name, sign }.
  let blocks = []; // Blocos abertos: { name, indent }.
  let blank = false, columns = 0;
  const put = (op) => ops.push(op);
  const top = () => blocks.at(-1)?.name;
  const open = (name, extra = {}, indent = 0) => { blocks.push({ name, indent }); put({ open: name, ...extra }); };
  const flush = (space = '') => { if (word || space) put({ word: word + space }); word = ''; };
  const literal = (text) => { word += text; before = text.at(-1); };
  const marked = (name) => marks.find((m) => m.name === name);
  const mark = (name, sign) => { flush(); marks.push({ name, sign }); put({ open: name }); };
  /** Fecha até à marca indicada; sem nome, fecha todas. */
  const unmark = (name) => { flush(); while (marks.length) { const m = marks.pop(); put({ close: m.name }); if (m.name === name) return; } };
  const closeBlock = () => { unmark(); put({ close: blocks.pop().name }); before = ' '; };
  const closeAll = () => { while (blocks.length) closeBlock(); blank = false; };
  const eat = (n) => { buffer = buffer.slice(n); };

  function link(label, target) {
    const href = safeHref(target);
    flush();
    if (href) put({ open: 'a', href });
    label.replace(/\\(.)|[*`]/g, '$1').trim().split(/\s+/).forEach((w, i, all) => put({ word: w + (i < all.length - 1 ? ' ' : '') }));
    if (href) put({ close: 'a' });
    before = 'x';
  }
  /** Lê texto corrido. Devolve false quando precisa de mais. */
  function inline(ended) {
    while (buffer) {
      const c = buffer[0], next = buffer[1];
      if (c === '\n') {
        eat(1);
        if (word) flush(' ');
        put({ pause: true });
        if (/^h\d/.test(top())) closeBlock();
        atStart = true;
        before = ' ';
        return true;
      }
      if (/\s/.test(c)) { if (word || before !== ' ') flush(' '); before = ' '; eat(1); continue; }
      if (marked('code')) { eat(1); if (c === '`') { unmark('code'); before = 'x'; } else literal(c); continue; }
      if (next === undefined && !ended && '\\*_`[!'.includes(c)) return false;
      if (c === '\\' && /[!-/:-@[-`{-~]/.test(next ?? '')) { literal(next); eat(2); continue; }
      if (c === '`') { mark('code', c); eat(1); continue; }
      if (c === '*' && next === '*') {
        const after = buffer[2];
        if (after === undefined && !ended) return false;
        if (after === '*' && marked('strong') && marked('em')) { unmark(marks[0].name); eat(3); continue; }
        if (marked('strong') && before !== ' ') unmark('strong');
        else if (!marked('strong') && /\S/.test(after ?? ' ')) mark('strong', '**');
        else literal('**');
        eat(2);
        continue;
      }
      if (c === '*' || c === '_') {
        const em = marked('em');
        if (em?.sign === c && before !== ' ' && (c === '*' || !/[\p{L}\p{N}]/u.test(next ?? ' '))) { unmark('em'); eat(1); continue; }
        if (!em && /\S/.test(next ?? ' ') && /[\s([“‘"'«—–*]/.test(before)) { mark('em', c); eat(1); continue; }
      }
      if (c === '[' || (c === '!' && next === '[')) {
        // De uma imagem fica só a descrição: nada se carrega de fora sem a pessoa pedir.
        const image = c === '!', text = image ? buffer.slice(1) : buffer, m = LINK.exec(text);
        if (m) { link(m[1], image ? '' : m[2]); eat(m[0].length + image); continue; }
        if (!ended && maybeLink(text)) return false;
      }
      literal(c);
      eat(1);
    }
    return false;
  }
  function row(text, name) {
    put({ open: 'tr' });
    const list = cells(text), rest = buffer;
    for (let i = 0; i < columns; i++) {
      put({ open: name });
      buffer = list[i] ?? '';
      before = ' ';
      inline(true);
      unmark();
      put({ close: name });
    }
    buffer = rest;
    put({ close: 'tr' });
  }
  function item([all, space, sign]) {
    const indent = space.length, name = /\d/.test(sign) ? 'ol' : 'ul', first = parseInt(sign, 10);
    if (top() !== 'li') closeAll();
    // Fecha até à lista a que este item pertence. Com 2 espaços ou mais, é uma lista dentro do item.
    while (blocks.length && blocks.at(-2).indent > indent + 1) { closeBlock(); closeBlock(); }
    const list = blocks.at(-2), inside = list && indent >= list.indent + 2;
    if (inside) unmark();
    else if (list) { closeBlock(); if (list.name !== name) closeBlock(); }
    if (inside || list?.name !== name) open(name, first > 1 ? { start: first } : {}, indent);
    open('li', {}, indent);
    eat(all.length);
  }
  /** Abre uma tabela se a segunda linha for a de traços. Devolve null enquanto não se sabe. */
  function table(text, end, ended) {
    const second = end < 0 ? '' : buffer.slice(end + 1), stop = second.indexOf('\n');
    if (!ended && (end < 0 || stop < 0)) return null;
    const rule = stop < 0 ? second : second.slice(0, stop);
    if (!SEPARATOR.test(rule) || cells(rule).length !== cells(text).length) return false;
    closeAll();
    columns = cells(text).length;
    open('table', { columns });
    put({ open: 'thead' });
    row(text, 'th');
    put({ close: 'thead' });
    put({ open: 'tbody' });
    buffer = stop < 0 ? '' : second.slice(stop + 1);
    return true;
  }
  /** Decide que bloco começa nesta linha. Devolve false quando precisa de mais. */
  function line(ended) {
    const end = buffer.indexOf('\n'), whole = end >= 0 || ended, text = end >= 0 ? buffer.slice(0, end) : buffer;
    const eatLine = () => eat(end >= 0 ? end + 1 : buffer.length);
    const begin = (used = 0) => { eat(used); atStart = false; before = ' '; blank = false; return true; };
    if (top() === 'pre') {
      if (!whole) return false;
      eatLine();
      if (/^\s*```\s*$/.test(text)) closeBlock(); else put({ word: `${text}\n` });
      return true;
    }
    if (!whole && /^[\s\-*_+>#`\d.)]*$/.test(text)) return false;
    let m;
    if (!text.trim()) {
      eatLine();
      if (top() === 'li') blank = true; else closeAll();
      return true;
    }
    if (/^\s*```/.test(text)) {
      if (!whole) return false;
      closeAll();
      open('pre');
      eatLine();
      return true;
    }
    if (whole && /^\s*([-*_])(\s*\1){2,}\s*$/.test(text)) { closeAll(); put({ open: 'hr' }); eatLine(); return true; }
    if ((m = /^\s*(#{1,6})\s+/.exec(text))) { closeAll(); open(m[1].length < 3 ? 'h4' : 'h5'); return begin(m[0].length); }
    if ((m = /^(\s*)([-*+]|\d{1,3}[.)])\s+/.exec(text))) { item(m); return begin(); }
    if ((m = /^\s*(>\s?)+/.exec(text))) {
      if (top() === 'blockquote') put({ open: 'br' }); else { closeAll(); open('blockquote'); }
      return begin(m[0].length);
    }
    if (/^\s*\|/.test(text)) {
      if (top() === 'table') { if (!whole) return false; eatLine(); row(text, 'td'); return true; }
      const opened = table(text, end, ended);
      if (opened === null) return false;
      if (opened) return true;
    }
    if (top() === 'p' || (top() === 'li' && (!blank || /^\s/.test(text)))) put({ open: 'br' });
    else { closeAll(); open('p'); }
    return begin();
  }
  const run = (ended) => {
    while (buffer && (atStart ? line(ended) : inline(ended)));
    const ready = ops.flatMap((op) => (op.close === 'table' ? [{ close: 'tbody' }, op] : [op]));
    ops = [];
    return ready;
  };
  return {
    push(text) { buffer += text.replace(/\r/g, ''); return run(false); },
    /** Mostra já a palavra a meio, quando a ligação faz uma pausa longa. */
    half() { flush(); return run(false); },
    end() { const ready = run(true); closeAll(); return [...ready, ...run(true)]; },
  };
}
/** Texto sem símbolos, para copiar. */
export function plainText(source) {
  const p = markdownParser(), lists = [];
  let out = '';
  const lines = (n) => { out = `${out.trimEnd()}${'\n'.repeat(n)}`; };
  for (const { open, close, word, start } of [...p.push(source), ...p.end()]) {
    if (word) out += word;
    if (open === 'br') lines(1);
    if (open === 'ul' || open === 'ol') { if (lists.length) lines(1); lists.push(open === 'ol' ? start ?? 1 : 0); }
    if (open === 'li') { const n = lists.at(-1); out += `${'  '.repeat(lists.length - 1)}${n ? `${n}. ` : '- '}`; if (n) lists[lists.length - 1]++; }
    if (close === 'ul' || close === 'ol') lists.pop();
    if (close === 'td' || close === 'th') out += '\t';
    else if (close === 'li' || close === 'tr') lines(1);
    else if (close && !isInline(close) && !['thead', 'tbody'].includes(close) && !lists.length) lines(2);
  }
  return out.trim();
}

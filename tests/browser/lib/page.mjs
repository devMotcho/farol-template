// Uma página usada como uma pessoa a usa: por papel, nome e texto. Cada teste tem um navegador limpo e um servidor próprio.
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { browser } from './cdp.mjs';
import { ROOT, startSite } from './site.mjs';

const LIMIT = 10000; // Tempo máximo à espera de uma condição, em milissegundos.
const pause = () => new Promise((ok) => setTimeout(ok, 20)); // Entre duas verificações da mesma condição.
const KEYS = { Tab: 9, Enter: 13, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35 };
const same = (name, wanted) => (wanted instanceof RegExp ? wanted.test(name) : name === wanted);

/** Onde carregar no elemento, ou o motivo de ainda não se poder. Corre na página. */
async function target() {
  const frame = () => new Promise(requestAnimationFrame), box = () => { const r = this.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
  const reached = ([x, y, w, h]) => {
    const hit = document.elementFromPoint(x + w / 2, y + h / 2);
    return !!hit && (this.contains(hit) || hit.closest('label')?.control === this);
  };
  if (!this.isConnected) return 'saiu da página';
  if (!reached(box())) this.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
  const before = box();
  await frame(); await frame();
  const now = box();
  if (before.some((v, i) => Math.abs(v - now[i]) > 0.5)) return 'ainda se move';
  return reached(now) ? { x: now[0] + now[2] / 2, y: now[1] + now[3] / 2 } : 'está tapado';
}

class Page {
  constructor(cdp, session, site) {
    this.errors = [];
    this.site = site;
    this.send = (method, params) => cdp.send(method, params, session);
    cdp.listen(session, (method, p) => {
      if (method === 'Runtime.exceptionThrown') this.errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
      if (method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(p.type)) this.errors.push(p.args.map((a) => a.description ?? a.value).join(' '));
      // Inclui ficheiros em falta e violações da política de segurança (CSP).
      if (method === 'Log.entryAdded' && p.entry.level === 'error') this.errors.push(`${p.entry.text} ${p.entry.url ?? ''}`);
      if (method === 'Page.javascriptDialogOpening') { this.errors.push(`Abriu uma caixa ${p.type}: ${p.message}`); this.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); }
    });
  }
  /** Corre uma função na página. Os argumentos e o resultado passam como JSON. */
  async run(fn, ...args) {
    const { result, exceptionDetails: e } = await this.send('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true });
    if (e) throw new Error(e.exception?.description ?? e.text);
    return result.value;
  }
  /** Espera até check() dar um valor verdadeiro, e devolve-o. check: função da página (com args) ou, em waitFor, daqui. */
  until(what, fn, ...args) { return this.waitFor(what, () => this.run(fn, ...args)); }
  async waitFor(what, check, limit = LIMIT) {
    const end = Date.now() + limit;
    let reason = '';
    for (;;) {
      try { const v = await check(); if (v) return v; reason = ''; }
      catch (e) { if (/o Chrome fechou/.test(e.message)) throw e; reason = ` Último motivo: ${e.message}`; } // A página pode estar a mudar.
      if (Date.now() > end) break;
      await pause();
    }
    const seen = await this.run(() => `${location.hash} · ${document.title}\n${document.body.innerText.replace(/\s+/g, ' ').slice(0, 500)}`).catch(() => '');
    throw new Error(`Esperei por: ${what}.${reason}\nNo ecrã: ${seen}\nErros: ${this.errors.join('\n') || 'nenhum'}`);
  }

  size(width, height = 800) { return this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); }
  /** Abre um endereço do site como numa visita nova. */
  async open(address = '#/') {
    await this.send('Page.navigate', { url: 'about:blank' });
    await this.send('Page.navigate', { url: this.site.url + address });
    await this.ready();
  }
  /** Há uma página à vista, com título, e já não está a entrar. */
  ready() {
    return this.until('a página acabar de abrir', () => location.href !== 'about:blank' && document.readyState === 'complete' && !!document.querySelector('main h1')?.getClientRects().length
      // O seletor conta também o instante em que o conteúdo já mudou e a passagem ainda não começou a andar.
      && !(CSS.supports('selector(:active-view-transition)') && document.documentElement.matches(':active-view-transition'))
      && !document.getAnimations().some((a) => a.effect?.pseudoElement?.startsWith('::view-transition')));
  }
  /** Espera pela página com este título principal. */
  async arrive(h1) {
    await this.until(`a página “${h1}”`, (t) => [...document.querySelectorAll('h1')].some((h) => h.innerText.trim() === t), h1);
    await this.ready();
  }
  async reload() {
    await this.run(() => { window.anterior = true; });
    await this.send('Page.reload');
    await this.until('a página recarregar', () => !window.anterior);
    await this.ready();
  }
  /** O botão de voltar do navegador. */
  async back() {
    const { currentIndex, entries } = await this.send('Page.getNavigationHistory');
    await this.send('Page.navigateToHistoryEntry', { entryId: entries[currentIndex - 1].id });
  }

  /** Elementos que uma tecnologia de apoio encontra com este papel e nome. inside: outro [papel, nome]. */
  async all(role, name = /./, inside) {
    let objectId;
    if (inside) {
      const [box] = await this.all(...inside);
      if (!box) return [];
      ({ object: { objectId } } = await this.send('DOM.resolveNode', { backendNodeId: box.id }));
    } else ({ result: { objectId } } = await this.send('Runtime.evaluate', { expression: 'document' }));
    const { nodes } = await this.send('Accessibility.queryAXTree', { objectId, role });
    return nodes.filter((n) => !n.ignored && same(n.name?.value ?? '', name)).map((n) => ({
      id: n.backendDOMNodeId, name: n.name?.value ?? '', value: n.value?.value, description: n.description?.value ?? '', ...Object.fromEntries((n.properties ?? []).map((p) => [p.name, p.value.value])),
    }));
  }
  get(role, name, inside) { return this.waitFor(`${role} “${name}”`, async () => (await this.all(role, name, inside))[0]); }
  gone(role, name, inside) { return this.waitFor(`${role} “${name}” desaparecer`, async () => !(await this.all(role, name, inside)).length); }
  names(role, inside) { return this.all(role, undefined, inside).then((l) => l.map((n) => n.name)); }
  /** Corre uma função com o elemento em this. */
  async on(node, fn, ...args) {
    const { object: { objectId } } = await this.send('DOM.resolveNode', { backendNodeId: node.id });
    const { result, exceptionDetails: e } = await this.send('Runtime.callFunctionOn', { objectId, functionDeclaration: String(fn).replace(/^(async )?(?!function|async)/, '$1function '), arguments: args.map((value) => ({ value })), awaitPromise: true, returnByValue: true });
    if (e) throw new Error(e.exception?.description ?? e.text);
    return result.value;
  }
  /** Clica com o rato, só quando o elemento está parado e nada o tapa. */
  async click(role, name, inside) {
    const { x, y } = await this.waitFor(`poder carregar em ${role} “${name}”`, async () => {
      const [node] = await this.all(role, name, inside);
      if (!node) return null;
      const at = await this.on(node, target);
      if (typeof at === 'string') throw new Error(at);
      return at;
    });
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await this.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
  }
  /** Escreve num campo, em vez do que lá estava. */
  async fill(role, name, text, inside) {
    await this.click(role, name, inside);
    await this.on(await this.get(role, name, inside), function () { this.select(); });
    await this.send('Input.insertText', { text });
  }
  async choose(name, option, inside) {
    const node = await this.get('combobox', name, inside);
    // A lista aberta pertence ao sistema e não existe sem ecrã: escolhe-se como ela o faria.
    const done = await this.on(node, function (text) {
      const found = [...this.options].find((o) => o.text === text);
      if (!found || this.disabled) return false;
      this.value = found.value;
      this.dispatchEvent(new Event('input', { bubbles: true }));
      this.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }, option);
    assert.ok(done, `a lista “${name}” não tem “${option}”`);
  }
  async press(key, { shift = false } = {}) {
    const text = key === 'Enter' ? '\r' : undefined, base = { key, code: key, windowsVirtualKeyCode: KEYS[key], modifiers: shift ? 8 : 0 };
    await this.send('Input.dispatchKeyEvent', { ...base, type: text ? 'keyDown' : 'rawKeyDown', text });
    await this.send('Input.dispatchKeyEvent', { ...base, type: 'keyUp' });
  }
  sees(text) { return this.until(`o texto “${text}”`, (t) => document.body.innerText.includes(t), text); }
  notSees(text) { return this.until(`o texto “${text}” desaparecer`, (t) => !document.body.innerText.includes(t), text); }
  /** Nome acessível do elemento com foco. */
  async focused() {
    const { result } = await this.send('Runtime.evaluate', { expression: 'document.activeElement' });
    const { nodes } = await this.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
    return nodes[0]?.name?.value ?? '';
  }
  hasFocus(name) { return this.waitFor(`o foco em “${name}”`, async () => same(await this.focused(), name)); }
}

/** Os dois primeiros prestadores de data/, para os testes que usam os dados do site. */
export const [first, second] = JSON.parse(readFileSync(`${ROOT}data/listings.json`, 'utf8'));
/** Guarda prestadores na página Pesquisar, como uma pessoa faria. */
export async function save(page, ...names) {
  await page.open('#/pesquisar');
  for (const name of names) {
    await page.click('button', `Guardar ${name}`);
    await page.sees(`${name} guardado`);
  }
}

/** A zona dos resultados da pesquisa. */
export const RESULTS = ['region', /resultado|aproximado/i];
/** Nomes dos prestadores à vista na lista, pela ordem. */
export const cards = async (page, inside) => (await page.names('link', inside)).filter((n) => n.startsWith('Pedir contacto a ')).map((n) => n.replace('Pedir contacto a ', ''));

/**
 * browserTest(nome, opções, async (page, site) => {})
 * width, height · reduced: movimento reduzido · before: função que corre antes da página ·
 * todo: defeito conhecido; o teste corre e mostra-se, mas não reprova · expect: erros da consola que o teste provoca de propósito · o resto passa para startSite().
 */
export function browserTest(name, options, body) {
  if (typeof options === 'function') [options, body] = [{}, options];
  const { width = 1280, height = 800, reduced = false, before, expect = [], todo = false, ...rest } = options;
  test(name, { timeout: 45000, todo }, async () => {
    const cdp = await browser(), site = await startSite(rest);
    const { browserContextId } = await cdp.send('Target.createBrowserContext', { disposeOnDetach: true });
    try {
      const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true });
      const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
      const page = new Page(cdp, sessionId, site);
      await Promise.all(['Page', 'Runtime', 'Log', 'DOM', 'Accessibility'].map((d) => page.send(`${d}.enable`)));
      await page.size(width, height);
      await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
      await page.send('Emulation.setLocaleOverride', { locale: 'pt-PT' });
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }, { name: 'prefers-color-scheme', value: 'light' }] });
      if (before) await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') (${before})()` });
      await body(page, site);
      assert.deepEqual(page.errors.filter((e) => !expect.some((r) => r.test(e))), [], 'a consola tem erros');
    } finally {
      await cdp.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
      await site.stop();
    }
  });
}

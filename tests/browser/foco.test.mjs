// Com o teclado, a 375 px, o elemento com foco nunca fica tapado pelas barras.
import assert from 'node:assert/strict';
import { browserTest, first, save, second } from './lib/page.mjs';

/** Espera que o foco pare e diz que parte dele está tapada. */
async function covered() {
  const el = document.activeElement, box = () => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  if (el === document.body) return null;
  for (let before = box(), still = 0; still < 2;) {
    await new Promise(requestAnimationFrame);
    const now = box();
    still = now.every((v, i) => Math.abs(v - before[i]) < 0.5) ? still + 1 : 0;
    before = now;
  }
  const [left, top, right, bottom] = box(), x = (Math.max(0, left) + Math.min(innerWidth, right)) / 2;
  const free = (y) => { const hit = document.elementFromPoint(x, y); return !!hit && (el.contains(hit) || hit.closest('label')?.control === el || hit.contains(el)); };
  const tall = bottom - top > innerHeight / 2; // Uma zona que desliza pode ser maior do que o espaço livre.
  const hidden = tall ? !free(innerHeight / 2) : [top + 3, (top + bottom) / 2, bottom - 3].some((y) => !free(y));
  return { name: el.getAttribute('aria-label') || el.innerText?.trim().slice(0, 50) || el.name || el.localName, hidden, top: Math.round(top), bottom: Math.round(bottom) };
}
/** Percorre a página com Tab e devolve o que ficou tapado. */
async function hiddenStops(page) {
  const wrong = [];
  let count = 0;
  for (; count < 200; count++) {
    await page.press('Tab');
    const now = await page.run(covered);
    if (!now && count > 5) break; // Deu a volta à página.
    if (now?.hidden) wrong.push(now); // Sem foco logo no início: o assistente abre no último campo.
  }
  assert.ok(count > 5 && count < 200, `${count} paragens`);
  return wrong;
}
const PHONE = { width: 375, height: 720, realData: true };
for (const address of ['#/', '#/pesquisar', `#/servico/${encodeURIComponent(first.id)}`, `#/contacto?servico=${encodeURIComponent(first.id)}`, '#/guardados', `#/guardados?comparar=${[first.id, second.id].map(encodeURIComponent)}`, '#/apoio', '#/assistente']) {
  browserTest(`a 375 px, o foco fica sempre à vista em ${address}`, PHONE, async (page) => {
    if (address === '#/guardados') await save(page, first.name, second.name);
    await page.open(address);
    assert.deepEqual(await hiddenStops(page), []);
  });
}

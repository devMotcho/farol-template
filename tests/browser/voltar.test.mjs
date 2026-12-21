// Voltar de uma ficha ou de um pedido deixa tudo como estava.
import assert from 'node:assert/strict';
import { browserTest, cards, RESULTS } from './lib/page.mjs';

const scrollY = (page) => page.run(() => Math.round(window.scrollY));
const BACK = {
  'o botão do navegador': (page) => page.back(),
  'a ligação “Voltar aos resultados”': (page) => page.click('link', 'Voltar aos resultados'),
};
for (const [how, goBack] of Object.entries(BACK)) {
  browserTest(`voltar da ficha com ${how} repõe a lista, o scroll e o foco`, async (page) => {
    await page.open('#/pesquisar');
    await page.click('button', 'Mostrar mais');
    await page.waitFor('a lista completa', async () => (await cards(page, RESULTS)).length === 24);
    const before = await cards(page, RESULTS), chosen = before[18];
    // Deixa o cartão a meio do ecrã, para o clique não mexer na página.
    await page.on(await page.get('link', chosen), function () { this.scrollIntoView({ block: 'center', behavior: 'instant' }); });
    const top = await scrollY(page);
    assert.ok(top > 800, `a lista não desceu: ${top}`);
    await page.click('link', chosen);
    await page.arrive(chosen);
    assert.equal(await scrollY(page), 0, 'a ficha abre no topo');
    // Recarregar a ficha não pode perder o caminho de volta.
    await page.reload();
    await goBack(page);
    await page.arrive('Que serviço procura?');
    assert.deepEqual(await cards(page, RESULTS), before);
    await page.hasFocus(chosen);
    assert.ok(Math.abs(await scrollY(page) - top) <= 1, `estava em ${top} e ficou em ${await scrollY(page)}`);
  });
}
browserTest('do pedido volta-se à ficha e daí aos resultados', async (page) => {
  await page.open('#/pesquisar?q=canalizador');
  await page.click('link', 'Torneira Certa');
  await page.arrive('Torneira Certa');
  await page.click('link', 'Pedir contacto');
  await page.arrive('Pedir contacto a Torneira Certa');
  await page.click('link', 'Voltar a Torneira Certa');
  await page.arrive('Torneira Certa');
  await page.click('link', 'Voltar aos resultados');
  await page.arrive('Que serviço procura?');
  assert.equal((await page.get('searchbox', 'Que serviço procura?')).value, 'canalizador');
});

/** Regista para que lado andam a página que sai e a que entra, na primeira amostra de cada passagem. */
function watchPassage() {
  window.passages = [];
  let inside = false;
  const x = (which) => Math.sign(parseFloat(getComputedStyle(document.documentElement, `::view-transition-${which}(root)`).translate) || 0);
  const look = () => {
    const running = document.getAnimations().filter((a) => /^::view-transition-(old|new)\(root\)/.test(a.effect?.pseudoElement ?? ''));
    if (running.length && !inside) {
      // A meio do caminho, as duas páginas estão fora do lugar.
      running.forEach((a) => { a.currentTime = 60; });
      window.passages.push({ sai: x('old'), entra: x('new') });
    }
    inside = running.length > 0;
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
browserTest('voltar faz o caminho inverso do que se fez ao entrar', { before: watchPassage }, async (page) => {
  await page.open();
  await page.click('button', 'Abrir menu');
  await page.click('link', 'Pesquisar', ['dialog', 'Farol']);
  await page.arrive('Que serviço procura?');
  await page.back();
  await page.arrive('Quem resolve, perto de si.');
  const [go, back] = await page.run(() => window.passages);
  // Escolhida no menu, a página entra da esquerda (−1). Ao voltar, sai por onde entrou.
  assert.equal(go.entra, -1);
  assert.equal(back.sai, go.entra, 'sai pelo lado por onde entrou');
  assert.equal(back.entra, go.sai, 'a anterior volta de onde tinha ficado');
});

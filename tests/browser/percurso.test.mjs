// Procurar, guardar e comparar.
import assert from 'node:assert/strict';
import { browserTest, cards, RESULTS, save } from './lib/page.mjs';

browserTest('procurar por texto e zona a partir do início', async (page) => {
  await page.open();
  await page.fill('searchbox', 'O que procura?', 'canalizador');
  await page.fill('combobox', 'Onde?', 'Lisboa');
  await page.click('button', 'Procurar');
  await page.arrive('Que serviço procura?');
  await page.get('region', '1 resultado');
  assert.deepEqual(await cards(page, RESULTS), ['Torneira Certa']);
  await page.get('button', 'Lisboa, retirar filtro');
});
browserTest('a pesquisa responde enquanto se escreve e o endereço pode partilhar-se', async (page) => {
  await page.open('#/pesquisar');
  await page.get('region', '24 resultados');
  await page.fill('searchbox', 'Que serviço procura?', 'eletricista no Porto');
  await page.get('region', '1 resultado');
  assert.deepEqual(await cards(page, RESULTS), ['Fio Terra']);
  await page.until('o endereço guardar a pesquisa', () => location.hash.includes('eletricista'));
  await page.reload();
  await page.get('region', '1 resultado');
  assert.equal((await page.get('searchbox', 'Que serviço procura?')).value, 'eletricista no Porto');
  await page.click('button', 'Apagar o texto');
  await page.get('region', '24 resultados');
});
browserTest('o título com o total de resultados tem nome para leitores de ecrã', async (page) => {
  await page.open('#/pesquisar');
  await page.get('region', '24 resultados');
  assert.ok((await page.names('heading')).includes('24 resultados'));
});
browserTest('filtrar por zona e retirar o filtro', async (page) => {
  await page.open('#/pesquisar');
  await page.choose('Distrito', 'Porto');
  await page.until('menos resultados', () => !document.body.innerText.includes('24 resultados'));
  const found = await cards(page, RESULTS);
  assert.ok(found.includes('Fio Terra') && !found.includes('Torneira Certa'), found.join(', '));
  await page.click('button', 'Porto, retirar filtro');
  await page.get('region', '24 resultados');
});
browserTest('sem resultados na zona, explica e propõe os aproximados', async (page) => {
  await page.open('#/pesquisar?q=canalizador&distrito=porto');
  await page.get('region', /^\d+ aproximados?$/);
  await page.get('heading', 'Sem resultados no Porto');
  assert.ok((await cards(page, RESULTS)).includes('Torneira Certa'));
  await page.click('link', 'Ver em Lisboa');
  await page.get('region', '1 resultado');
  assert.deepEqual(await cards(page, RESULTS), ['Torneira Certa']);
});

browserTest('um serviço guardado continua guardado depois de recarregar', async (page) => {
  await save(page, 'Torneira Certa');
  assert.equal((await page.get('button', 'Guardar Torneira Certa')).pressed, 'true');
  await page.reload();
  assert.equal((await page.get('button', 'Guardar Torneira Certa')).pressed, 'true');
  assert.equal((await page.get('button', 'Guardar Fio Terra')).pressed, 'false');
  await page.click('link', /^Guardados ?1$/, ['navigation', 'Principal']);
  await page.arrive('Guardados');
  assert.deepEqual(await cards(page, ['main', '']), ['Torneira Certa']);
});
browserTest('retirar dos guardados pode anular-se', async (page) => {
  await save(page, 'Torneira Certa');
  await page.open('#/guardados');
  await page.click('button', 'Guardar Torneira Certa');
  await page.sees('Torneira Certa saiu dos guardados.');
  await page.click('button', 'Anular');
  await page.notSees('Torneira Certa saiu dos guardados.');
  await page.hasFocus('Guardar Torneira Certa');
  await page.reload();
  assert.deepEqual(await cards(page, ['main', '']), ['Torneira Certa']);
  await page.click('button', 'Guardar Torneira Certa');
  await page.sees('A lista ficou vazia');
  await page.reload();
  await page.sees('Ainda não guardou serviços');
});
browserTest('comparar dois guardados, lado a lado', async (page) => {
  await save(page, 'Torneira Certa', 'Fio Terra');
  await page.open('#/guardados');
  await page.click('checkbox', 'Comparar Torneira Certa');
  await page.sees('Escolha mais um.');
  await page.click('checkbox', 'Comparar Fio Terra');
  await page.sees('2 escolhidos');
  await page.click('link', 'Comparar');
  await page.arrive('Comparar 2 prestadores');
  assert.deepEqual((await page.names('columnheader')).filter((n) => /Torneira Certa|Fio Terra/.test(n)), ['Torneira Certa', 'Fio Terra']);
  for (const text of ['desde 35 €', 'desde 40 €', 'Lisboa', 'Porto']) await page.sees(text);
  await page.click('link', 'Voltar aos guardados');
  await page.arrive('Guardados');
  assert.equal((await page.get('checkbox', 'Comparar Fio Terra')).checked, 'true', 'a escolha perdeu-se');
});

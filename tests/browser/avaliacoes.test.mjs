// Avaliar um prestador: a avaliação fica, conta para a média e pode apagar-se.
import { browserTest } from './lib/page.mjs';

const TEXT = 'Chegou tarde e tive de insistir.';
browserTest('uma avaliação fica guardada, muda a média e pode apagar-se e recuperar-se', async (page) => {
  const average = (value, count) => page.get('button', `${value} de 5, ${count} avaliações`);
  await page.open('#/servico/s01');
  await average('4,1', 8);
  await page.click('button', 'Escrever avaliação');
  await page.click('radio', '1, Fraco');
  await page.fill('textbox', 'Como correu?', TEXT);
  await page.fill('textbox', 'Nome a mostrar', 'Ana S.');
  await page.click('button', 'Publicar avaliação');
  await page.get('heading', 'Ana S.');
  await average('3,8', 9);
  await page.reload();
  await page.get('heading', 'Ana S.');
  await page.sees(TEXT);
  await average('3,8', 9);
  await page.click('button', 'Apagar');
  await page.sees('Avaliação apagada.');
  await page.notSees(TEXT);
  await average('4,1', 8);
  await page.click('button', 'Anular');
  await page.sees(TEXT);
  await average('3,8', 9);
});

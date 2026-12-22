// Texto hostil, nos dados ou no endereço, aparece como texto e nunca corre.
import assert from 'node:assert/strict';
import { browserTest } from './lib/page.mjs';

const BAD = '<img src=x onerror="window.pwned=1"><b id="intruso">mau</b>"\'&amp;';
const change = (edit) => (text) => { const data = JSON.parse(text); edit(data); return JSON.stringify(data); };
const files = {
  '/data/listings.json': change((all) => {
    const l = all.find((x) => x.id === 's01');
    Object.assign(l, { name: `Nome ${BAD}`, summary: `Resumo ${BAD}`, does: [`Tarefa ${BAD}`], exact: true, address: `Rua ${BAD}`, phone: `21 ${BAD}`, email: `a@b.pt${BAD}` });
  }),
  '/data/reviews.json': change(({ s01 }) => { Object.assign(s01.reviews[0], { name: `Autor ${BAD}`, text: `Opinião ${BAD}` }); }),
  '/data/faq.json': change((all) => { all[0].q = `Pergunta ${BAD}`; all[0].a = `Resposta ${BAD}`; }),
  '/data/partners.json': change((all) => { all[0].name = `Parceiro ${BAD}`; all[0].area = `Área ${BAD}`; }),
  '/data/taxonomy.json': change(({ categories, districts, specialties }) => {
    categories[0].name = `Categoria ${BAD}`; categories[0].text = `Texto ${BAD}`; districts[0].name = `Distrito ${BAD}`; districts[0].towns[0].name = `Concelho ${BAD}`; specialties[0].name = `Especialidade ${BAD}`;
  }),
};
/** Nenhum elemento nem código entrou na página. A política de segurança travaria o código; o elemento denuncia-o na mesma. */
const clean = async (page, where) => {
  assert.deepEqual(await page.run(() => ({ ran: !!window.pwned, elements: document.querySelectorAll('#intruso, img[src=x], [onerror]').length })), { ran: false, elements: 0 }, where);
};
browserTest('texto hostil nos dados aparece como texto', { files }, async (page) => {
  for (const [address, ...texts] of [
    ['#/', 'Nome', 'Categoria', 'Pergunta', 'Parceiro'], ['#/pesquisar?cat=casa&distrito=lisboa', 'Nome', 'Resumo', 'Distrito'], ['#/servico/s01', 'Nome', 'Resumo', 'Tarefa', 'Rua', 'Autor', 'Opinião'],
    ['#/guardados?comparar=s01,s02', 'Nome', 'Especialidade'], ['#/guardados', 'Categoria'], ['#/apoio', 'Pergunta'], ['#/contacto?servico=s01', 'Nome', 'Resumo'],
  ]) {
    await page.open(address);
    for (const text of texts) await page.until(`“${text}” à vista, tal como foi escrito, em ${address}`, (t) => document.body.textContent.includes(t), `${text} ${BAD}`);
    await clean(page, address);
  }
  await page.open();
  await page.click('button', 'Abrir menu');
  await page.get('link', `Categoria ${BAD}`, ['dialog', 'Farol']);
  await clean(page, 'menu');
});
browserTest('texto hostil no endereço aparece como texto', async (page) => {
  const bad = encodeURIComponent(BAD);
  await page.open(`#/pesquisar?q=${bad}`);
  assert.equal((await page.get('searchbox', 'Que serviço procura?')).value, BAD);
  await page.until('a pesquisa citada tal como foi escrita', (t) => document.querySelector('main').textContent.includes(t), `“${BAD}”`);
  await clean(page, 'pesquisa');
  for (const address of [`#/pesquisar?cat=${bad}&distrito=${bad}&concelho=${bad}&modo=${bad}&ordem=${bad}`, `#/servico/${bad}`, `#/contacto?servico=${bad}`, `#/apoio?servico=${bad}`, `#/guardados?comparar=${bad},s01`, `#/${bad}`]) {
    await page.open(address);
    await clean(page, address);
  }
});

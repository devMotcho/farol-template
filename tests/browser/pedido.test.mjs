// Pedir contacto: validação, demonstração, erros do servidor e demora.
import assert from 'node:assert/strict';
import { browserTest } from './lib/page.mjs';

const TEXT = 'A torneira da cozinha pinga desde ontem.';
const SERVER = "config.support.endpoint = '/servidor/apoio';";
const reach = async (page) => {
  await page.open('#/servico/s01');
  await page.click('link', 'Pedir contacto');
  await page.arrive('Pedir contacto a Torneira Certa');
};
const write = async (page) => {
  await page.fill('textbox', 'Nome', 'Ana Exemplo');
  await page.fill('textbox', 'Email', 'ana@exemplo.pt');
  await page.fill('textbox', 'Mensagem', TEXT);
};
/** O que se escreveu continua nos campos. */
const kept = async (page) => {
  for (const [name, value] of [['Nome', 'Ana Exemplo'], ['Email', 'ana@exemplo.pt'], ['Mensagem', TEXT]]) assert.equal((await page.get('textbox', name)).value, value, name);
};

browserTest('o pedido diz o que falta, junto do campo, e leva lá o foco', async (page) => {
  await reach(page);
  await page.click('button', 'Guardar pedido');
  await page.sees('Escreva o seu nome.');
  await page.sees('Indique um email ou um telefone, para receber a resposta.');
  await page.hasFocus('Nome');
  const name = await page.get('textbox', 'Nome');
  assert.equal(name.invalid, 'true');
  assert.equal(name.description, 'Escreva o seu nome.', 'o erro está ligado ao campo');
  await page.fill('textbox', 'Nome', 'Ana Exemplo');
  await page.notSees('Escreva o seu nome.');
  await page.fill('textbox', 'Email', 'ana@');
  await page.sees('O email parece incompleto.');
  await page.fill('textbox', 'Telefone', '123');
  await page.sees('O telefone precisa de pelo menos 9 algarismos.');
  await page.click('button', 'Guardar pedido');
  await page.hasFocus('Email');
});
/** Estrela visível junto da etiqueta de um campo, com a cor [vermelho, verde, azul], ou null. */
function star(label) {
  const box = [...document.querySelectorAll('main label')].find((l) => l.textContent.trim().startsWith(label));
  const mark = [...box.querySelectorAll('*')].find((e) => e.textContent.trim() === '*' && e.checkVisibility());
  if (!mark) return null;
  const pen = document.createElement('canvas').getContext('2d');
  pen.fillStyle = getComputedStyle(mark).color; // O tema pode usar qualquer formato de cor.
  pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
}
browserTest('os campos obrigatórios têm estrela vermelha e dizem-no ao leitor de ecrã', async (page) => {
  await reach(page);
  await page.sees('Os campos com * são obrigatórios.');
  for (const name of ['Nome', 'Mensagem']) {
    const [r, g, b] = await page.run(star, name) ?? assert.fail(`${name}: sem estrela`);
    assert.ok(r > 120 && r > 1.5 * g && r > 1.5 * b, `${name}: a estrela não é vermelha (${r}, ${g}, ${b})`);
    assert.equal((await page.get('textbox', name)).required, true, name);
  }
  assert.equal(await page.run(star, 'Telefone'), null, 'um campo opcional tem estrela');
});
browserTest('o contador segue o texto e, passado o limite, nada é cortado', async (page) => {
  await reach(page);
  await page.fill('textbox', 'Mensagem', TEXT);
  await page.sees(`${TEXT.length}/1500`);
  const tooLong = 'a'.repeat(1503);
  await page.fill('textbox', 'Nome', 'Ana Exemplo');
  await page.fill('textbox', 'Email', 'ana@exemplo.pt');
  await page.fill('textbox', 'Mensagem', tooLong);
  await page.sees('1503/1500');
  await page.click('button', 'Guardar pedido');
  await page.sees('Retire 3 caracteres.');
  await page.hasFocus('Mensagem');
  assert.equal((await page.get('textbox', 'Mensagem')).value, tooLong);
  await page.fill('textbox', 'Mensagem', 'a'.repeat(1500));
  await page.sees('1500/1500');
  await page.notSees('Retire 3 caracteres.');
  await page.click('button', 'Guardar pedido');
  await page.get('heading', 'Nada foi enviado');
});
browserTest('sem servidor, a demonstração diz que nada foi enviado', async (page) => {
  await reach(page);
  await page.sees('Versão de demonstração: nada é enviado.');
  await write(page);
  await page.click('button', 'Guardar pedido');
  await page.get('heading', 'Nada foi enviado');
  await page.hasFocus('Nada foi enviado');
  // Só fica o assunto e a data: nada do que identifica a pessoa.
  const stored = await page.run(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  for (const secret of ['Ana Exemplo', 'ana@exemplo.pt', TEXT]) assert.ok(!stored.includes(secret), secret);
  await page.open('#/apoio');
  await page.get('heading', 'Os seus pedidos');
  await page.sees('Só neste dispositivo');
});
browserTest('com servidor, o pedido segue completo e só depois se confirma', {
  config: SERVER,
  routes: { '/servidor/apoio': (req, res, body) => { received.push({ method: req.method, ...JSON.parse(body) }); res.writeHead(201).end(); } },
}, async (page) => {
  await reach(page);
  await write(page);
  await page.click('button', 'Pedir contacto');
  await page.get('heading', 'Pedido enviado');
  assert.equal(received.length, 1);
  const { method, name, email, message, service } = received[0];
  assert.deepEqual({ method, name, email, message, service }, { method: 'POST', name: 'Ana Exemplo', email: 'ana@exemplo.pt', message: TEXT, service: 's01' });
});
const received = [];

let broken = true;
browserTest('um erro 500 não se confunde com sucesso, guarda o texto e deixa tentar de novo', {
  config: SERVER, expect: [/500/],
  routes: { '/servidor/apoio': (req, res) => res.writeHead(broken ? 500 : 200).end() },
}, async (page) => {
  await reach(page);
  await write(page);
  await page.click('button', 'Pedir contacto');
  await page.sees('O pedido não foi enviado. O que escreveu continua aqui.');
  assert.equal((await page.all('heading', 'Pedido enviado')).length, 0);
  await kept(page);
  broken = false;
  await page.click('button', 'Pedir contacto');
  await page.get('heading', 'Pedido enviado');
});
browserTest('se o servidor não responder, desiste, avisa e guarda o texto', {
  config: SERVER, expect: [/TimeoutError|AbortError/],
  routes: { '/servidor/apoio': () => {} }, // Nunca responde.
  // O limite do site são 15 segundos e não se configura: aqui o relógio desse limite anda mais depressa.
  before: () => { const real = AbortSignal.timeout.bind(AbortSignal); AbortSignal.timeout = (ms) => real(ms / 20); },
}, async (page) => {
  await reach(page);
  await write(page);
  await page.click('button', 'Pedir contacto');
  await page.get('button', 'A enviar…');
  await page.sees('O envio está a demorar demasiado. O que escreveu continua aqui.');
  await page.get('button', 'Pedir contacto');
  await kept(page);
});

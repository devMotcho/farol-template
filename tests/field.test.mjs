import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkValue, count, field, TYPES, validNif } from '../components/field/field.js';

test('todos os tipos têm nome acessível e não deixam passar HTML', () => {
  const bad = '"><img src=x onerror=alert(1)>';
  for (const type of Object.keys(TYPES)) {
    const html = field({ name: 'x', type, label: bad, hint: bad, placeholder: bad, value: bad, suffix: bad, options: [['a', bad]] });
    assert.ok(!html.includes('<img'), type);
    assert.match(html, /<label|<legend/, type);
  }
});
test('obrigatório: estrela só para a vista e atributo para leitores de ecrã', () => {
  const html = field({ name: 'nome', label: 'Nome', required: true });
  assert.match(html, /<span class="obrigatorio" aria-hidden="true">\*<\/span>/);
  assert.match(html, / required/);
  assert.ok(!field({ name: 'nome', label: 'Nome' }).includes('obrigatorio'));
  // Num grupo de caixas, required obrigaria a marcar todas.
  assert.ok(!/<input[^>]* required/.test(field({ name: 'g', type: 'checks', label: 'G', required: true, options: [['a', 'A']] })));
});
test('contador: mostra o limite, não corta o texto e avisa do excesso', () => {
  const spec = { name: 'm', type: 'textarea', label: 'Mensagem', max: 5, value: 'olá' };
  assert.match(field(spec), /class="campo-contador"[^>]*>3\/5</);
  assert.ok(!field(spec).includes('maxlength'));
  assert.equal(checkValue(spec, 'abcde'), '');
  assert.match(checkValue(spec, 'abcdefg'), /2 caracteres/);
  assert.match(checkValue(spec, 'abcdef'), /1 carácter/);
  assert.match(field({ name: 'n', label: 'Nome', max: 80 }), /maxlength="80"/);
  assert.equal(count('a😀'), 2);
});
test('obrigatório vazio diz o que fazer; opcional vazio passa', () => {
  for (const type of Object.keys(TYPES)) {
    const spec = { name: 'x', type, label: 'Zona', options: [['a', 'A']] }, empty = type === 'checks' || type === 'file' ? [] : type === 'checkbox' ? false : type === 'password' ? '' : '  '; // Espaços contam numa palavra-passe.
    assert.equal(checkValue(spec, empty), '', type);
    assert.ok(checkValue({ ...spec, required: true }, empty).length > 5, type);
  }
  assert.equal(checkValue({ name: 'x', label: 'Nome', required: true, missing: 'Escreva o seu nome.' }, ''), 'Escreva o seu nome.');
});
test('cada tipo aceita o que está certo e explica o que está errado', () => {
  const ok = { email: 'ana@exemplo.pt', tel: '+351 912 345 678', url: 'exemplo.pt', postal: '1000-205', nif: '123456789', number: '3', money: '12,50', date: '2026-12-21' };
  const no = { email: 'ana@', tel: '12', url: 'javascript:alert(1)', postal: '1000', nif: '123456780', number: 'dois', money: '1,234,5', date: '2026-13-41' };
  for (const [type, v] of Object.entries(ok)) assert.equal(checkValue({ name: 'x', type, label: 'X' }, v), '', type);
  for (const [type, v] of Object.entries(no)) assert.ok(checkValue({ name: 'x', type, label: 'X' }, v), type);
  assert.match(checkValue({ type: 'number', label: 'X', min: 1, max: 4 }, '9'), /entre 1 e 4/);
  assert.match(checkValue({ type: 'date', label: 'X', min: '2026-12-21' }, '2026-12-20'), /21\/12\/2026/);
  assert.match(checkValue({ type: 'file', label: 'X', maxMb: 1 }, [{ name: 'a.pdf', size: 3e6 }]), /1 MB/);
  assert.ok(validNif('123456789') && !validNif('000000000') && !validNif('12345678'));
});

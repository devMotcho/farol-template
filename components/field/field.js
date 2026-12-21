import { esc } from '../../js/core/dom.js';
/** Tipos de campo e os atributos que mostram o teclado e o preenchimento certos. */
export const TYPES = {
  text: 'type="text"',
  email: 'type="email" autocomplete="email" autocapitalize="none" spellcheck="false"',
  tel: 'type="tel" autocomplete="tel"',
  url: 'type="text" inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false"',
  password: 'type="password" autocapitalize="none" spellcheck="false"',
  number: 'type="text" inputmode="numeric"',
  money: 'type="text" inputmode="decimal"',
  postal: 'type="text" inputmode="numeric" autocomplete="postal-code"',
  nif: 'type="text" inputmode="numeric"',
  date: 'type="date"',
  time: 'type="time"',
  textarea: '', select: '', choice: '', checks: '', checkbox: '', file: 'type="file"',
};
const GROUPS = ['choice', 'checks'];
/** Conta como as pessoas contam: um emoji simples é um carácter. */
export const count = (text) => [...text].length;
const chars = (n) => `${n} ${n === 1 ? 'carácter' : 'caracteres'}`;
const number = (v) => (/^-?\d+([.,]\d+)?$/.test(v) ? Number(v.replace(',', '.')) : NaN);
const day = (iso) => iso.split('-').reverse().join('/');
const realDate = (v) => { const d = new Date(`${v}T00:00:00Z`); return !Number.isNaN(+d) && d.toISOString().startsWith(v); };
/** Confirma o algarismo de controlo de um NIF. */
export function validNif(v) {
  const n = v.replace(/\s/g, '');
  if (!/^[1-9]\d{8}$/.test(n)) return false;
  const rest = [...n.slice(0, 8)].reduce((sum, d, i) => sum + d * (9 - i), 0) % 11;
  return Number(n[8]) === (rest < 2 ? 0 : 11 - rest);
}
const between = (min, max, show = String) => (min != null && max != null ? `entre ${show(min)} e ${show(max)}` : min != null ? `a partir de ${show(min)}` : `até ${show(max)}`);
const outside = (n, { min, max }) => (min != null && n < min) || (max != null && n > max);
/** O contador aparece no texto longo, ou onde se pedir com counter. */
const counted = (s) => s.max != null && (s.counter ?? s.type === 'textarea');
const FORMATS = {
  email: (v) => (/^\S+@\S+\.\S{2,}$/.test(v) ? '' : 'O email parece incompleto. Exemplo: ana@exemplo.pt'),
  tel: (v) => (/^[+\d\s().-]+$/.test(v) && v.replace(/\D/g, '').length >= 9 ? '' : 'O telefone precisa de pelo menos 9 algarismos.'),
  url: (v) => (/^(https?:\/\/)?[^\s/:]+\.[^\s/:]{2,}([/:?#]\S*)?$/i.test(v) ? '' : 'O endereço parece incompleto. Exemplo: www.exemplo.pt'),
  postal: (v) => (/^\d{4}-?\d{3}$/.test(v) ? '' : 'O código postal tem 7 algarismos. Exemplo: 1000-205'),
  nif: (v) => (validNif(v) ? '' : 'Este NIF não é válido. Confirme os 9 algarismos.'),
  number: (v, s) => { const n = number(v); return Number.isNaN(n) ? 'Escreva só algarismos.' : outside(n, s) ? `Escreva um número ${between(s.min, s.max)}.` : ''; },
  money: (v, s) => { const n = number(v); return Number.isNaN(n) ? 'Escreva só o valor. Exemplo: 25,50' : outside(n, s) ? `Escreva um valor ${between(s.min, s.max, (x) => `${x} €`)}.` : ''; },
  date: (v, s) => (!realDate(v) ? 'Escolha uma data que exista.' : outside(v, s) ? `Escolha uma data ${between(s.min, s.max, day)}.` : ''),
  time: (v, s) => (outside(v, s) ? `Escolha uma hora ${between(s.min, s.max)}.` : ''),
};
const MISSING = { select: 'Escolha uma opção.', choice: 'Escolha uma opção.', checks: 'Escolha pelo menos uma opção.', checkbox: 'Marque esta caixa para continuar.', file: 'Escolha um ficheiro.', date: 'Escolha uma data.', time: 'Escolha uma hora.' };
/** Diz o que falta corrigir num campo. Vazio quando está certo. Função pura. */
export function checkValue(spec, value) {
  const { type = 'text', required, missing, label } = spec;
  const v = typeof value === 'string' && type !== 'password' ? value.trim() : value;
  if (!v || v.length === 0) return required ? missing ?? MISSING[type] ?? `Preencha o campo “${label}”.` : '';
  if (type === 'file') return spec.maxMb && v.some((f) => f.size > spec.maxMb * 1e6) ? `Escolha ficheiros até ${spec.maxMb} MB cada.` : '';
  if (typeof v !== 'string') return '';
  if (FORMATS[type]) return FORMATS[type](v, spec);
  const extra = count(value) - spec.max;
  if (extra > 0) return `Retire ${chars(extra)}.`;
  if (spec.min && count(v) < spec.min) return `Escreva pelo menos ${chars(spec.min)}.`;
  return '';
}
const star = '<span class="obrigatorio" aria-hidden="true">*</span>';
/** Legenda da estrela, uma vez no início do formulário. */
export const requiredNote = () => '<p class="nota">Os campos com <span class="obrigatorio">*</span> são obrigatórios.</p>';
/** Desenha um campo de qualquer tipo. Ver a tabela de opções no README. */
export function field(spec) {
  const { name, label, type = 'text', required, hint, placeholder, value = '', options = [], rows = 5, autocomplete, suffix = type === 'money' ? '€' : '', id = `campo-${name}` } = spec;
  const group = GROUPS.includes(type), one = type === 'checkbox', limit = counted(spec);
  const help = `${hint ? `${esc(id)}-ajuda ` : ''}${esc(id)}-erro`;
  const attrs = `name="${esc(name)}" aria-describedby="${help}"${required && !group ? ' required' : ''}`;
  const text = `${esc(label)}${required ? star : ''}`;
  const hintLine = hint ? `<p class="nota" id="${esc(id)}-ajuda">${esc(hint)}</p>` : '';
  const chosen = [value].flat().map(String);
  const foot = `<div class="campo-pe"><p class="erro" id="${esc(id)}-erro"></p>${limit ? `<span class="campo-contador" aria-hidden="true">${count(String(value))}/${Number(spec.max)}</span><span class="so-leitor" role="status"></span>` : ''}</div>`;
  if (group) {
    return `<fieldset class="campo-bloco" data-campo="${esc(name)}" aria-describedby="${help}"><legend>${text}${required ? '<span class="so-leitor"> (obrigatório)</span>' : ''}</legend>${hintLine}
      <div class="campo-opcoes">${options.map(([v, l]) => `<label class="opcao"><input type="${type === 'choice' ? 'radio' : 'checkbox'}" name="${esc(name)}" value="${esc(v)}"${required && type === 'choice' ? ' required' : ''}${chosen.includes(String(v)) ? ' checked' : ''}>${esc(l)}</label>`).join('')}</div>${foot}</fieldset>`;
  }
  if (one) return `<div class="campo-bloco" data-campo="${esc(name)}"><label class="opcao"><input type="checkbox" value="1" ${attrs}${value ? ' checked' : ''}><span>${text}</span></label>${hintLine}${foot}</div>`;
  const auto = autocomplete ? ` autocomplete="${esc(autocomplete)}"` : '', example = placeholder ? ` placeholder="${esc(placeholder)}"` : '';
  // autocomplete próprio substitui o do tipo; um atributo repetido seria ignorado.
  const kind = (TYPES[type] ?? TYPES.text).replace(autocomplete ? / autocomplete="[^"]*"/ : /$^/, '');
  const range = ['date', 'time'].includes(type) ? ['min', 'max'].filter((k) => spec[k]).map((k) => ` ${k}="${esc(spec[k])}"`).join('') : '';
  const guard = !FORMATS[type] && type !== 'file' && spec.max && !limit ? ` maxlength="${Number(spec.max)}"` : '';
  const files = type === 'file' ? `${spec.accept ? ` accept="${esc(spec.accept)}"` : ''}${spec.multiple ? ' multiple' : ''}` : '';
  const control = type === 'textarea' ? `<textarea id="${esc(id)}" rows="${Number(rows)}" ${attrs}${example}${auto}>${esc(value)}</textarea>`
    : type === 'select' ? `<select id="${esc(id)}" ${attrs}${auto}><option value="">${esc(placeholder ?? 'Escolha uma opção')}</option>${options.map(([v, l]) => `<option value="${esc(v)}"${chosen.includes(String(v)) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`
      : `<input id="${esc(id)}" ${kind} ${attrs}${type === 'file' ? files : ` value="${esc(value)}"${example}${auto}${range}${guard}`}>`;
  const side = type === 'password' ? `<button type="button" class="campo-ver" data-ver aria-pressed="false" aria-label="Mostrar ${esc(label.toLowerCase())}">Mostrar</button>` : suffix ? `<span class="campo-sufixo" aria-hidden="true">${esc(suffix)}</span>` : '';
  return `<div class="campo-bloco" data-campo="${esc(name)}"><label for="${esc(id)}">${text}</label>${hintLine}${side ? `<div class="campo-linha">${control}${side}</div>` : control}${foot}</div>`;
}
/**
 * Dá vida aos campos de um formulário: contador, erros e botão da palavra-passe.
 * rule(valores) devolve { campo: mensagem } para regras entre campos.
 * Devolve { check, values }. check() mostra os erros e devolve o primeiro campo errado, ou null.
 */
export function watchFields(form, specs, { rule = () => ({}) } = {}) {
  const byName = new Map(specs.map((s) => [s.name, s])), seen = new Set(), timers = new Map();
  const box = (name) => form.querySelector(`[data-campo="${CSS.escape(name)}"]`);
  const inputs = (name) => [...box(name).querySelectorAll('input,select,textarea')];
  const raw = ({ name, type }) => {
    const all = inputs(name);
    if (type === 'file') return [...all[0].files];
    if (type === 'checkbox') return all[0].checked;
    if (type === 'checks') return all.filter((i) => i.checked).map((i) => i.value);
    if (type === 'choice') return all.find((i) => i.checked)?.value ?? '';
    return all[0].value;
  };
  const values = () => Object.fromEntries(specs.map((s) => {
    const v = raw(s);
    if (['number', 'money'].includes(s.type)) return [s.name, v.trim() ? number(v.trim()) : null];
    return [s.name, typeof v === 'string' && s.type !== 'password' ? v.trim() : v];
  }));
  /** Mostra os erros dos campos indicados e devolve os nomes dos que estão errados. */
  const show = (names) => {
    const cross = rule(values());
    return names.filter((name) => {
      const text = checkValue(byName.get(name), raw(byName.get(name))) || cross[name] || '', line = box(name).querySelector('.erro');
      if (line.textContent !== text) line.textContent = text;
      if (byName.get(name).type !== 'choice') for (const i of inputs(name)) text ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid');
      return text;
    });
  };
  const recount = (name) => {
    const s = byName.get(name), n = count(raw(s)), left = s.max - n, out = box(name).querySelector('.campo-contador');
    out.textContent = `${n}/${s.max}`;
    out.classList.toggle('excedido', left < 0);
    // Quem ouve só é avisado perto do limite e quando pára de escrever.
    clearTimeout(timers.get(name));
    timers.set(name, setTimeout(() => { out.nextElementSibling.textContent = left < 0 ? `${chars(-left)} a mais` : left <= Math.max(10, s.max * 0.1) ? `Pode escrever mais ${chars(left)}` : ''; }, 800));
  };
  const nameOf = (e) => e.target.closest?.('[data-campo]')?.dataset.campo;
  // O navegador só mostra o cursor: numa caixa grande, o resto ficava atrás da barra de baixo.
  form.addEventListener('focusin', ({ target }) => { if (target.matches('textarea')) requestAnimationFrame(() => target.scrollIntoView({ block: 'nearest' })); });
  form.addEventListener('input', (e) => {
    const name = nameOf(e);
    if (!byName.has(name)) return;
    if (counted(byName.get(name))) recount(name);
    // Um erro já mostrado desaparece assim que se corrige. As regras entre campos podem mudar outros.
    if (seen.size) show([...seen]);
  });
  // Ao sair de um campo preenchido, avisa. Um campo vazio só é apontado ao enviar.
  form.addEventListener('focusout', (e) => {
    const name = nameOf(e);
    if (!byName.has(name) || box(name).contains(e.relatedTarget)) return;
    const v = raw(byName.get(name));
    if (v && v.length !== 0) { seen.add(name); show([name]); }
  });
  form.addEventListener('click', (e) => {
    const button = e.target.closest?.('[data-ver]');
    if (!button) return;
    const input = button.previousElementSibling, on = input.type === 'password';
    input.type = on ? 'text' : 'password';
    button.textContent = on ? 'Esconder' : 'Mostrar';
    button.setAttribute('aria-pressed', on);
  });
  return {
    values,
    check() {
      for (const name of byName.keys()) seen.add(name);
      const [first] = show([...byName.keys()]);
      return first ? inputs(first)[0] : null;
    },
  };
}

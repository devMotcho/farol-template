import { esc } from '../../js/core/dom.js';
import { checkValue, field, requiredNote, watchFields } from '../field/field.js';
const WAIT = 15000; // Tempo máximo para enviar, em milissegundos.
const CONTACTS = [
  { name: 'email', label: 'Email', type: 'email', placeholder: 'Ex.: ana@exemplo.pt' },
  { name: 'phone', label: 'Telefone', type: 'tel', placeholder: 'Ex.: 912 345 678' },
];
/** Os campos, por ordem. */
const fieldsFor = ({ subjects = [], service, message = '', example = '' } = {}) => [
  ...(!service && subjects.length ? [{ name: 'subject', label: 'Assunto', type: 'select', required: true, options: subjects.map((s) => [s, s]), value: subjects[0] }] : []),
  { name: 'name', label: 'Nome', required: true, missing: 'Escreva o seu nome.', placeholder: 'Ex.: Ana Silva', autocomplete: 'name', max: 80 },
  ...CONTACTS,
  { name: 'message', label: service ? 'Mensagem' : 'Como podemos ajudar?', type: 'textarea', required: true, missing: 'Escreva uma mensagem.', placeholder: example, max: 1500, value: message },
].map((f) => ({ ...f, id: `pedido-${f.name}` }));
/** Basta um dos contactos. */
const oneContact = ({ email, phone }) => (email || phone ? {} : { email: 'Indique um email ou um telefone, para receber a resposta.' });
/** Diz o que falta corrigir: { campo: mensagem }. Vazio quando está tudo certo. Função pura. */
export function checkRequest(values) {
  const clean = Object.fromEntries(['name', 'email', 'phone', 'message'].map((k) => [k, (values[k] ?? '').trim()])), cross = oneContact(clean);
  return Object.fromEntries(fieldsFor().map((f) => [f.name, checkValue(f, clean[f.name]) || cross[f.name]]).filter(([, text]) => text));
}
/**
 * options: { endpoint?, record?, subjects?, example?, service?: { id, name }, subject?, message?, action?, draft?, keep? }.
 * Sem endpoint, é uma demonstração: nada é enviado. Com service, não pergunta o assunto e usa subject.
 * draft: valores com que o formulário começa. keep(valores) recebe o que se vai escrevendo, para não se perder ao mudar de página; recebe null depois de enviado.
 * record({ subject, service, sent }) guarda o registo; devolve falso se não conseguiu. Nunca recebe nome, contactos nem mensagem.
 * Evento emitido: "enviado", com { service, sent } em detail. sent é falso na versão de demonstração.
 */
customElements.define('support-form', class extends HTMLElement {
  set options(options) {
    this.request = options;
    const { service, endpoint, action = 'Enviar pedido', draft = {}, keep } = options, specs = fieldsFor(options).map((f) => ({ ...f, value: draft?.[f.name] ?? f.value }));
    const draw = (...names) => specs.filter((f) => names.includes(f.name)).map(field).join('');
    this.innerHTML = `<form class="pedido" novalidate>
      ${endpoint ? '' : '<p class="demo">Versão de demonstração: nada é enviado.</p>'}
      ${requiredNote()}${draw('subject', 'name')}
      <fieldset class="pedido-contactos"><legend>Como quer receber a resposta?<span class="obrigatorio" aria-hidden="true">*</span><span class="so-leitor"> (obrigatório)</span></legend><p class="nota">Basta um dos dois.</p>${draw('email', 'phone')}</fieldset>
      ${draw('message')}
      <p class="erro pedido-falha" role="alert"></p><button class="botao">${endpoint ? esc(action) : 'Guardar pedido'}</button><p class="so-leitor" data-envio role="status"></p></form>`;
    const form = this.firstChild, watched = watchFields(form, specs, { rule: oneContact });
    form.addEventListener('input', () => keep?.(watched.values()));
    form.addEventListener('submit', (e) => { e.preventDefault(); this.send(form, watched, service); });
  }
  async send(form, watched, service) {
    const button = form.querySelector('.pedido > .botao'), failure = form.querySelector('.pedido-falha'), status = form.querySelector('[data-envio]'), { endpoint, record } = this.request;
    if (button.getAttribute('aria-disabled')) return; // Já está a enviar.
    failure.textContent = '';
    const first = watched.check();
    if (first) return first.focus();
    const { subject = this.request.subject ?? '', name, email, phone, message } = watched.values();
    const label = button.textContent, limit = AbortSignal.timeout(WAIT);
    // aria-disabled, e não disabled: o foco continua no botão enquanto se espera.
    button.setAttribute('aria-disabled', 'true');
    try {
      if (endpoint) {
        button.textContent = status.textContent = 'A enviar…';
        const res = await fetch(endpoint, { method: 'POST', signal: limit, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject, name, email, phone, message, service: service?.id ?? null }) });
        if (!res.ok) throw new Error(`Apoio: ${res.status}`);
      }
      const kept = record?.({ subject, service, sent: !!endpoint }) ?? false;
      this.request.keep?.(null);
      this.innerHTML = `<div class="pedido-feito"><h2 tabindex="-1">${endpoint ? 'Pedido enviado' : 'Nada foi enviado'}</h2><p>${endpoint ? 'A resposta chega ao contacto que indicou.' : `Esta é uma versão de demonstração. ${kept ? 'Ficou só um registo neste dispositivo, com o assunto e a data' : 'Este navegador não permite guardar o registo'}. O nome, os contactos e a mensagem não foram guardados.`}</p></div>`;
      this.dispatchEvent(new CustomEvent('enviado', { bubbles: true, detail: { service, sent: !!endpoint } }));
      this.querySelector('h2').focus();
    } catch (e) {
      console.error(e);
      failure.textContent = `${limit.aborted ? 'O envio está a demorar demasiado.' : 'O pedido não foi enviado.'} O que escreveu continua aqui. Verifique a ligação e tente novamente.`;
      button.textContent = label;
      status.textContent = '';
      button.removeAttribute('aria-disabled');
    }
  }
});

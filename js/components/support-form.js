import { config } from '../config.js';
import { data } from '../core/data.js';
import { esc } from '../core/dom.js';
import { store } from '../core/store.js';
customElements.define('support-form', class extends HTMLElement {
  connectedCallback() {
    const service = data.listings.find((l) => l.id === this.getAttribute('servico'));
    this.innerHTML = `<form class="pedido"><h2>${service ? `Pedir contacto: ${esc(service.name)}` : 'Fazer um pedido'}</h2>
      ${config.support.endpoint ? '' : '<p class="demo">Versão de demonstração: o pedido fica só neste dispositivo e não é enviado.</p>'}
      <label class="campo">Assunto<select name="subject"><option>Encontrar um serviço</option><option${service ? ' selected' : ''}>Contacto com um prestador</option><option>Problema no site</option><option>Outro assunto</option></select></label>
      <label class="campo">Nome<input name="name" autocomplete="name" required maxlength="80"></label>
      <label class="campo">Email<input name="email" type="email" autocomplete="email" required maxlength="120"></label>
      <label class="campo">Como podemos ajudar?<textarea name="message" rows="5" required maxlength="1500">${service ? esc(`Gostaria de ser contactado sobre: ${service.summary}.`) : ''}</textarea></label>
      <p class="erro" role="alert"></p><button class="botao">${config.support.endpoint ? 'Enviar pedido' : 'Guardar pedido'}</button></form>`;
    this.firstChild.addEventListener('submit', (e) => { e.preventDefault(); this.send(e.target, service); });
  }
  async send(form, service) {
    const button = form.querySelector('button'), error = form.querySelector('.erro');
    const request = { ...Object.fromEntries(new FormData(form)), service: service?.id ?? null };
    button.disabled = true; error.textContent = '';
    try {
      if (config.support.endpoint) {
        const res = await fetch(config.support.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
        if (!res.ok) throw new Error(`Apoio: ${res.status}`);
      }
      // O histórico local não guarda nome, email nem mensagem.
      const kept = store.addRequest({ subject: request.subject, service: service?.name ?? '', date: new Date().toISOString(), sent: !!config.support.endpoint });
      const text = config.support.endpoint ? 'Pedido enviado.' : kept ? 'Registo guardado neste dispositivo. Nada foi enviado.' : 'Este navegador não permite guardar. O registo desaparece ao fechar a página.';
      this.innerHTML = `<div class="pedido" role="status"><h2 tabindex="-1">${text}</h2><a class="ligacao" href="#/">Voltar ao início</a></div>`;
      this.querySelector('h2').focus();
    } catch (e) { console.error(e); error.textContent = 'O pedido não foi enviado. Verifique a ligação e tente novamente.'; button.disabled = false; }
  }
});

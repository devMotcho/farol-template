// Tudo o que muda de empresa para empresa começa aqui.
export const config = {
  brand: { name: 'Farol', tagline: 'Serviços perto de si' },
  // Contactos vazios não aparecem na página. Preencha com os dados reais.
  support: { phone: '', email: '', whatsapp: '', hours: 'Dias úteis, das 9h às 18h', endpoint: '' },
  // Páginas legais do rodapé: { label: 'Privacidade', href: 'https://…' }
  legal: [],
  // Sem endpoint, o assistente responde no próprio dispositivo, por regras.
  assistant: { name: 'Assistente Farol', endpoint: '' },
  defaults: { theme: 'mare', mode: 'auto', radius: 'medio', text: 'normal', brandColor: '' },
};

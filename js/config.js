// Tudo o que muda de empresa para empresa começa aqui.
export const config = {
  id: 'farol', // Prefixo do que se guarda no dispositivo. Mudá-lo depois de publicar apaga guardados e preferências.
  brand: { name: 'Farol', tagline: 'Serviços perto de si' },
  timeZone: 'Europe/Lisbon', // Para os horários; um prestador pode ter o seu.
  // Contactos vazios não aparecem na página. Preencha com os dados reais.
  support: {
    phone: '', email: '', whatsapp: '', hours: 'Dias úteis, das 9h às 18h', week: { days: [1, 2, 3, 4, 5], from: 9, to: 18 }, // hours é o texto; week diz se está aberto agora.
    endpoint: '',
    title: 'Apoio ao cliente',
    action: 'Falar com o apoio',
    subjects: ['Encontrar um serviço', 'Pedido a um prestador', 'Problema no site', 'Outro assunto'],
    example: 'Ex.: Procuro um pintor em Setúbal e não encontro nenhum.',
  },
  // Pedido de contacto a um prestador. trade é a especialidade, ou vazio.
  contact: {
    action: 'Pedir contacto',
    title: (name) => `Pedir contacto a ${name}`,
    subject: 'Contacto com um prestador', // Vai no pedido enviado ao servidor.
    message: (name, trade) => `Olá! Procuro ajuda${trade ? ` com ${trade.toLowerCase()}` : ''} e gostaria de falar com ${name}. Podem contactar-me para combinarmos os detalhes e o preço?`,
  },
  // O que o negócio oferece: [singular, plural].
  words: { item: ['prestador', 'prestadores'], category: ['Serviço', 'Serviços'] },
  // Textos da caixa de pesquisa.
  search: { example: 'Ex.: guitarra', allCategories: 'Todos os serviços' },
  // Formas de atendimento, com os mesmos nomes de modes em data/listings.json.
  // words: como as pessoas as escrevem na pesquisa, uma palavra cada. A primeira é a que o site usa quando escreve uma pesquisa.
  modes: {
    presencial: { name: 'Nas instalações', text: 'É recebido no espaço do prestador.', words: ['presencial', 'presenciais'] },
    domicilio: { name: 'Ao domicílio', text: 'O prestador vai até si.', words: ['domicílio', 'domicílios'] },
    online: { name: 'Online', text: 'À distância, por chamada ou mensagem.', words: ['online'] },
  },
  // Tipos de parceiro, pela ordem em que aparecem: valor de kind em data/partners.json e nome do grupo.
  partnerKinds: { parceiro: 'Parceiros', associado: 'Associados' },
  // Endereços https das lojas. Vazios, aparecem como “Em breve”.
  app: { ios: '', android: '' },
  // Redes: instagram, facebook, linkedin, youtube, tiktok. Retire as que não usar. Sem href, aparecem como “Em breve”.
  social: [
    { network: 'instagram', handle: '', text: 'Trabalhos e bastidores', href: '' },
    { network: 'facebook', handle: '', text: 'Novidades por zona', href: '' },
    { network: 'youtube', handle: '', text: 'Pequenas reparações explicadas', href: '' },
  ],
  // Páginas legais do rodapé: { label: 'Privacidade', href: 'https://…' }
  legal: [],
  // Mapa. home: o que se vê sem resultados. credit: menção obrigatória dos limites (CC BY 4.0). Ver docs/MAPA.md.
  map: {
    home: { south: 36.9, west: -9.6, north: 42.2, east: -6.1 },
    credit: 'Fonte: DGT, CAOP 2025 (CC BY 4.0), limites simplificados',
    endpoint: '', // Servidor seu para moradas exatas. Vazio: só concelhos e freguesias, no próprio dispositivo.
  },
  // Avaliações e perguntas em cada ficha. Formatos e deveres legais em docs/AVALIACOES.md.
  reviews: {
    endpoint: '', // Vazio: mostra data/reviews.json e o que se escrever fica só no dispositivo.
    example: 'Avaliações de exemplo: as pessoas, as perguntas e os textos são fictícios.', // Aparece enquanto se mostrar data/reviews.json.
    checks: 'Não confirmamos se quem escreve recorreu ao prestador.', // Diga se e como confirma. É obrigatório na União Europeia.
    verified: '', // Texto junto de uma avaliação confirmada, como 'Pedido feito no Farol'. Só se confirmar mesmo.
  },
  // Sem endpoint, o assistente responde no próprio dispositivo, por regras.
  assistant: {
    name: 'Assistente Farol',
    endpoint: '',
    greeting: 'O que precisa de resolver?',
    intro: 'Diga o serviço e a zona. Eu procuro por si.',
    // Perguntas prontas, com um ícone de js/core/icons.js. Escolha das que têm resultados.
    suggestions: [
      { text: 'Canalizador em Lisboa', icon: 'casa' },
      { text: 'Explicações online', icon: 'livro' },
      { text: 'Alguém para passear o cão', icon: 'pata' },
      { text: 'Fotógrafo para um casamento', icon: 'festa' },
    ],
  },
  defaults: { theme: 'mare', mode: 'auto', radius: 'medio', text: 'normal', brandColor: '' },
};

const paths = {
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  inicio: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', pesquisar: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  guardar: '<path d="M6 3h12v18l-6-4-6 4z"/>', apoio: '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  assistente: '<path d="M12 3v4M5 7h14v11H5zM2 11v4M22 11v4M9 12v1M15 12v1"/>', tema: '<path d="M12 3a9 9 0 1 0 0 18z"/><circle cx="12" cy="12" r="9"/>',
  fechar: '<path d="m5 5 14 14M19 5 5 19"/>', filtros: '<path d="M3 7h10M19 7h2M3 17h2M11 17h10"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
  seta: '<path d="M4 12h15M13 6l6 6-6 6"/>', local: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  casa: '<path d="M14 6a5 5 0 0 0-6 6l-5 5 4 4 5-5a5 5 0 0 0 6-6l-3 3-4-4z"/>', livro: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
  ecra: '<path d="M3 4h18v12H3zM9 20h6M12 16v4"/>', festa: '<path d="m4 20 5-12 7 7zM14 7c0-3 3-2 3-5M17 11c2-2 3 0 5-1"/>',
  pata: '<path d="M7 17c0-3 2-5 5-5s5 2 5 5-3 3-5 3-5 0-5-3z"/><circle cx="5" cy="11" r="1.5"/><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="19" cy="11" r="1.5"/>',
  roda: '<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="m6 16 4-8h5l3 8M10 8l4 8H6M14 5h3"/>',
  pausa: '<path d="M8 5v14M16 5v14"/>', mover: '<path d="M8 5v14l11-7z"/>',
  telefone: '<path d="M6 3h3l2 5-2.5 2a12 12 0 0 0 5.5 5.5l2-2.5 5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"/>', correio: '<path d="M3 5h18v14H3zM3 7l9 6 9-6"/>',
  grelha: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>', lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M10.500 7.500v6M7.500 10.500h6"/>', partilhar: '<path d="M12 15V3M7.500 7 12 2.500 16.500 7M8 11H5v10h14V11h-3"/>',
  // Mapa
  mapa: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"/>', lista: '<path d="M4 6h16M4 12h16M4 18h16"/>', menos: '<path d="M5 12h14"/>', enquadrar: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2.5"/>', mover: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', reduzir: '<path d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7"/>',
  // Conversa
  nova: '<path d="M12 5v14M5 12h14"/>', conversas: '<path d="M4 6h16M4 12h16M4 18h9"/>', ampliar: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
  cima: '<path d="m6 14 6-6 6 6"/>', baixo: '<path d="m6 10 6 6 6-6"/>', voltar: '<path d="M20 12H5M11 6l-6 6 6 6"/>', enviar: '<path d="M12 19V5M6 11l6-6 6 6"/>', parar: '<path d="M7 7h10v10H7z" fill="currentColor"/>',
  copiar: '<path d="M9 9h11v11H9zM15 9V4H4v11h5"/>', certo: '<path d="m5 12.5 4.5 4.5L19 7"/>', repetir: '<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5"/>', editar: '<path d="m4 20 1-5L16 4l4 4L9 19zM13.5 6.5l4 4"/>', apagar: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  estrela: '<path d="m12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.1l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z"/>', responder: '<path d="M10 6 4 12l6 6M4 12h9c4 0 7 2 7 6"/>', denunciar: '<path d="M5 21V4M5 4h13l-3 4.5 3 4.5H5"/>',
  util: '<path d="M8 11v9H4v-9zM8 11l4-8c2 0 3 1 3 3l-1 4h6l-2 10H8"/>', inutil: '<path d="M16 13V4h4v9zM16 13l-4 8c-2 0-3-1-3-3l1-4H4L6 4h10"/>',
};
export const icon = (name) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${paths[name] ?? ''}</svg>`;

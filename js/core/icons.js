const paths = {
  inicio: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', pesquisar: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  guardar: '<path d="M6 3h12v18l-6-4-6 4z"/>', apoio: '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  assistente: '<path d="M12 3v4M5 7h14v11H5zM2 11v4M22 11v4M9 12v1M15 12v1"/>', tema: '<path d="M12 3a9 9 0 1 0 0 18z"/><circle cx="12" cy="12" r="9"/>',
  fechar: '<path d="m5 5 14 14M19 5 5 19"/>', filtros: '<path d="M3 7h10M19 7h2M3 17h2M11 17h10"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
  seta: '<path d="M4 12h15M13 6l6 6-6 6"/>', local: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  casa: '<path d="M14 6a5 5 0 0 0-6 6l-5 5 4 4 5-5a5 5 0 0 0 6-6l-3 3-4-4z"/>', livro: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
  ecra: '<path d="M3 4h18v12H3zM9 20h6M12 16v4"/>', festa: '<path d="m4 20 5-12 7 7zM14 7c0-3 3-2 3-5M17 11c2-2 3 0 5-1"/>',
  pata: '<path d="M7 17c0-3 2-5 5-5s5 2 5 5-3 3-5 3-5 0-5-3z"/><circle cx="5" cy="11" r="1.5"/><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="19" cy="11" r="1.5"/>',
  roda: '<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="m6 16 4-8h5l3 8M10 8l4 8H6M14 5h3"/>',
};
export const icon = (name) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${paths[name] ?? ''}</svg>`;

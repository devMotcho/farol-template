/** Como começa um endereço de dentro do site. As páginas estão em js/routes.js. */
export const ROOT = '#/';
/** Diz se uma ligação fica dentro do site. */
export const isInternal = (href) => String(href ?? '').startsWith(ROOT);

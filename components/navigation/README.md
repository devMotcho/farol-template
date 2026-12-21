# Navegação

Leva às páginas principais e ao apoio.

[Ver exemplo no catálogo](../../catalogo.html#navigation) (com o servidor local ligado)

## Quando usar

- **Use:** Uma vez, na estrutura do site.
- **Evite:** Dentro de uma página.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `<app-header>` | elemento | Cabeçalho e menu de computador |
| `<app-tabbar>` | elemento | Barra inferior de telemóvel |
| `<app-footer>` | elemento | Rodapé e botão flutuante do assistente |
| `menu` | propriedade | O mesmo objeto para os três, no formato abaixo |
| `count` | propriedade | Número nos itens com `counter` |
| `rota` | evento que ouve | No `document`, com o `id` da página atual em `detail` |
| `data-tapa-flutuante` | atributo | Num elemento da página: enquanto está à vista, o botão flutuante esconde-se |

| Campo de `menu` | Conteúdo |
|---|---|
| `brand`, `home` | `{ name, tagline? }` e o endereço do símbolo |
| `links` | `[{ id, label, href, icon, counter? }]`. A barra ajusta as colunas |
| `support` | `{ label, href, menu? }`, opcional. `menu` são as opções do [menu de apoio](../help-menu/README.md) |
| `sidebar`, `assistant`, `theme` | Textos dos botões que abrem esses painéis. Sem texto, não há botão |
| `footer` | `{ title, hours?, phone?, email?, legal? }`, opcional |

Neste site, as páginas vêm de `js/routes.js`, e `startShell()`, em `js/wiring.js`, liga tudo.

## Exemplo

```js
document.querySelectorAll('app-header, app-tabbar, app-footer').forEach((el) => {
  el.menu = { brand: { name: 'Maré Baixa' }, home: '/', links: [{ id: 'livros', label: 'Livros', href: '/livros', icon: 'livro' }] };
});
document.dispatchEvent(new CustomEvent('rota', { detail: 'livros' }));
```

## Estados

Página atual, contador de guardados e botão flutuante escondido.

| Ecrã | Onde está o assistente |
|---|---|
| Até 900 px | Barra inferior |
| De 900 a 1280 px, ou com menos de 400 px de altura | Menu “Apoio”, no cabeçalho |
| A partir de 1280 px | Menu “Apoio” e botão flutuante, na margem livre |

## Usabilidade

- No telemóvel, os destinos ficam ao alcance do polegar.
- Ícone e texto aparecem juntos.
- Os destinos ficam ao centro, sem caixas. Ao passar o rato ou com o teclado, cresce uma linha clara; a página atual tem a linha cheia e o nome a negrito.
- O menu não se mexe ao mudar de página: o lugar do negrito já está guardado.
- Com `support.menu`, “Apoio” sai do centro e abre as formas de contacto à direita. Sem ele, há um botão com a ligação. “Pedir contacto” fica reservado para um prestador.
- A posição é igual em todas as páginas.
- O botão flutuante só existe onde há margem para ele, por isso nunca tapa uma ação.
- Com menos de 400 px de altura, o cabeçalho e a barra deixam de estar presos e a página ocupa o ecrã todo.

## Acessibilidade

- O símbolo segue as cores do tema; `assets/icon.svg` continua a ser o ícone da app.
- `aria-current` indica a página atual.
- Cada zona de navegação tem nome próprio.
- Os nomes da barra têm 12 px e aumentam com o tamanho do texto.
- O foco do teclado para sempre entre o cabeçalho e a barra (`scroll-padding` em `css/base.css`).

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/navigation/`, `components/help-menu/`, `components/tag/`, `components/illustration/`, `components/button/`.
- **Entra:** `menu`, `count` e o evento `rota`.
- **Sai:** eventos `abrir:menu`, `abrir:assistente` e `abrir:tema`, no `document`. São emitidos ao tocar em qualquer `data-abrir` da página.

O símbolo é o `brandMark()` de `components/illustration/illustration.js`; troque-o pelo da nova marca.

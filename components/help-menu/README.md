# Menu de apoio

Mostra as formas de falar com a equipa sem sair da página.

[Ver exemplo no catálogo](../../catalogo.html#help-menu) (com o servidor local ligado)

## Quando usar

- **Use:** No cabeçalho de computador, uma vez.
- **Evite:** No telemóvel. Aí, a barra inferior já tem o assistente e o apoio.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `<help-menu>` | elemento | Botão e painel |
| `options` | propriedade | `{ label, title, id?, hours?, status?, options }` |
| `status` | função | Devolve `{ open, text }`. É pedida sempre que o painel abre |
| `id` | texto | Página de apoio. Com ela aberta, o botão fica marcado |

Cada opção é `{ icon, label, note?, href }`, para uma ligação, ou `{ icon, label, note?, open }`, para abrir um painel.

## Exemplo

```js
menu.options = {
  label: 'Apoio', title: 'Como prefere falar connosco?', hours: 'Dias úteis, das 9h às 18h',
  options: [{ icon: 'correio', label: 'Escrever à equipa', href: '/apoio' }],
};
```

## Estados

Fechado, aberto, equipa disponível ou não, e página atual.

## Usabilidade

- Abre com um clique, não ao passar o rato: não aparece sem querer.
- Mostra só os contactos que existem. O que está vazio em `support`, no `js/config.js`, não aparece.
- O assistente vem primeiro, porque responde a qualquer hora.
- Fecha ao escolher, ao clicar fora ou com Escape.

## Acessibilidade

- Usa `popover`, do próprio navegador: diz se está aberto e devolve o foco ao botão.
- O estado da equipa tem texto, e não só cor.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/help-menu/`, `components/tag/`.
- **Entra:** `options`.
- **Sai:** o evento `abrir:nome`, no `document`, quando uma opção tem `open`. É a navegação que o emite; sem ela, trate do clique em `data-abrir`.

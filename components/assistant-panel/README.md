# Assistente

Abre a conversa num painel, por cima de qualquer página.

[Ver exemplo no catálogo](../../catalogo.html#assistant-panel) (com o servidor local ligado)

## Quando usar

- **Use:** Para quem prefere descrever o que precisa, sem sair da página.
- **Evite:** Como única forma de obter apoio.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `data-abrir="assistente"` | atributo | Abre o painel |
| `abrir:assistente` | evento em `document` | Abre o painel a partir de código |
| `ask(texto)` | método | Abre o painel e envia uma pergunta |
| `setup` | propriedade | `{ title, session, options, page }`: título, conversa, textos e endereço em ecrã inteiro. Define-se uma vez; no site é `js/wiring.js` que o faz |

A conversa é o componente [Conversa](../chat/README.md).

## Exemplo

```html
<button data-abrir="assistente">Assistente</button>
```

## Estados

Fechado e aberto. Dentro da página do assistente não abre: leva ao campo de mensagem. Os estados da conversa estão em [Conversa](../chat/README.md).

## Usabilidade

- O botão de ampliar abre a mesma conversa em ecrã inteiro, no mesmo ponto de leitura, mesmo a meio de uma resposta.
- Fechar o painel não interrompe a resposta.
- Se a resposta demorar mais de 0,3 segundos, aparece um sinal discreto. Pode continuar a escrever a pergunta seguinte.
- Ao fim de 15 segundos sem novidades desiste, explica porquê e oferece **Tentar de novo** e o apoio.

## Acessibilidade

- O foco entra no campo de mensagem e volta ao botão que abriu o painel.
- O início e o fim da resposta são anunciados, uma vez cada.
- Em ecrãs muito baixos, o espaço fica para a conversa.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/assistant-panel/`, `components/chat/`, `components/reveal/`, `components/panel/`, `components/illustration/`, `components/button/`, `js/core/chat-markdown.js`, `js/core/links.js`.

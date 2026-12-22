# Conversa

Pergunta e resposta, com o texto a chegar aos poucos.

[Ver exemplo no catálogo](../../catalogo.html#chat) (com o servidor local ligado)

O comportamento, as regras numeradas e o formato do servidor estão em [CHAT.md](../../docs/CHAT.md).

## Quando usar

- **Use:** No assistente, em painel ou em ecrã inteiro.
- **Evite:** Para recolher dados pessoais ou pedidos formais; use o [pedido de apoio](../support-form/README.md).

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `<chat-view>` | elemento | A conversa: mensagens, saltos e campo |
| `<chat-list>` | elemento | Conversas guardadas. Emite `escolhida` |
| `<chat-page>` | elemento | Ecrã inteiro: lista e conversa |
| `session` | propriedade dos três | Conversa a mostrar, de `createSession()`. Obrigatória |
| `options` | propriedade de `<chat-view>` e `<chat-page>` | `{ greeting, intro, suggestions: [{ text, icon }], note, help: { label, href } }`, tudo opcional |
| `sair` | evento de `<chat-page>` | Tocou-se em voltar, no telemóvel |
| `view.ask(texto)` | método | Envia uma pergunta |
| `createSession({ saved, reply })` | função | Cria uma conversa à parte, em `js/core/chat-session.js` |
| `createWriter(elemento)` | função | Escreve Markdown palavra a palavra, sem usar HTML recebido |

Defina `session` e `options` antes de juntar o elemento à página. O componente não conhece os dados, a configuração nem as rotas do site: `chat` e `chatOptions()`, em `js/core/chat-session.js`, dão as do Farol.

| Ficheiro | Responsabilidade |
|---|---|
| `chat.js` | Interface e teclado |
| `writer.js` | Ritmo e escrita do texto |
| `scroller.js` | Pergunta presa, saltos e acompanhamento |
| `keyboard.js` | Medidas com o teclado do telemóvel aberto |

## Exemplo

```js
const view = document.createElement('chat-view');
view.session = createSession({ saved: memoryStore(), reply: streamReply });
view.options = { greeting: 'Como posso ajudar?', suggestions: [{ text: 'Canalizador em Lisboa', icon: 'casa' }] };
container.append(view); // O contentor precisa de altura definida.
```

## Estados

Vazia, à espera, a responder, completa, interrompida, com falha, a editar a última pergunta e sem armazenamento.

## Usabilidade

- A pergunta sobe para o topo e a resposta cresce por baixo. Nada puxa quem está a ler.
- **Pergunta anterior**, **Pergunta seguinte** e **Ir para o fim** têm uma linha própria e nunca tapam o texto.
- Só **Enviar** usa a cor de destaque. As outras ações são ícones discretos, com `.botao-discreto`, do [botão](../button/README.md).
- Apagar uma conversa pede confirmação no próprio sítio.
- A resposta é texto aberto, com cerca de 65 caracteres por linha.

## Acessibilidade

- Anuncia “A responder” e “Resposta completa” uma vez, e não cada palavra.
- Cada pergunta é um título, para se saltar entre elas com um leitor de ecrã.
- Se um botão usado desaparece, o foco passa para a conversa. Durante a resposta, o foco não muda.
- Botões sem efeito no momento usam `aria-disabled` e mantêm o foco.
- Com movimento reduzido, o texto entra por frases e os saltos são imediatos.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/chat/`, `components/reveal/`, `components/panel/`, `components/illustration/`, `components/button/`, `js/core/chat-markdown.js`, `js/core/links.js`.

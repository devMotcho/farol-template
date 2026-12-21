# Chat do assistente

Como se comporta a conversa e porquê.

## O que aprendemos com outros

| Fonte | O que diz | O que fazemos |
|---|---|---|
| [assistant-ui](https://www.assistant-ui.com/elements/scroll-anchor), [shadcn](https://ui.shadcn.com/docs/components/message-scroller) | A pergunta nova pode ficar presa perto do topo, com a resposta a crescer por baixo | É o nosso comportamento base |
| [MUI X Chat](https://mui.com/x/react-chat/behavior/scrolling/) | O deslize automático para quando a pessoa se afasta do fim | Nunca puxamos quem está a ler |
| [AI SDK](https://ai-sdk.dev/docs/reference/ai-sdk-core/smooth-stream), [Streamdown](https://streamdown.ai/docs/animation), [LibreChat](https://www.librechat.ai/docs/features/smooth_streaming) | Libertar o texto palavra a palavra e esbater cada uma | Fila de palavras com esbatimento |
| [Chrome](https://developer.chrome.com/docs/ai/render-llm-responses) | Acrescentar em vez de redesenhar; tratar a resposta como conteúdo não fiável | Blocos prontos não se redesenham; nada entra como HTML |
| [MUI X Chat, acessibilidade](https://mui.com/x/react-chat/accessibility/) | Anunciar “a responder” e “completa” uma vez, nunca palavra a palavra | Uma zona de estado separada |
| [Nielsen Norman Group](https://nngroup.com/articles/ai-chatbots-design-guidelines) | Sugestões como botões, no início e depois da resposta | Sugestões nos dois momentos |

## Duas formas

- **Painel:** abre por cima da página, pelo botão do assistente.
- **Ecrã inteiro:** `#/assistente`, com a lista de conversas. O botão de ampliar leva a conversa consigo, mesmo a meio de uma resposta.

As duas mostram a mesma conversa e usam o mesmo componente, [Conversa](../components/chat/README.md). O painel abre em qualquer página; dentro de `#/assistente`, o mesmo botão leva ao campo de mensagem. No telemóvel, o ecrã inteiro esconde as barras do site e tem o seu botão de voltar.

O painel e a página leem de `js/core/chat-session.js`. A resposta pertence à conversa, não ao ecrã: fechar o painel, mudar de página ou abrir outra conversa não a interrompe.

## Regras

### Deslize

1. Ao enviar, a pergunta sobe para o topo da zona, com 16 px de folga. A resposta cresce por baixo. O esbatimento do topo cabe nessa folga.
2. O chat não segue o texto. Se a pessoa deslizar, nada a puxa.
3. Quando há texto novo abaixo, aparece **Ir para o fim**. Só ao tocar aí passa a acompanhar, até a pessoa deslizar para cima.
4. **Pergunta anterior** e **Pergunta seguinte** saltam entre perguntas. Têm uma linha própria, por isso não tapam o texto.
5. O deslize dura no máximo 300 ms.

### Texto a chegar

6. O texto entra palavra a palavra. Cada uma esbate em 240 ms e desce 4 px até ao lugar.
7. O ritmo adapta-se: se houver muito texto em espera, acelera. Nunca fica mais de 1 segundo atrás do que já chegou. Só esperam os símbolos por completar, como uma ligação a meio ou a primeira linha de uma tabela.
8. Antes da primeira palavra, um sinal discreto mostra que está a responder. Aparece após 300 ms de espera.
9. Títulos, listas, tabelas e código formam-se enquanto chegam, sem mostrar símbolos soltos.
10. Uma palavra já mostrada não muda de sítio nem volta a animar.

### Controlo

11. Enquanto responde, **Enviar** passa a **Parar**. O texto recebido fica.
12. Numa resposta: copiar, útil ou não útil. Na última, também gerar de novo e editar a pergunta; ambos substituem a resposta. A opinião fica só no dispositivo.
13. Enter envia e Shift+Enter muda de linha. Em ecrã tátil, Enter muda de linha. A meio de uma composição de texto, Enter não envia.
14. O campo cresce até 6 linhas e guarda o rascunho.
15. Seta para cima com o campo vazio edita a última pergunta.
16. Se a ligação cair, o texto recebido fica e aparece **Tentar de novo**. O mesmo acontece ao fim de 15 segundos sem chegar nada, ou se a resposta acabar sem `event: fim`.

### Honestidade e privacidade

17. Sem servidor, a resposta longa diz **Resposta de exemplo**. Os resultados que indica são os da pesquisa do site; os conselhos são gerais.
18. As conversas ficam só neste dispositivo, no máximo 20, e apagam-se uma a uma ou todas. Ao passar das 20, sai a mais antiga. Com um servidor ligado, as perguntas são enviadas para ele.

### Acessibilidade

19. O leitor de ecrã ouve “A responder” e “Resposta completa”, uma vez cada.
20. Com movimento reduzido, o texto entra por frases, sem esbater nem deslizar.
21. Tudo se faz por teclado. O foco nunca muda sozinho durante a resposta.

## Ligar um servidor

`config.assistant.endpoint` recebe um POST e pode responder de duas formas: JSON, como em [Assistente e apoio](ASSISTENTE-E-APOIO.md), ou `text/event-stream`. O pedido leva a pergunta e as mensagens anteriores da mesma conversa:

```json
{ "message": "E aos sábados?", "history": [{ "role": "user", "text": "Canalizador em Lisboa" }, { "role": "assistant", "text": "Encontrei…" }] }
```

A resposta em eventos:

```text
event: texto
data: {"text":"Encontrei "}

event: acao
data: {"label":"Ver resultados","href":"#/pesquisar?q=canalizador"}

event: sugestao
data: {"text":"E aos sábados?"}

event: fim
data: {}
```

`event: erro` com `{"message":"…"}` termina a resposta com aviso. Sem servidor, o exemplo gera este mesmo formato no dispositivo, por isso o caminho testado é o que será usado.

**Texto aceite:** um subconjunto de Markdown, com títulos, parágrafos, listas, citações, tabelas, código, negrito, itálico e ligações. HTML aparece como texto. As ligações só funcionam para `#/…` e `https://`; as de `acao`, só para `#/…`. De uma imagem mostra-se a descrição.

## Mudar para outro negócio

| O quê | Onde |
|---|---|
| Nome, saudação e perguntas prontas | `assistant`, em `js/config.js` |
| Textos da resposta de exemplo e conselhos por categoria | `TEXTS`, em `js/core/chat-example.js` |

## Limites conhecidos

- Depois de uma pausa longa a meio de uma palavra, a parte que chegou é mostrada. Se a palavra continuar e não couber na linha, passa inteira para a seguinte.
- Fechar ou recarregar a página interrompe a resposta. O texto recebido fica, com **Tentar de novo**.

# Comentários

Um fio de textos de várias pessoas, com respostas a um nível.

[Ver exemplo no catálogo](../../catalogo.html#comments) (com o servidor local ligado)

As regras e o formato do servidor estão em [AVALIACOES.md](../../docs/AVALIACOES.md).

## Quando usar

- **Use:** Para perguntas a um prestador, ou comentários a um conteúdo.
- **Evite:** Para uma conversa privada ou com resposta imediata; use a [conversa](../chat/README.md). Com notas, use as [avaliações](../reviews/README.md).

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `session` | propriedade | De `createThread()`, em `js/core/reviews-session.js`. Obrigatória |
| `options` | propriedade | Ver abaixo. Tudo opcional |
| `filter` | propriedade | `{ keep(entrada), text, clear() }`, ou `null` |
| `write()` | método | Abre o formulário |

| Opção | Descrição |
|---|---|
| `texts` | Substitui qualquer texto de `TEXTS`, em `comments.js` |
| `name()` | Nome a propor no formulário |
| `textRequired` | `false` se o texto principal for opcional |
| `fields` | Campos antes do texto: `[{ spec, draw(valor, id) }]`. `spec` é de [Campo](../field/README.md) |
| `badge(entrada)` | HTML de confiança por baixo do nome |
| `verified` | Texto junto de uma entrada confirmada |
| `help` | `{ label, href }`, depois de uma denúncia que ficou só no dispositivo |

`createThread({ items, saved, remote, rated, single, longest })`: `items` são as entradas da página; `saved` guarda no dispositivo, no formato de `memoryThread()`; `remote` fala com um servidor, de `createRemote()`.

Defina `session` e `options` antes de juntar o elemento à página.

## Exemplo

```js
const view = document.createElement('comment-thread');
view.session = createThread({ items: [{ id: '1', name: 'Ana', text: 'Atendem ao sábado?', at: '2026-12-01' }] });
document.querySelector('#comentarios').append(view);
```

## Estados

Vazio, a carregar, com falha, a escrever, a publicar, publicado, a editar, apagado com Anular, denunciado, filtrado e só neste dispositivo.

## Usabilidade

- O texto da própria pessoa tem um balão suave; o dos outros é texto aberto.
- Se publicar falhar, o formulário volta com o texto. Cancelar guarda o rascunho de um texto novo.
- “Mostrar mais” mantém o lugar e leva o foco à primeira entrada nova.
- Marcar como útil não muda a ordem do que se está a ler.

## Acessibilidade

- Cada nome é um título, para saltar entre entradas.
- O foco vai para a entrada publicada, para **Anular** ou para o erro. Nunca se perde quando um botão desaparece.
- O resultado de cada ação é anunciado uma vez.
- Escape fecha o formulário e devolve o foco.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base), `components/comments/`, `components/field/`, `components/button/`, `components/empty-state/`, `js/core/dates.js` e `js/core/reviews-session.js`. Com servidor, também `js/core/reviews-remote.js`.
- **Entra:** `session` e `options`. **Sai:** tudo passa pela sessão; siga-a com `session.subscribe()`.

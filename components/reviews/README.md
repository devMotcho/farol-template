# Avaliações

Média, quantas há em cada nota e o que cada pessoa escreveu.

[Ver exemplo no catálogo](../../catalogo.html#reviews) (com o servidor local ligado)

As regras, os dados e os deveres legais estão em [AVALIACOES.md](../../docs/AVALIACOES.md).

## Quando usar

- **Use:** Na página de um prestador ou produto.
- **Evite:** Em cartões e listas; use `rating()`, da [classificação](../rating/README.md).

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `<review-thread>` | elemento | Resumo e fio |
| `session` | propriedade | De `createThread({ rated: true })`. Obrigatória |
| `options` | propriedade | As de [Comentários](../comments/README.md), menos `fields` e `badge` |
| `show(nota)` | método | Mostra só uma nota. `0` mostra todas |
| `reviewSummary(resumo, escolhida)` | função | Só o HTML do resumo |

## Exemplo

```js
const view = document.createElement('review-thread');
view.session = createThread({ rated: true, items: [{ id: '1', name: 'Ana', rating: 4, text: 'Correu bem.', at: '2026-12-01' }] });
document.querySelector('#avaliacoes').append(view);
```

## Estados

Sem avaliações, com média, filtrado por nota, com a avaliação da própria pessoa e os estados dos comentários.

## Usabilidade

- As barras mostram a parte do total, e o número está sempre ao lado.
- Há uma avaliação por pessoa: o botão passa a “Editar avaliação”.
- Uma avaliação nova que o filtro esconderia retira o filtro.

## Acessibilidade

- Cada nota é um botão que diz “5 estrelas, 4 avaliações” e se está escolhida.
- Uma nota sem avaliações usa `aria-disabled` e mantém o foco.
- A lista de notas tem 44 px por linha em ecrã tátil e 32 px com rato.

## Usar noutro projeto

- **Copie:** `components/reviews/`, `components/rating/` e tudo o que [Comentários](../comments/README.md#usar-noutro-projeto) pede.
- **Entra:** `session` e `options`. **Sai:** a média está em `session.summary`.

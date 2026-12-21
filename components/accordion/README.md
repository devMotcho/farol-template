# Perguntas

Mostra respostas quando são pedidas.

[Ver exemplo no catálogo](../../catalogo.html#accordion) (com o servidor local ligado)

## Quando usar

- **Use:** Para perguntas independentes entre si.
- **Evite:** Para informação que todos precisam de ler.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `accordion(itens)` | função | Itens: `[{ q, a }]` |

## Exemplo

```js
accordion([{ q: 'Como encontro um serviço?', a: 'Escolha o serviço e a zona.' }])
```

## Estados

Fechada, aberta e foco.

## Usabilidade

- As perguntas usam as palavras de quem procura ajuda.
- Várias respostas podem ficar abertas para comparar.

## Acessibilidade

- Usa `<details>` nativo, com teclado e leitores de ecrã.

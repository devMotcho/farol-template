# Entrada com movimento

Faz surgir os blocos quando chegam ao ecrã.

[Ver exemplo no catálogo](../../catalogo.html#reveal) (com o servidor local ligado)

## Quando usar

- **Use:** Em blocos da página inicial e listas curtas.
- **Evite:** Em resultados de pesquisa, formulários e textos longos, onde só atrasa.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `data-revelar` | atributo | O bloco surge inteiro |
| `data-revelar="lista"` | atributo | Os filhos surgem um a seguir ao outro |
| `startReveal(elemento)` | função | Liga o efeito uma vez |
| `revealAll(elemento)` | função | Prepara conteúdo criado mais tarde |
| `countUp(elemento, valor)` | função | Conta até um número inteiro |
| `calm()` | função | Diz se a pessoa pediu menos movimento |

## Exemplo

```html
<ol data-revelar="lista">…</ol>
```

## Estados

Por revelar, a surgir e visível.

## Usabilidade

- Cada bloco surge uma só vez por visita à página.
- O que já está à vista quando a página abre nunca é escondido.
- A entrada demora 0,65 segundos e não impede tocar.

## Acessibilidade

- Com movimento reduzido no dispositivo, tudo aparece logo.
- Um bloco que recebe o foco do teclado é mostrado de imediato.
- Ao imprimir, nada fica escondido.

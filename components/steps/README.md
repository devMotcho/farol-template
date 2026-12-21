# Passos

Explica uma sequência curta.

[Ver exemplo no catálogo](../../catalogo.html#steps) (com o servidor local ligado)

## Quando usar

- **Use:** Para três passos em que a ordem conta.
- **Evite:** Para vantagens ou listas sem ordem.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `steps(título, itens, conteúdo?)` | função | Itens: `[[ícone, título, texto]]`. O conteúdo continua a secção e é HTML de confiança |

## Exemplo

```js
steps('Como funciona', [['pesquisar', 'Procure', 'Escolha a zona.']])
```

## Estados

Em linha no computador, empilhados no telemóvel. Com e sem conteúdo; na página inicial, são os factos.

## Usabilidade

- Reduz a incerteza antes de começar.
- Cada passo começa por um verbo.

## Acessibilidade

- Usa uma lista ordenada; os ícones são decorativos.

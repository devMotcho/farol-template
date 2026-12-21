# Estado vazio

Explica porque não há conteúdo e o que fazer.

[Ver exemplo no catálogo](../../catalogo.html#empty-state) (com o servidor local ligado)

## Quando usar

- **Use:** Sem resultados, listas vazias e erros de página.
- **Evite:** Enquanto os dados ainda estão a carregar.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `title` | texto | O que aconteceu |
| `text` | texto | Como avançar |
| `action` | `{ label, href? }` | Com `href` é ligação; sem ele é botão |
| `level` | número | Nível do título; 3 por omissão |

## Exemplo

```js
emptyState({ title: 'Nada encontrado', text: 'Retire um filtro.', action: { label: 'Limpar filtros' } })
```

## Estados

Com ligação, com botão ou sem ação.

## Usabilidade

- Nunca deixa a pessoa sem um passo seguinte.
- Descreve a situação sem culpar quem usa.

## Acessibilidade

- Escolha `level` para respeitar a ordem dos títulos.

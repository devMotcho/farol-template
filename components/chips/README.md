# Filtros rápidos

Liga e desliga filtros frequentes.

[Ver exemplo no catálogo](../../catalogo.html#chips) (com o servidor local ligado)

## Quando usar

- **Use:** Junto dos resultados, para três a seis filtros.
- **Evite:** Para todos os filtros possíveis; esses ficam no painel.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `chips(nome, itens)` | função | Itens: `[[campo, valor, texto]]` |
| `syncChips(grupo, valores)` | função | Atualiza os botões ativos |

## Exemplo

```js
chips('Filtros rápidos', [['aberto', '1', 'Aberto agora']])
```

## Estados

Ativo, inativo, foco e com mais itens fora do ecrã.

## Usabilidade

- Os filtros comuns ficam a um toque.
- O esbatimento mostra que a fila continua.

## Acessibilidade

- `aria-pressed` indica se está ativo.
- O grupo tem nome.
- Em alto contraste, o ativo usa a cor de seleção do sistema.

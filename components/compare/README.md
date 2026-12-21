# Comparação

Põe duas ou três opções lado a lado, com a mesma informação na mesma linha.

[Ver exemplo no catálogo](../../catalogo.html#compare) (com o servidor local ligado)

## Quando usar

- **Use:** Quando a pessoa já escolheu duas ou três opções e quer decidir.
- **Evite:** Com mais de três, ou para mostrar uma lista; use os cartões.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `compare({ label, items, rows })` | função | Devolve o HTML da tabela |
| `label` | texto | Nome da tabela para leitores de ecrã |
| `items` | `[{ name, href?, image?, action? }]` | Colunas. `image` é HTML de confiança; `action` é `{ label, href }` |
| `rows` | `[{ name, values }]` | Linhas, com um valor por coluna: um texto ou uma lista de textos |

## Exemplo

```js
compare({
  label: 'Comparação de 2 prestadores',
  items: [{ name: 'Torneira Certa', href: '#/servico/s01' }, { name: 'Fio Terra' }],
  rows: [{ name: 'Preço', values: ['desde 35 €', 'desde 40 €'] }],
})
```

## Estados

Duas ou três colunas, valor em falta (“Não indicado”) e com mais colunas fora do ecrã.

## Usabilidade

- A primeira linha tem mais destaque: ponha aí o que mais pesa na decisão.
- Nenhum valor é apresentado como o melhor. O mais barato pode não ser o mais indicado.
- O nome da linha fica por cima dos valores, por isso duas colunas cabem a 320 px sem deslizar.
- Com três colunas no telemóvel, a margem esbate-se e a seguinte fica à espreita.

## Acessibilidade

- É uma tabela a sério: cada valor está ligado ao nome do item e ao nome da linha, com `headers`.
- A zona que desliza recebe foco, para se percorrer com as setas do teclado.

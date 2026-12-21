# Etiqueta e estado

Mostra informação curta para comparar.

[Ver exemplo no catálogo](../../catalogo.html#tag) (com o servidor local ligado)

## Quando usar

- **Use:** Para forma de atendimento e horário.
- **Evite:** Para ações; uma etiqueta não é um botão.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `tag(texto)` | função | Etiqueta neutra |
| `statusTag({ open, text })` | função | Estado do horário; texto vazio sem `text` |

Neste site, `openStatus(registo, agora?)`, em `js/core/hours.js`, calcula o estado a partir de `hours`.

## Exemplo

```js
statusTag(openStatus(listing)) + tag('Online')
```

### Formato do horário

`hours` é uma lista de intervalos, ou um só intervalo:

```json
"hours": [
  { "days": [1, 2, 3, 4, 5], "from": "09:30", "to": "13:00" },
  { "days": [1, 2, 3, 4, 5], "from": "14:30", "to": "19:00" },
  { "days": [5, 6], "from": "20:00", "to": "02:00" }
]
```

- **`days`**: de 0 (domingo) a 6 (sábado). Conta o dia em que abre.
- **`from` e `to`**: `"09:30"` ou horas certas, como `9`. Se `to` não for depois de `from`, fecha no dia seguinte.
- **`timeZone`**: opcional, ao lado de `hours`, por exemplo `"Atlantic/Azores"`. Sem ele, usa `config.timeZone` ou `Europe/Lisbon`.
- Um intervalo inválido é ignorado.

## Estados

Aberto, fechado, aberto 24 horas e sem horário, que não mostra nada.

## Usabilidade

- “Abre amanhã às 9h” é mais útil do que “Fechado”.
- Textos curtos permitem comparar vários cartões de relance.

## Acessibilidade

- O estado usa texto e forma, não só cor.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/tag/`.
- **Entra:** texto, ou `{ open, text }`.
- **Sai:** nada.

Para calcular o horário, copie também `js/core/hours.js`, que lê `timeZone` de `js/config.js`.

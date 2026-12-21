# Classificação

Mostra uma nota de 1 a 5, ou deixa escolhê-la.

[Ver exemplo no catálogo](../../catalogo.html#rating) (com o servidor local ligado)

## Quando usar

- **Use:** Para a média de um prestador, a nota de uma pessoa e o campo de nota num formulário.
- **Evite:** Sem avaliações. Não mostre estrelas vazias nem “0”.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `rating({ average, count })` | função | Uma estrela, a média e quantas são. Vazio sem avaliações |
| `grade(nota)` | função | Cinco estrelas e a palavra |
| `stars(valor)` | função | Só o desenho, com partes. Junte sempre o valor em texto |
| `ratingInput({ name, label, value, required, id })` | função | Cinco botões de rádio. Em `watchFields()`, use `type: 'choice'` |
| `ratingText()`, `countText()`, `decimal()` | funções | “4,6 de 5, 18 avaliações”, “18 avaliações”, “4,6” |
| `WORDS` | lista | Fraco, Insuficiente, Razoável, Bom, Excelente |

## Exemplo

```js
card.innerHTML = rating({ average: 4.6, count: 18 });
form.innerHTML = ratingInput({ name: 'nota', label: 'A sua nota' });
```

## Estados

Média com partes, sem avaliações, por escolher, escolhida, foco e com erro.

## Usabilidade

- A palavra ao lado muda com a escolha, para não haver dúvida sobre o que quer dizer cada nota.
- Cada estrela a escolher tem 44 px.

## Acessibilidade

- O valor está em texto. As cheias distinguem-se pela forma preenchida, não só pela cor.
- No claro, as estrelas são da cor da tinta, porque a cor da luz sobre branco não chega a 3:1. No escuro, são da cor da luz.
- São botões de rádio nativos: as setas mudam a nota e o leitor de ecrã diz “4, Bom”.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/rating/`. Para escolher, também `components/field/`.
- **Entra:** números. **Sai:** o valor do campo, de 1 a 5.

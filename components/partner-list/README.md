# Rede de parceiros

Mostra empresas parceiras e associados.

[Ver exemplo no catálogo](../../catalogo.html#partner-list) (com o servidor local ligado)

## Quando usar

- **Use:** Quando a rede ajuda a ganhar confiança.
- **Evite:** Sem autorização para usar o nome ou o logótipo de uma entidade.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `partners` | propriedade | `[{ name, area, kind, logo?, href? }]`, de `data/partners.json` |
| `titulo` | atributo | Título, na mesma linha dos comandos |
| `kind` | texto | Qualquer tipo; aparece logo no filtro e com fila própria. Sem tipo, fica em “Outros” |
| `logo` | caminho | Sem logótipo, mostra as iniciais |
| `partnerCard(p)` | função | Uma só entidade |
| `fillLoop(lista, mínimo?)` | função pura | Repete a lista para dar a volta |
| `kinds` | propriedade | `{ tipo: 'Nome do grupo' }`, por ordem. Defina-a antes de `partners`. Um tipo que não esteja aqui mostra o valor de `kind` |
| `kindsOf(lista, kinds)` | função pura | Tipos presentes, por ordem |

## Exemplo

```js
list.kinds = { parceiro: 'Parceiros', associado: 'Associados' };
list.partners = data.partners;
```

## Estados

Em movimento, em pausa, todos, só um tipo, com logótipo, com iniciais, com e sem ligação.

## Usabilidade

- O filtro só aparece quando há mais de um tipo.
- Só as entidades com endereço têm o nome sublinhado.
- As filas ocupam a largura do ecrã, para se perceber que continuam.
- Nome e área acompanham o logótipo, para quem não conhece a marca.
- As duas filas movem-se em sentidos opostos e podem ser arrastadas.
- Param com o rato por cima, ao focar um cartão ou no botão de pausa. As setas também as param.
- Só se movem quando estão à vista.

## Acessibilidade

- O filtro usa rádios nativos.
- Com movimento reduzido no dispositivo, começa em pausa.
- As cópias que completam a volta ficam escondidas de leitores de ecrã e do teclado.
- O total é anunciado quando muda.
- O logótipo é decorativo, porque o nome está ao lado.

## Biblioteca

Usa [Embla Carousel](https://www.embla-carousel.com) 8.6.0, com licença MIT, guardada em `vendor/embla/`.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/partner-list/`, `components/segmented/`, `components/reveal/`, `components/button/` e `vendor/embla/`.
- **Entra:** `kinds`, `partners` e o atributo `titulo`.
- **Sai:** nada; são ligações.

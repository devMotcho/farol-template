# Cartão de prestador

Mostra o essencial para comparar e avançar.

[Ver exemplo no catálogo](../../catalogo.html#listing-card) (com o servidor local ligado)

## Quando usar

- **Use:** Em resultados, guardados e sugestões.
- **Evite:** Na página do prestador, que tem mais detalhe.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `listing` | propriedade | O cartão, no formato abaixo. Só `id`, `name` e `href` são obrigatórios |
| `renderCards(elemento, lista)` | função | Substitui a lista. O elemento tem a classe `.lista` |
| `.lista` | classe | Um cartão por linha, para comparar |
| `.lista .lista-grelha` | classes | Em colunas, com a imagem por cima |
| `data-id` | atributo | Em cada `<listing-card>`, para reencontrar um cartão: `[data-id="s01"] h3 a` |
| `bindSave(botão, save)` | função | Liga um botão Guardar fora do cartão |
| `priceTag(preço)` | função | “desde 35 €”, ou texto vazio sem preço |
| `cardHtml(cartão)` | função | Só o HTML do cartão, sem ações ligadas |

| Campo de `listing` | Exemplo |
|---|---|
| `id`, `name`, `href`, `summary` | `'s01'`, `'Torneira Certa'`, `'/s/s01'`, `'Pequenas fugas'` |
| `image` | HTML de confiança, como uma ilustração. **Não passa por `esc()`** |
| `detail` | `{ icon: 'local', text: 'Lisboa' }` |
| `status` | `{ open: true, text: 'Aberto até às 18h' }` |
| `reviews` | `{ average: 4.6, count: 18 }`. Sem avaliações, não aparece |
| `price` | `{ before: 'desde', value: '35 €' }` |
| `action` | `{ label: 'Pedir contacto', href: '…', hint: 'Pedir contacto a Torneira Certa' }` |
| `save` | `{ active: false, toggle: () => ({ active: true, persisted: true }) }` |

Neste site, `renderListings()` e `cardOf()`, em `js/wiring.js`, preparam os registos de `data/listings.json`.

## Exemplo

```js
renderCards(document.querySelector('.lista'), [{ id: '1', name: 'Botânica de Varanda', href: '/livros/1', price: { value: '9 €' } }]);
```

## Estados

Aberto, fechado, guardado e com distância. Com dados incompletos, mostra só o que existe: apenas `id`, `name` e `href` são obrigatórios.

## Usabilidade

- Nome, zona, horário e preço ficam sempre no mesmo sítio, com o preço junto da ação.
- A forma depende da largura da lista, não do ecrã. Abaixo de 512 px, a grelha passa a linhas.
- A ilustração mostra a especialidade; sem ela, a da categoria.
- O cartão inteiro abre o detalhe; “Pedir contacto” e Guardar têm toque próprio.
- Guardar permite decidir mais tarde.

## Acessibilidade

- `aria-pressed` indica se está guardado.
- Há uma só ligação para o detalhe, no nome, estendida ao cartão em CSS.
- Guardar e “Pedir contacto” incluem o nome do prestador.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/listing-card/`, `components/tag/`, `components/rating/`, `components/button/`, `components/notice/`.
- **Entra:** `listing`, ou a lista de `renderCards()`.
- **Sai:** `save.toggle()` é chamada ao guardar. O resultado é anunciado em `<div id="aviso" role="status">`, se existir na página.

# Caixa de pesquisa

Começa uma pesquisa.

[Ver exemplo no catálogo](../../catalogo.html#search-box) (com o servidor local ligado)

## Quando usar

- **Use:** Na página inicial.
- **Evite:** Junto dos resultados; use os filtros.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `options` | propriedade | `{ categories, suggest, flags?, labels? }`; desenha o formulário |
| `categories` | lista | `[{ id, name }]` |
| `suggest(texto)` | função | Devolve, já ou numa promessa, `[{ label, exact?, value }]`. `value` junta-se ao pedido quando `exact` é verdadeiro |
| `flags` | lista | `[[nome, texto]]`, uma caixa para cada um |
| `labels` | objeto | Troca textos: `what`, `example`, `where`, `anywhere`, `category`, `allCategories`, `button` |
| `procurar` | evento | `{ q, cat, …value }` em `detail`, com os `flags` ligados. Se o sítio não for conhecido, traz `onde` com o que se escreveu |

Neste site, `startSearchBox()`, em `js/wiring.js`, dá as opções e abre a pesquisa. `suggestPlaces()` procura distritos, concelhos e freguesias; os nomes das freguesias só se carregam quando se escreve.

## Exemplo

```js
box.options = { categories, suggest: (texto) => sitios.filter((s) => s.label.startsWith(texto)), labels: { what: 'Que livro procura?' } };
box.addEventListener('procurar', (e) => abrir(e.detail));
```

## Estados

Sítio por escrever, sítio conhecido, sítio desconhecido, opções abertas e opções fechadas com escolhas.

## Usabilidade

- Todos os campos são opcionais.
- “Onde?” aceita um distrito, um concelho ou uma freguesia. Vazio, é o país todo.
- Um sítio desconhecido não bloqueia: a pesquisa segue com o que se escreveu.
- O que se procura e a zona estão sempre à vista.
- Serviço, “Aberto agora” e “Perto de mim” ficam em “Mais opções”. Fechadas, o número diz quantas estão ativas.

## Acessibilidade

- `aria-expanded` indica se as opções estão abertas.
- A tecla Enter pesquisa.
- As sugestões são uma `<datalist>` do navegador.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/search-box/`, `components/field/`, `components/button/`.
- **Entra:** `options`.
- **Sai:** evento `procurar`. O componente não muda de página.

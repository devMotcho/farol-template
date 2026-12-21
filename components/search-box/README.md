# Caixa de pesquisa

Começa uma pesquisa.

[Ver exemplo no catálogo](../../catalogo.html#search-box) (com o servidor local ligado)

## Quando usar

- **Use:** Na página inicial.
- **Evite:** Junto dos resultados; use os filtros.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `options` | propriedade | `{ categories, districts, flags?, labels? }`; desenha o formulário |
| `categories` | lista | `[{ id, name }]` |
| `districts` | lista | `[{ id, name, towns: [{ id, name }] }]` |
| `flags` | lista | `[[nome, texto]]`, uma caixa para cada um |
| `labels` | objeto | Troca textos: `what`, `example`, `where`, `anywhere`, `town`, `anyTown`, `noDistrict`, `category`, `allCategories`, `button` |
| `procurar` | evento | `{ q, distrito, concelho?, cat, … }` em `detail`, com os `flags` ligados |

Neste site, `startSearchBox()`, em `js/wiring.js`, dá as opções e abre a pesquisa.

## Exemplo

```js
box.options = { categories, districts, labels: { what: 'Que livro procura?' } };
box.addEventListener('procurar', (e) => abrir(e.detail));
```

## Estados

Distrito por escolher, distrito escolhido, opções abertas e opções fechadas com escolhas.

## Usabilidade

- Todos os campos são opcionais.
- O concelho só fica disponível depois do distrito.
- O que se procura e a zona estão sempre à vista.
- Concelho, serviço, “Aberto agora” e “Perto de mim” ficam em “Mais opções”. Fechadas, o número diz quantas estão ativas.

## Acessibilidade

- `aria-expanded` indica se as opções estão abertas.
- A tecla Enter pesquisa.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/search-box/`, `components/field/`, `components/button/`.
- **Entra:** `options`.
- **Sai:** evento `procurar`. O componente não muda de página.

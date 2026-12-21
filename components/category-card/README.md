# Cartão de categoria

Leva a um grupo de serviços.

[Ver exemplo no catálogo](../../catalogo.html#category-card) (com o servidor local ligado)

## Quando usar

- **Use:** Na página inicial e em sugestões.
- **Evite:** Para um prestador; use o cartão de prestador.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `categoryCard({ id, name, href, icon?, total? })` | função | Um cartão. `id` escolhe a ilustração; sem ela, mostra `icon`. `total` é um texto, como “4 lojas” |
| `categoryGrid(categorias)` | função | Lista completa |

Neste site, `categoryLinks(categorias, contar?)`, em `js/wiring.js`, junta o endereço e o total.

## Exemplo

```js
categoryGrid([{ id: 'casa', name: 'Casa', href: '/casa', icon: 'casa', total: '4 lojas' }])
```

## Estados

Normal, ponteiro por cima, pressionado, foco e sem ilustração.

## Usabilidade

- Todo o cartão é tocável.
- O total ajuda a prever o resultado.
- No telemóvel os cartões deslizam, com o seguinte à espreita e a margem esbatida.

## Acessibilidade

- É uma só ligação dentro de uma lista.
- Ao navegar por teclado, a lista desliza até ao cartão em foco.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/category-card/`, `components/illustration/`, `components/scroll-fade/`.
- **Entra:** a lista de categorias.
- **Sai:** nada; são ligações.

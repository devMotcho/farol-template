# Abertura

Apresenta o site e a primeira ação.

[Ver exemplo no catálogo](../../catalogo.html#hero) (com o servidor local ligado)

## Quando usar

- **Use:** Uma vez, na página inicial.
- **Evite:** Em páginas interiores.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `hero(título, texto, conteúdo?)` | função | O conteúdo assenta na margem inferior e é HTML de confiança |

## Exemplo

```js
hero('Quem resolve, perto de si.', 'Tudo num só sítio.', '<search-box></search-box>')
```

## Estados

Com e sem conteúdo.

## Usabilidade

- Uma frase, uma explicação e uma ação.
- A ilustração assenta no topo da caixa de pesquisa.
- No telemóvel, o botão Procurar cabe no primeiro ecrã a 375 × 812 px.

## Acessibilidade

- Contém o `<h1>`; a ilustração é decorativa.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/hero/`, `components/illustration/`.

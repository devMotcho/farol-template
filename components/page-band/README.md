# Faixa de página

Identifica uma página interior.

[Ver exemplo no catálogo](../../catalogo.html#page-band) (com o servidor local ligado)

## Quando usar

- **Use:** No topo de Pesquisar, Guardados e Apoio.
- **Evite:** Na página inicial; use a abertura.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `pageBand(título, texto)` | função | Faixa com o farol |

## Exemplo

```js
pageBand('Serviços', 'Filtre por zona e horário.')
```

## Estados

Computador e telemóvel, onde é mais baixa.

## Usabilidade

- Confirma onde se está.
- É baixa, e o título é mais pequeno do que na abertura, para não afastar o conteúdo.

## Acessibilidade

- Contém o único `<h1>` da página.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/page-band/`, `components/illustration/`.

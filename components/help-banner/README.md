# Faixa de ajuda

Oferece apoio a quem não sabe continuar.

[Ver exemplo no catálogo](../../catalogo.html#help-banner) (com o servidor local ligado)

## Quando usar

- **Use:** No fim de uma página de descoberta.
- **Evite:** Mais do que uma vez por página.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `helpBanner(título, texto, { label, href }?)` | função | Botão do assistente e, se houver, ligação para uma pessoa |
| `data-tapa-flutuante` | atributo | Já incluído. Esconde o botão flutuante da navegação enquanto a faixa está à vista |

## Exemplo

```js
helpBanner('Precisa de ajuda?', 'Fale connosco.', { label: 'Falar com o apoio', href: '/apoio' })
```

## Estados

Computador e telemóvel.

## Usabilidade

- Dá duas saídas: o assistente, em destaque, e a equipa de apoio.
- Não tem moldura; a página que a usa dá-lhe o lugar.
- Enquanto está visível, o botão flutuante esconde-se.

## Acessibilidade

- O título é um `<h2>`, fácil de encontrar com leitor de ecrã.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/help-banner/`, `components/button/`, `components/reveal/`.
- **Entra:** título, texto e ligação.
- **Sai:** o botão tem `data-abrir="assistente"`. A navegação transforma-o no evento `abrir:assistente`; sem ela, trate do clique.

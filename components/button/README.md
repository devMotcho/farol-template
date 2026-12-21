# Botão

Inicia uma ação ou leva a uma página importante.

[Ver exemplo no catálogo](../../catalogo.html#button) (com o servidor local ligado)

## Quando usar

- **Use:** Para a ação principal de uma zona, com uma ou duas alternativas.
- **Evite:** Para ligações dentro de um texto; use uma ligação normal.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `.botao` | classe | Principal |
| `.botao-contorno` | classe | Secundário; junta-se a `.botao` |
| `.botao-suave` | classe | Pouco destaque |
| `.botao-luz, .botao-claro` | classe | Sobre a cor da marca |
| `.botao-icone` | classe | Só ícone, sem `.botao` |
| `.botao-discreto` | classe | Ícone junto de um texto, sem `.botao`. Com `.com-texto`, leva palavras |
| `.ligacao` | classe | Ação discreta em texto |

## Exemplo

```html
<button class="botao">Procurar</button>
<a class="botao botao-contorno" href="#/apoio">Pedir contacto</a>
```

## Estados

Normal, ponteiro por cima, pressionado, foco e indisponível.

## Usabilidade

- Um só botão cheio por zona deixa claro o passo seguinte. Os outros usam `.botao-contorno` ou `.ligacao`.
- O texto diz o que acontece: “Guardar pedido”, não “OK”.
- A altura mínima de 46 px facilita o toque.

## Acessibilidade

- Use `<button>` para ações e `<a>` para navegação.
- Um botão só com ícone precisa de `aria-label`.
- Em alto contraste, todos os botões têm contorno.

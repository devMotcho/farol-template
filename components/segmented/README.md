# Escolha segmentada

Permite escolher uma opção com todas à vista.

[Ver exemplo no catálogo](../../catalogo.html#segmented) (com o servidor local ligado)

## Quando usar

- **Use:** Para duas a quatro opções curtas.
- **Evite:** Para listas longas; use um campo com lista.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `name` | texto | Nome no formulário |
| `legend` | texto | Título do grupo |
| `options` | `[[valor, texto]]` | Opções |
| `value` | texto | Opção ativa |

## Exemplo

```js
segmented({ name: 'text', legend: 'Texto', options: [['normal', 'Normal'], ['grande', 'Grande']], value: 'normal' })
```

## Estados

Escolhida, por escolher e foco.

## Usabilidade

- Comparar opções não exige abrir uma lista.
- A escolha tem efeito com um toque.

## Acessibilidade

- Usa rádios nativos: as setas do teclado mudam a opção.
- `<legend>` dá nome ao grupo.
- Em alto contraste, a opção escolhida usa a cor de seleção do sistema.

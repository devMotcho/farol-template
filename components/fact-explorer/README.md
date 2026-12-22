# Explorador de factos

Responde a perguntas curtas com um número em destaque.

[Ver exemplo no catálogo](../../catalogo.html#fact-explorer) (com o servidor local ligado)

## Quando usar

- **Use:** Para três a seis factos que ajudam a decidir.
- **Evite:** Para números que não consegue comprovar ou manter atuais.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `facts` | propriedade | `[{ question, value, unit?, text, action? }]` |
| `action` | `{ label, href }` | Próximo passo |

## Exemplo

```js
document.querySelector('fact-explorer').facts = [
  { question: 'Quantos posso comparar?', value: 24, unit: 'prestadores', text: 'Divididos por seis serviços.' },
];
```

## Estados

Aberto e fechado. Em ecrã largo há sempre um aberto, com uma seta para a resposta em vez de “−”.

## Usabilidade

- A pergunta desperta interesse e a resposta cabe num olhar.
- O número conta até ao valor ao abrir.
- Só um facto fica aberto, para manter a página curta.
- No telemóvel, a resposta abre por baixo da pergunta e a página desliza só o necessário para a mostrar inteira.
- Na página inicial, continua a secção dos passos.
- Na página inicial, os valores são calculados a partir dos dados.

## Acessibilidade

- Cada botão indica se está aberto com `aria-expanded`.
- Em ecrã largo, o facto aberto tem `aria-disabled`, porque não se pode fechar.
- As perguntas são títulos, fáceis de percorrer com leitor de ecrã.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/fact-explorer/`, `components/reveal/`, `components/button/`.

# Campo

Recolhe qualquer tipo de informação, com etiqueta, ajuda, exemplo, estrela de obrigatório, contador e erro.

[Ver exemplo no catálogo](../../catalogo.html#field) (com o servidor local ligado)

## Quando usar

- **Use:** Em todos os formulários. Que tipo escolher: [FORMULARIOS.md](../../docs/FORMULARIOS.md).
- **Evite:** Para duas a quatro opções curtas que mudam logo a página; use a escolha segmentada.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `field(opções)` | função | Devolve o HTML do campo |
| `requiredNote()` | função | A frase “Os campos com * são obrigatórios” |
| `watchFields(form, campos, { rule })` | função | Liga contadores e erros. Devolve `check()` e `values()` |
| `checkValue(opções, valor)` | função pura | Mensagem de erro, ou texto vazio |

| Opção | Descrição |
|---|---|
| `name`, `label` | Obrigatórias |
| `type` | `text` se não indicar. Também `textarea`, `email`, `tel`, `url`, `password`, `number`, `money`, `postal`, `nif`, `date`, `time`, `select`, `choice`, `checks`, `checkbox`, `file` |
| `required` | Mostra a estrela e exige um valor |
| `placeholder`, `hint` | Exemplo dentro do campo e ajuda por cima |
| `max`, `counter` | Limite de caracteres. O contador aparece no `textarea`; noutros, com `counter: true` |
| `min`, `max` | Em números, valores e datas, os limites aceites. Em texto, `min` é o mínimo de caracteres |
| `options` | `[[valor, texto]]`, em `select`, `choice` e `checks` |
| `missing` | Mensagem própria quando falta preencher |
| `value`, `rows`, `autocomplete`, `suffix`, `id` | Valor inicial, linhas, preenchimento automático, texto à direita e identificador |
| `accept`, `multiple`, `maxMb` | Só em ficheiros |

`rule(valores)` recebe tudo o que foi escrito e devolve `{ campo: mensagem }`, para regras entre campos, como “email ou telefone”.

Para um filtro simples, sem erros, basta a classe `.campo` num `<label>`, ou `.opcao` numa caixa de seleção.

## Exemplo

```js
const fields = [
  { name: 'nome', label: 'Nome', required: true, placeholder: 'Ex.: Ana Silva', autocomplete: 'name', max: 80 },
  { name: 'mensagem', label: 'Mensagem', type: 'textarea', required: true, max: 500 },
];
form.innerHTML = requiredNote() + fields.map(field).join('') + '<button class="botao">Enviar</button>';
const watched = watchFields(form, fields);
form.noValidate = true;
form.onsubmit = (e) => {
  e.preventDefault();
  const wrong = watched.check();
  if (wrong) return wrong.focus();
  send(watched.values());
};
```

## Estados

Vazio, preenchido, foco, indisponível, com erro e acima do limite.

## Usabilidade

- O erro aparece ao sair de um campo preenchido ou ao enviar, e desaparece ao corrigir.
- O texto longo pode passar o limite: nada é cortado, e o erro diz quantos caracteres retirar.
- O texto tem pelo menos 16 px, o que evita a ampliação automática em iPhone.

## Acessibilidade

- A estrela é só visual; `required` diz o mesmo ao leitor de ecrã. Nos grupos, a legenda diz “(obrigatório)”.
- Ajuda e erro estão ligados ao controlo por `aria-describedby`.
- O contador só é anunciado perto do limite.

## Usar noutro projeto

Copie `field.js`, `field.css` e `js/core/dom.js`.

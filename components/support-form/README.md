# Pedido

Recolhe um pedido de contacto a um prestador, ou um pedido de ajuda à equipa.

[Ver exemplo no catálogo](../../catalogo.html#support-form) (com o servidor local ligado)

## Quando usar

- **Use:** Numa página própria, com um título que diga a quem se dirige.
- **Evite:** Para conversa imediata; use o assistente.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `options` | propriedade | Desenha o formulário; formato abaixo |
| `enviado` | evento | `{ service, sent }` em `detail`. `sent` é falso na demonstração |
| `checkRequest(valores)` | função pura | Devolve `{ campo: mensagem }` com o que falta corrigir |

| Campo de `options` | Conteúdo |
|---|---|
| `endpoint` | Para onde se envia. Vazio, é uma demonstração |
| `subjects`, `example` | Assuntos à escolha e exemplo de mensagem, num pedido à equipa |
| `service`, `subject`, `message` | `{ id, name }`, assunto fixo e mensagem de partida, num pedido sobre um prestador |
| `action` | Texto do botão |
| `record({ subject, service, sent })` | Guarda o registo e devolve falso se não conseguiu. Nunca recebe dados pessoais |

Neste site, `startSupportForm(form, prestador?)`, em `js/wiring.js`, dá as opções. O título fica na página, não no componente. O que é enviado está em [Assistente e apoio](../../docs/ASSISTENTE-E-APOIO.md).

## Exemplo

```js
form.options = { endpoint: 'https://…', subjects: ['Encomenda', 'Outro assunto'] };
form.addEventListener('enviado', (e) => medir(e.detail));
```

## Estados

A preencher, com erros, a enviar, enviado, demonstração, falha e tempo esgotado.

## Usabilidade

- Basta o email ou o telefone. A estrela fica no grupo, não em cada um.
- A mensagem tem contador e nunca é cortada.
- Com um prestador escolhido, não pergunta o assunto e a mensagem já vem começada.
- Enquanto envia, o botão diz “A enviar…”. Ao fim de 15 segundos desiste.
- Se falhar, mantém o que foi escrito.
- Sem servidor, avisa antes e depois que nada é enviado.

## Acessibilidade

- Cada erro aparece junto do campo, ligado por `aria-describedby`. O foco vai para o primeiro.
- O foco passa para a confirmação.
- Os campos usam `autocomplete`.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/support-form/`, `components/field/`, `components/button/`, `components/notice/`.
- **Entra:** `options`.
- **Sai:** evento `enviado` e chamada a `record()`.

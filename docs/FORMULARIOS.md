# Formulários

Regras para qualquer formulário feito com este template. O componente [Campo](../components/field/README.md) já as cumpre; escolhe-se só o tipo.

## Um campo, de cima para baixo

```text
Nome da empresa *                 etiqueta, com estrela vermelha se for obrigatório
Como aparece na fatura.           ajuda, só se fizer falta
[ Ex.: Oficina do Bairro       ]  controlo, com um exemplo dentro
Retire 3 caracteres.      63/60   erro à esquerda, contador à direita
```

## Regras

| Assunto | Regra |
|---|---|
| Etiqueta | Sempre visível, por cima do campo |
| Obrigatório | Estrela vermelha depois da etiqueta. No início do formulário explica-se uma vez: “Os campos com * são obrigatórios” |
| Exemplo dentro do campo | Começa por “Ex.:” e mostra um valor possível. Nunca substitui a etiqueta nem traz uma regra, porque desaparece ao escrever |
| Ajuda | Por cima do campo, para não ficar tapada pelo teclado |
| Contador | Por baixo, à direita, como 24/300. Sempre no texto longo; no curto, só quando o limite muda o que se escreve, como num título |
| Limite passado | O texto não é cortado. O contador fica vermelho e o erro diz quantos caracteres retirar |
| Erro | Junto do campo, diz como corrigir. Além da cor, há texto e contorno mais forte |
| Quando avisar | Ao sair de um campo preenchido, ou ao enviar. Nunca enquanto se escreve pela primeira vez. Desaparece assim que se corrige |
| Ao enviar | O foco vai para o primeiro campo errado e nada do que se escreveu se perde |
| Quantidade | Só se pede o que é preciso. Os opcionais não têm estrela |
| Ordem | Uma coluna. Lado a lado, só campos curtos que se leem juntos |
| Botão | Diz o que acontece, como “Pedir contacto”, e nunca fica desligado à espera de campos por preencher |

## Que tipo usar

| Para recolher | `type` | Exemplo dentro | Cuidados |
|---|---|---|---|
| Texto curto | `text` | Ex.: Ana Silva | `autocomplete` certo, como `name` |
| Texto longo | `textarea` | Ex.: A torneira pinga desde ontem | Com contador; a altura sugere o tamanho esperado |
| Email | `email` | Ex.: ana@exemplo.pt | Teclado com @ |
| Telefone | `tel` | Ex.: 912 345 678 | Aceita espaços e +351 |
| Página web | `url` | Ex.: www.exemplo.pt | Não exige https:// |
| Palavra-passe | `password` | Nenhum | Botão “Mostrar”; permite colar; regras na ajuda |
| Quantidade | `number` | Ex.: 2 | Teclado numérico; limites na ajuda |
| Dinheiro | `money` | Ex.: 25,50 | Símbolo € à direita; aceita vírgula |
| Código postal | `postal` | Ex.: 1000-205 | Com ou sem hífen |
| NIF | `nif` | Nenhum | Confirma o algarismo de controlo |
| Data ou hora | `date`, `time` | Nenhum | Calendário do dispositivo; `min` e `max` |
| Uma opção, até 5 | `choice` | Nenhum | Todas à vista |
| Uma opção, mais de 5 | `select` | Escolha uma opção | Ordem que se perceba |
| Várias opções | `checks` | Nenhum | A ajuda diz que pode escolher várias |
| Aceitar algo | `checkbox` | Nenhum | Nunca vem marcada |
| Ficheiro | `file` | Nenhum | Formatos e tamanho na ajuda |

Para ligar e desligar um filtro, ou escolher entre 2 a 4 opções curtas que mudam logo a página, use a [escolha segmentada](../components/segmented/README.md) ou um botão.

## Para quem não vê o ecrã

- A estrela é só visual. O leitor de ecrã diz “obrigatório” através do próprio campo.
- A ajuda e o erro são lidos com o campo.
- O contador só é anunciado perto do limite, e quando se pára de escrever.

## Segurança

As confirmações no navegador ajudam a pessoa, mas não protegem o serviço. O servidor confirma tudo outra vez: tipos, limites, e o tipo e o tamanho dos ficheiros.

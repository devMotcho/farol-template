# Avaliações e comentários

Quem já recorreu a um prestador conta como correu; quem ainda não recorreu pergunta. Seguem a lógica e o aspeto da [conversa](CHAT.md).

## O que vem da conversa

| Na conversa | Aqui |
|---|---|
| Uma sessão sem DOM guarda e avisa; o elemento só desenha | `createThread()`, em `js/core/reviews-session.js` |
| Os textos chegam por `options` | O mesmo componente serve comentários, avaliações e perguntas |
| O que a pessoa escreveu num balão suave; o resto é texto aberto | Igual |
| Ações discretas por baixo do texto | Útil, Responder, Editar, Apagar e Denunciar, com `.botao-discreto` |
| O campo cresce e guarda o rascunho | Igual, também depois de recarregar |
| O texto longo abre recolhido | “Mostrar mais” |
| O estado anuncia-se uma vez | Igual |
| “Ir para o fim” | “Ir para o início”, depois de abrir mais entradas |

## Componentes

- [Classificação](../components/rating/README.md): mostrar e escolher uma nota.
- [Comentários](../components/comments/README.md): o fio, com respostas.
- [Avaliações](../components/reviews/README.md): resumo por nota e o fio.

Na ficha, as duas listas ficam numa só secção, depois do horário. A ação principal continua a ser “Pedir contacto”: os botões desta zona têm só contorno.

## Regras

### Nota

1. A nota lê-se sempre em texto: “4,1 de 5, 8 avaliações”. As estrelas são um reforço.
2. As palavras são Fraco, Insuficiente, Razoável, Bom e Excelente.
3. A média calcula-se só das avaliações, com uma casa decimal. Só mostra 5,0 se todas forem 5.
4. As barras mostram a parte do total. Tocar numa nota filtra a lista; tocar outra vez mostra todas.
5. Sem avaliações, não há estrelas nem zero: nos cartões e no topo da ficha não aparece nada.

### Escrever

6. Uma avaliação por pessoa e por prestador. Escrever outra vez muda a primeira.
7. Nota e nome são obrigatórios; o texto da avaliação é opcional. Numa pergunta ou resposta, o texto é obrigatório.
8. Até 600 caracteres. Nada é cortado, como em [FORMULARIOS.md](FORMULARIOS.md).
9. Publicar mostra logo o texto. Se falhar, sai da lista e o formulário volta com tudo o que se escreveu.
10. Apagar não pede confirmação: no lugar do texto aparece **Anular**, até mudar a ordem, o filtro ou a página.

### Ler

11. O que a própria pessoa escreveu vem primeiro. O resto segue **Mais recentes** ou **Mais úteis**.
12. Marcar como útil não muda a ordem do que se está a ler. Conta uma vez por pessoa e não se aplica ao próprio texto.
13. As respostas têm um só nível. A do prestador diz “Resposta do prestador”.
14. A data é relativa; tocar mostra a exata. O leitor de ecrã ouve as duas.
15. O texto nunca é HTML e os endereços não são ligações, para não compensar publicar publicidade.

### Honestidade

16. Enquanto se mostrar `data/reviews.json`, a ficha diz uma vez “Avaliações de exemplo”.
17. Sem servidor, cada texto próprio diz “Só neste dispositivo”, e uma denúncia diz que ainda não foi enviada.
18. Só se diz que uma avaliação está confirmada se estiver, e explica-se como.

## “Melhor avaliados”

A ordem não usa a média simples, senão um só 5 passava à frente de vinte avaliações com 4,8. A cada prestador juntam-se 5 avaliações imaginárias com a média de todo o site:

```text
pontuação = (soma das notas + 5 × média do site) / (número de avaliações + 5)
```

Com uma média do site de 4,2: um só 5 dá 4,33; vinte avaliações com média 4,8 dão 4,68. Quem não tem avaliações fica no fim. O número mostrado é sempre a média real. O cálculo está em `trustScore()`.

## Dados

`data/reviews.json` tem uma entrada por prestador, com `reviews` e `questions`:

```json
{ "s01": { "reviews": [
  { "id": "r1", "name": "Marta L.", "rating": 5, "at": "2026-12-12", "text": "Resolveu em meia hora.", "useful": 6 },
  { "id": "r2", "parent": "r1", "name": "Torneira Certa", "owner": true, "at": "2026-12-13", "text": "Obrigado, Marta." }
], "questions": [] } }
```

| Campo | Descrição |
|---|---|
| `id`, `name` | Obrigatórios |
| `text` | Obrigatório, exceto numa avaliação com nota |
| `rating` | Inteiro de 1 a 5. Obrigatório numa avaliação; ignorado numa resposta |
| `at`, `edited` | Data, como `2026-12-12`, ou data e hora em ISO 8601 |
| `parent` | `id` do texto a que responde. Uma resposta a uma resposta passa para a conversa principal |
| `owner` | `true` se for do prestador |
| `useful` | Quantas pessoas acharam útil |
| `verified` | `true` só se a experiência foi confirmada. Mostra o texto de `config.reviews.verified` |
| `own`, `marked`, `reported` | Só do servidor: é desta pessoa, já a marcou como útil, já a denunciou |

Um registo inválido é ignorado.

## Ligar um servidor

Preencha `config.reviews.endpoint`. Os exemplos e o que ficou no dispositivo deixam de aparecer. Cada pedido espera no máximo 15 segundos.

| Pedido | Corpo | Resposta |
|---|---|---|
| `GET ?service=s01&kind=reviews` | | `{ "items": [ … ] }`, no formato acima |
| `GET ?summary=1` | | `{ "s01": [0, 1, 1, 2, 4] }`: quantas há de 1 a 5 |
| `POST` | `{ "service", "kind", "name", "text", "rating", "parent", "key" }` | `{ "id": "…" }` |
| `PATCH /id` | `{ "name", "text", "rating" }` | Qualquer 2xx |
| `PATCH /id` | `{ "marked": true }`, `{ "reported": true }` ou `{ "deleted": false }` | Qualquer 2xx |
| `DELETE /id` | | Qualquer 2xx |

- `kind` é `reviews` ou `questions`.
- `key` identifica a tentativa. Se chegar outra vez, substitua a primeira em vez de publicar duas: a resposta pode ter-se perdido.
- `DELETE` tem de poder anular-se com `{ "deleted": false }`, pelo menos durante alguns minutos.
- O resumo é pedido ao abrir o site, com 3 segundos de limite. Sem ele, os cartões aparecem sem nota.
- Todas as entradas de um prestador vêm num só pedido. Com muitas centenas, será preciso dividir em páginas.

O servidor identifica a pessoa pela sessão. Nunca aceite do navegador `owner`, `verified`, `own` ou `useful`. Confirme de novo tamanhos, nota, uma avaliação por pessoa e autoria, e limite o número de pedidos.

## Moderação

- Publique também as críticas. Retirar só as más é uma prática enganosa.
- Diga as regras do que não se aceita: insultos, dados pessoais, publicidade e textos falsos.
- Uma denúncia chega a uma pessoa, que decide e explica. O serviço de alojamento de conteúdos tem deveres próprios, no Regulamento dos Serviços Digitais.
- O prestador responde, mas não apaga.

## Lei e privacidade

Na União Europeia, quem mostra avaliações de consumidores tem de dizer **se e como garante que são de quem usou ou comprou o serviço** (Diretiva 2005/29/CE, com as mudanças da Diretiva 2019/2161; em Portugal, Decreto-Lei n.º 57/2008). Dizer que são confirmadas sem o fazer é proibido. Escreva a sua resposta em `config.reviews.checks`; é visível em todas as fichas.

O nome e o texto são dados pessoais. Peça só um nome a mostrar, explique onde aparece e por quanto tempo, e apague quando a pessoa pedir. Confirme com um jurista antes de publicar.

## Mudar para outro negócio

| O quê | Onde |
|---|---|
| Servidor e avisos | `reviews`, em `js/config.js` |
| Conteúdo | `data/reviews.json` |
| Textos das perguntas e da secção | `js/views/opinions.js` |
| Textos das avaliações | `options.texts` de `<review-thread>` |
| Retirar da ficha | As duas chamadas a `opinions` em `js/views/listing.js` |

## Limites conhecidos

- Sem contas, “uma por pessoa” quer dizer uma por dispositivo.
- Ao mudar de página, já não se pode anular o que se apagou.
- O nome usado da última vez é proposto na seguinte, mas só sem servidor.

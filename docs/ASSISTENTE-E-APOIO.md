# Assistente e apoio

## Assistente

Por omissão responde por regras, sem internet nem inteligência artificial. Reconhece serviços, zonas, preços, aparência, guardados e pedidos de apoio. Usa a mesma pesquisa da página Pesquisar, por isso dão as mesmas respostas. As palavras de cada especialidade estão em `keywords`, no ficheiro `data/taxonomy.json`; plurais, género e acentos são tratados automaticamente. Em cada categoria, `related` tem palavras que só servem para a sugerir quando ninguém oferece o que foi pedido.

Para ligar um servidor, preencha `assistant.endpoint` em `js/config.js`.

```json
{ "message": "Canalizador em Lisboa", "history": [] }
```

Resposta esperada:

```json
{ "text": "Encontrei opções.", "actions": [{ "label": "Ver", "href": "#/pesquisar?cat=casa" }] }
```

Só são aceites ligações que comecem por `#/`. **Nunca coloque chaves de API neste projeto:** ficam visíveis no navegador. Guarde-as no servidor e aplique limites de utilização.

## Apoio

Há dois formulários, com o mesmo componente: **Falar com o apoio** (`#/apoio`), para a equipa, e **Pedir contacto** (`#/contacto?servico=s01`), sobre um prestador. O endereço antigo, `#/apoio?servico=s01`, continua a funcionar. O segundo não pergunta o assunto.

Sem `support.endpoint`, **não se envia nada**. Guarda no dispositivo apenas assunto, serviço e data; nome, email, telefone e mensagem são descartados.

Com endpoint, é enviado por POST:

```json
{ "subject": "Outro assunto", "name": "…", "email": "…", "phone": "…", "message": "…", "service": null }
```

- `email` ou `phone` pode vir vazio, mas nunca os dois.
- `service` é o id do prestador; nesse caso, `subject` é sempre `"Contacto com um prestador"`.
- Ao fim de 15 segundos sem resposta, o formulário desiste e mantém o que foi escrito. O pedido pode ter chegado: o servidor deve reconhecer repetidos.

Qualquer resposta 2xx conta como sucesso. O servidor deve validar os campos, limitar abusos e permitir a origem do site.

Telefone, email e WhatsApp só aparecem quando preenchidos em `config.js`.

## Antes de publicar

- Definir quem recebe os pedidos e durante quanto tempo ficam guardados.
- Acrescentar política de privacidade e informação sobre o tratamento de dados.
- Rever o horário e as perguntas frequentes.

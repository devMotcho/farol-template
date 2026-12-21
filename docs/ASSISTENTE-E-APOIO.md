# Assistente e apoio

## Assistente

Por omissão responde por regras, sem internet nem inteligência artificial. Reconhece serviços, zonas, preços, aparência, guardados e pedidos de apoio. As palavras de cada serviço estão em `keywords`, no ficheiro `data/taxonomy.json`. São palavras inteiras; um `*` no fim aceita qualquer terminação.

Para ligar um servidor, preencha `assistant.endpoint` em `js/config.js`.

```json
{ "message": "Canalizador em Lisboa" }
```

Resposta esperada:

```json
{ "text": "Encontrei opções.", "actions": [{ "label": "Ver", "href": "#/pesquisar?cat=casa" }] }
```

Só são aceites ligações que comecem por `#/`. **Nunca coloque chaves de API neste projeto:** ficam visíveis no navegador. Guarde-as no servidor e aplique limites de utilização.

## Apoio

Sem `support.endpoint`, o formulário **não envia nada**. Guarda no dispositivo apenas assunto, serviço e data; nome, email e mensagem são descartados.

Com endpoint, é enviado por POST:

```json
{ "subject": "Outro assunto", "name": "…", "email": "…", "message": "…", "service": null }
```

Qualquer resposta 2xx conta como sucesso. O servidor deve validar os campos, limitar abusos e permitir a origem do site.

Telefone, email e WhatsApp só aparecem quando preenchidos em `config.js`.

## Antes de publicar

- Definir quem recebe os pedidos e durante quanto tempo ficam guardados.
- Acrescentar política de privacidade e informação sobre o tratamento de dados.
- Rever o horário e as perguntas frequentes.

# Redes sociais

Leva às redes e diz o que se encontra em cada uma.

[Ver exemplo no catálogo](../../catalogo.html#social-links) (com o servidor local ligado)

## Quando usar

- **Use:** Perto do fim da página inicial.
- **Evite:** Para redes sem atividade.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `title, text` | texto | Mensagem |
| `items` | `[{ network, handle?, text?, href? }]` | De `config.social` |
| `network` | `instagram`, `facebook`, `linkedin`, `youtube` ou `tiktok` | Outros valores são ignorados |

## Exemplo

```js
socialLinks({ title: 'Continue a conversa', text: 'Novidades.', items: config.social })
```

## Estados

Com ligação, por abrir e as duas juntas. Sem redes, a secção não aparece.

## Usabilidade

- Explica o que se ganha em seguir cada rede.
- Toda a linha é tocável.
- As redes por abrir ficam juntas, por baixo de um só “Em breve”.

## Acessibilidade

- Nome e símbolo aparecem juntos.
- As ligações abrem noutro separador.

# Publicar

O site é só ficheiros: não há passo de construção. Serve qualquer alojamento estático com HTTPS.

## Antes de cada publicação

1. `npm test` e `npm run test:browser`, sem falhas.
2. Aumente `CACHE` em `sw.js`. Sem isso, quem já visitou o site continua com a versão anterior.
3. Confirme que `data/` não tem moradas nem coordenadas exatas de quem pediu zona aproximada: estes ficheiros são públicos.

## O que publicar

`index.html`, `catalogo.html`, `manifest.webmanifest`, `sw.js`, `assets/`, `catalogo/`, `components/`, `css/`, `data/`, `js/`, `vendor/` e `LICENSE`. O resto é para quem desenvolve.

## Com Docker

O `Dockerfile` copia só esses ficheiros e serve-os com o [Caddy](https://caddyserver.com), na porta de `PORT` ou em 8080:

```bash
docker build -t farol . && docker run --rm -p 8080:8080 farol
```

O HTTPS fica a cargo do alojamento. Sem HTTPS, a localização e o uso sem internet não funcionam, exceto em `localhost`.

## Cabeçalhos

Estão no `Caddyfile`. Noutro alojamento, configure os mesmos. Alguns, como o GitHub Pages, não deixam: o site funciona, mas sem estas proteções.

| Cabeçalho | Para quê |
|---|---|
| `Content-Security-Policy` | Só corre código e estilos do próprio site. É a política usada nos testes |
| `X-Content-Type-Options` | O navegador não adivinha o tipo dos ficheiros |
| `Referrer-Policy` | Os outros sites só veem o domínio de onde a pessoa veio |
| `Permissions-Policy` | Só a localização pode ser pedida, e só por este site |
| `Cache-Control: no-cache` | Confirma sempre se há versão nova |

**Ao ligar um servidor noutro domínio** (assistente, pedidos, avaliações, moradas), acrescente `connect-src 'self' https://o-seu-servidor` à política. Fotografias alojadas fora precisam do mesmo em `img-src`.

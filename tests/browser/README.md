# Testes no navegador

Usam o site num Chrome a sério, como uma pessoa: por papel, nome e texto. Completam o `npm test`, que só confirma funções e regras.

```bash
npm run test:browser              # tudo
npm run test:browser -- pedido    # só os ficheiros com este nome
```

Precisa do Node 22 ou superior e do Chrome ou Chromium. Se não for encontrado, indique o executável em `CHROME_PATH`. Não há nada para instalar.

O comando arranca um Chrome sem janela, com perfil temporário, e fecha-o no fim, mesmo que um teste falhe. Cada teste tem um navegador limpo e um servidor próprio, numa porta livre.

| Ficheiro | O que confirma |
|---|---|
| `paginas` | Cada endereço abre com um título e sem erros; nada sai do ecrã a 320, 375 e 1280 px |
| `foco` | Com Tab, a 375 px, o elemento com foco nunca fica tapado |
| `percurso` | Pesquisar, filtrar, guardar, anular e comparar |
| `voltar` | Voltar à lista com o mesmo scroll, itens e foco |
| `mapa` | Mapa e lista ligados, zona, teclado, folha, telemóvel deitado, falha dos limites e zona aproximada na ficha |
| `galeria` | Níveis com Voltar, recarregar e endereço partilhado; teclado, mosaico, imagem que não abre, ampliar e partilhar |
| `pedido` | Estrela, contador, validação, demonstração, erro 500 e demora |
| `avaliacoes` | Avaliar, recarregar, apagar e anular |
| `seguranca` | Texto hostil nos dados e no endereço |
| `interface` | Menu, aparência, movimento reduzido, sem rede e versão nova |
| `assistente` | Resposta aos poucos, parar, saltos, painel e ecrã inteiro |

## Escrever um teste

- Use `browserTest()`, de `lib/page.mjs`. Falha sozinho se a consola tiver erros ou violações da política de segurança (CSP).
- Procure o que a pessoa vê: `page.click('button', 'Procurar')`. Evite classes e nomes internos.
- Espere por uma condição, com `page.sees()`, `page.get()` ou `page.until()`. Nunca por um tempo fixo.
- Um erro provocado de propósito declara-se em `expect`. Um defeito conhecido, em `todo`, com o motivo.

## A saber

- `paginas` e `foco` usam os dados do site. Os outros usam os de `dados/`, para não mudarem quando muda o negócio. Se o formato de `data/` mudar, atualize-os.
- Os textos da interface são os do Farol. Se os mudar em `js/config.js`, mude-os também aqui.
- Em `127.0.0.1`, o service worker vai primeiro à rede. A resposta imediata a partir da cópia, no site publicado, não é testada.
- O limite de 15 segundos do formulário é encurtado no navegador do teste.

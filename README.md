# Farol

Base original para um diretório de serviços, em HTML, CSS e JavaScript sem dependências. "Farol", os serviços, os preços e os horários são provisórios e fictícios.

## Abrir

```bash
npm start
```

Abra `http://127.0.0.1:4173`. Os módulos JavaScript não funcionam ao abrir `index.html` com duplo clique.

```bash
npm test
```

Requer Python 3 para o servidor local e Node 18 ou superior para os testes. O site publicado só precisa de alojamento estático.

## Por onde começar

| Quero mudar | Ficheiro |
|---|---|
| Nome, contactos e endpoints | `js/config.js` |
| Cores | `css/themes.css` e `js/core/theme.js` |
| Serviços e zonas | `data/listings.json`, `data/taxonomy.json` |
| Perguntas frequentes | `data/faq.json` |
| Textos da página inicial | `js/views/home.js` |
| Logótipo e ícones | `assets/` e `manifest.webmanifest` |

## Documentação

- [Plano](docs/PLANO.md)
- [Componentes](docs/COMPONENTES.md)
- [Temas](docs/TEMAS.md)
- [Mobile](docs/MOBILE.md)
- [Assistente e apoio](docs/ASSISTENTE-E-APOIO.md)

## Usar como template

No GitHub, escolha **Use this template → Create a new repository**. Depois:

1. Altere nome, contactos e endpoints em `js/config.js`.
2. Troque o nome em `index.html`, `manifest.webmanifest` e `package.json`.
3. Substitua os ícones em `assets/` e os dados fictícios em `data/`.
4. Escolha as cores em `css/themes.css` e `js/core/theme.js`.
5. Mude o prefixo `farol` em `js/core/store.js` e `sw.js`.

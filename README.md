# Farol

Template para diretórios de serviços em HTML, CSS e JavaScript, sem compilação. Usa uma só biblioteca, já incluída: Embla Carousel. Inclui pesquisa, temas, versão mobile, assistente, apoio ao cliente e 40 componentes documentados.

“Farol”, os serviços, os preços e os horários são provisórios e fictícios.

## Começar

Precisa de Python 3 para o servidor local e de Node 20 ou superior para os testes. Os testes num navegador real, `npm run test:browser`, precisam do Node 22 e do Chrome.

```bash
npm start
```

- Site: `http://127.0.0.1:4173`
- Catálogo de componentes: `http://127.0.0.1:4173/catalogo.html`

Os ficheiros não funcionam com duplo clique, porque o site usa módulos JavaScript.

```bash
npm test
```

## O que inclui

| Área | Funções |
|---|---|
| Pesquisa | Filtros, ordenação, proximidade, mapa e endereço partilhável |
| Prestadores | Cartões, página própria com galeria, horário, avaliações, perguntas e guardados |
| Aparência | Três temas, claro e escuro, cor da marca, cantos e texto |
| Mobile | Barra inferior, painéis e instalação a partir do navegador |
| Página inicial | Carrossel, factos, parceiros, app e redes sociais |
| Ajuda | Assistente com conversa, em painel e ecrã inteiro, perguntas e formulário de apoio |

**Por ligar:** o formulário não envia pedidos sem um servidor, as avaliações escritas ficam só no dispositivo, e a app para as lojas não está configurada.

## Onde mudar

| Quero mudar | Ficheiro |
|---|---|
| Nome, contactos, servidores e palavras do negócio | `js/config.js` |
| Páginas, endereços e menu | `js/routes.js` |
| O que cada componente recebe | `js/wiring.js` |
| Cores | `css/themes.css` e `js/core/theme.js` |
| Um componente | `components/nome/` |
| Textos de uma página | `js/views/` |
| Serviços, zonas e perguntas | `data/` |
| Parceiros e associados | `data/partners.json` |
| Lojas e redes sociais | `app` e `social`, em `js/config.js` |
| Logótipo e ícones | `assets/` e `manifest.webmanifest` |

## Documentação

- [Regras](docs/REGRAS.md): o que todo o projeto cumpre, porquê e de onde vem
- [Direção de design](docs/DESIGN.md): princípios, medidas e estrutura de cada página
- [Chat do assistente](docs/CHAT.md): regras da conversa e como ligar um servidor
- [Formulários](docs/FORMULARIOS.md): regras e tipos de campo
- [Avaliações e comentários](docs/AVALIACOES.md): regras, dados, servidor e deveres legais
- [Galeria](docs/GALERIA.md): imagens de cada prestador, medidas e direitos
- [Mapa e localização](docs/MAPA.md): mapa próprio, limites oficiais, coordenadas e geocoding
- [Categorias](docs/CATEGORIAS.md): como organizar e ilustrar o que o negócio oferece
- [Migrar um projeto](docs/MIGRAR.md): trazer outro projeto para este formato, por fases
- [Arquitetura](docs/ARQUITETURA.md): como o projeto está organizado
- [Componentes](docs/COMPONENTES.md): lista, regras e como criar um novo
- [Navegação e movimento](docs/NAVEGACAO.md): como mudam as páginas, com medidas e fontes
- [Publicar](docs/PUBLICAR.md): o que enviar, Docker e cabeçalhos de segurança
- [Usabilidade](docs/USABILIDADE.md): princípios e verificação antes de publicar
- [Temas](docs/TEMAS.md): cores, aparência e ilustrações
- [Mobile](docs/MOBILE.md): instalação e caminho para as lojas
- [Assistente e apoio](docs/ASSISTENTE-E-APOIO.md): ligar servidores
- [Plano](docs/PLANO.md): fases e decisões em aberto

## Usar como template

No GitHub, escolha **Use this template → Create a new repository**. Depois, siga a lista [Trocar o negócio](docs/MIGRAR.md#3-trocar-o-negócio).

## Licença

[MIT](LICENSE): pode usar, adaptar e vender, desde que mantenha o aviso de direitos de autor. A biblioteca Embla Carousel tem a [sua própria licença](vendor/embla/LICENSE), também MIT.

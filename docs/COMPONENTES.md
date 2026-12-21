# Componentes

Cada componente tem uma pasta em `components/`, com estilos, código quando precisa e um `README.md` com a especificação. O [catálogo](../catalogo.html) mostra-os a funcionar.

### Base

| Componente | Para que serve |
|---|---|
| [Botão](../components/button/README.md) | Inicia uma ação ou leva a uma página importante. |
| [Campo](../components/field/README.md) | Recolhe texto, uma escolha de uma lista ou uma opção de sim ou não. |
| [Etiqueta e estado](../components/tag/README.md) | Mostra informação curta para comparar. |
| [Aviso](../components/notice/README.md) | Confirma o resultado de uma ação. |
| [Esbatimento de scroll](../components/scroll-fade/README.md) | Mostra que há mais conteúdo, esbatendo a margem nessa direção. |
| [Entrada com movimento](../components/reveal/README.md) | Faz surgir os blocos quando chegam ao ecrã. |
| [Ilustração](../components/illustration/README.md) | Dá identidade e ajuda a reconhecer categorias. |

### Interação

| Componente | Para que serve |
|---|---|
| [Escolha segmentada](../components/segmented/README.md) | Permite escolher uma opção com todas à vista. |
| [Filtros rápidos](../components/chips/README.md) | Liga e desliga filtros frequentes. |
| [Painel](../components/panel/README.md) | Mostra uma tarefa curta sem sair da página. |
| [Perguntas](../components/accordion/README.md) | Mostra respostas quando são pedidas. |
| [Estado vazio](../components/empty-state/README.md) | Explica porque não há conteúdo e o que fazer. |

### Conteúdo

| Componente | Para que serve |
|---|---|
| [Cartão de categoria](../components/category-card/README.md) | Leva a um grupo de serviços. |
| [Cartão de prestador](../components/listing-card/README.md) | Mostra o essencial para comparar e avançar. |
| [Mapa](../components/map/README.md) | Mostra formas geográficas, pontos com preço e cartão de detalhe. |
| [Folha deslizante](../components/pull-sheet/README.md) | Mostra a lista por cima do mapa no telemóvel, com três alturas. |
| [Classificação](../components/rating/README.md) | Mostra uma nota de 1 a 5, ou deixa escolhê-la. |
| [Avaliações](../components/reviews/README.md) | Junta a média, as notas e o que cada pessoa escreveu. |
| [Comentários](../components/comments/README.md) | Mostra perguntas ou comentários, com respostas. |
| [Galeria](../components/gallery/README.md) | Mostra imagens em mosaico e deixa ver todas, uma a uma. |
| [Comparação](../components/compare/README.md) | Põe duas ou três opções lado a lado. |
| [Faixa de página](../components/page-band/README.md) | Identifica uma página interior. |
| [Abertura](../components/hero/README.md) | Apresenta o site e a primeira ação. |
| [Passos](../components/steps/README.md) | Explica uma sequência curta. |
| [Carrossel de serviços](../components/service-carousel/README.md) | Apresenta os serviços um a um, com espaço para explicar cada um. |
| [Rede de parceiros](../components/partner-list/README.md) | Mostra empresas parceiras e associados. |
| [Explorador de factos](../components/fact-explorer/README.md) | Responde a perguntas curtas com um número em destaque. |
| [Cartão da app](../components/app-card/README.md) | Convida a instalar a app para iPhone ou Android. |
| [Redes sociais](../components/social-links/README.md) | Leva às redes e diz o que se encontra em cada uma. |
| [Faixa de ajuda](../components/help-banner/README.md) | Oferece apoio a quem não sabe continuar. |

### Funcionalidades

| Componente | Para que serve |
|---|---|
| [Caixa de pesquisa](../components/search-box/README.md) | Começa uma pesquisa. |
| [Filtros](../components/filter-form/README.md) | Refina os resultados. |
| [Pedido de apoio](../components/support-form/README.md) | Recolhe um pedido de ajuda ou de contacto. |
| [Menu de apoio](../components/help-menu/README.md) | Mostra as formas de falar com a equipa sem sair da página. |
| [Navegação](../components/navigation/README.md) | Leva às páginas principais e ao apoio. |
| [Sidebar](../components/side-nav/README.md) | Menu com todas as páginas e serviços, que entra da esquerda. |
| [Passagem entre páginas](../components/page-transition/README.md) | Anima a troca de página para mostrar de onde se veio e para onde se foi. |
| [Painel de aparência](../components/theme-panel/README.md) | Adapta cores, modo, cantos e tamanho do texto. |
| [Conversa](../components/chat/README.md) | Pergunta e resposta, com o texto a chegar aos poucos. |
| [Assistente](../components/assistant-panel/README.md) | Abre a conversa num painel, por cima de qualquer página. |

## Tipos

- **Classe CSS:** só aspeto, por exemplo `.botao`.
- **Função:** recebe dados e devolve HTML, por exemplo `emptyState()`.
- **Elemento:** tem comportamento próprio, por exemplo `<filter-form>`.

Escolha o mais simples que resolva o problema.

## A base

Copie isto uma vez; os componentes precisam de alguns destes ficheiros:

- `css/tokens.css`, `css/themes.css` e `css/base.css`, por esta ordem;
- `js/core/dom.js` e `js/core/icons.js`.

Depois, copie as pastas indicadas em “Usar noutro projeto”, no README de cada componente, mantendo os caminhos. Carregue o CSS de cada uma. O `<html>` precisa de `data-theme`, `data-mode`, `data-radius` e `data-text`, como em `index.html`.

## Criar um componente

1. Crie `components/nome/nome.css` e, se precisar, `nome.js`.
2. Acrescente o CSS a `components/index.css`. Se for um elemento, importe o JavaScript em `components/index.js`.
3. Escreva `README.md` com as secções Quando usar, API, Exemplo, Estados, Usabilidade e Acessibilidade.
4. Acrescente um exemplo em `catalogo/catalogo.js`.
5. Acrescente os ficheiros a `sw.js` e aumente a versão de `CACHE`.
6. Corra `npm test`, que confirma estes passos.

## Regras

As regras gerais estão em [REGRAS.md](REGRAS.md). Ao escrever um componente:

- Receba dados, textos, endereços e ações por propriedades. Um componente não importa `data.js`, `config.js`, `store.js`, `routes.js` nem `wiring.js`, e não escreve endereços. Um teste confirma.
- Use `esc()` em todos os valores inseridos em HTML.
- Use as variáveis dos temas. Cores fixas só para branco e tinta escura sobre `--marca` ou `--luz`.
- Um componente não conhece a página onde está.
- Tudo o que desliza usa [`data-desvanecer`](../components/scroll-fade/README.md).

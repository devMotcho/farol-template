# Trazer outro projeto para este formato

Um percurso por fases. Cada uma deixa o projeto a funcionar. As regras citadas estão em [REGRAS.md](REGRAS.md).

## 1. Fazer o levantamento

Antes de escrever código, liste no projeto antigo:

- [ ] as páginas e a tarefa principal de cada uma;
- [ ] os blocos que se repetem;
- [ ] as cores, letras e logótipos;
- [ ] os dados, e de onde vêm;
- [ ] tudo o que o negócio oferece, para [definir categorias e especialidades](CATEGORIAS.md);
- [ ] os textos, imagens e bibliotecas, com autorização para os usar;
- [ ] os endereços que não podem deixar de funcionar;
- [ ] o que envia dados pessoais ou pagamentos.

## 2. Fazer a correspondência

| No projeto antigo | Aqui |
|---|---|
| Banner de topo | [Abertura](../components/hero/README.md) |
| Grelha de serviços ou produtos | [Carrossel de serviços](../components/service-carousel/README.md) ou [cartões de categoria](../components/category-card/README.md) |
| Logótipos de clientes ou marcas | [Rede de parceiros](../components/partner-list/README.md) |
| Números e vantagens | [Explorador de factos](../components/fact-explorer/README.md) |
| Perguntas frequentes | [Perguntas](../components/accordion/README.md) |
| Janelas, menus laterais e popups | [Painel](../components/panel/README.md) |
| Lista de resultados | [Cartão de prestador](../components/listing-card/README.md) e [filtros](../components/filter-form/README.md) |
| Mapa de resultados ou localização | [Mapa](../components/map/README.md) e [folha deslizante](../components/pull-sheet/README.md), com [MAPA.md](MAPA.md) |
| Galeria ou álbum de fotografias | [Galeria](../components/gallery/README.md), com [GALERIA.md](GALERIA.md) |
| Testemunhos e avaliações | [Avaliações](../components/reviews/README.md) |
| Comentários ou perguntas de clientes | [Comentários](../components/comments/README.md) |
| Formulário de contacto | [Pedido de apoio](../components/support-form/README.md) |
| Zona com barra de scroll | [`data-desvanecer`](../components/scroll-fade/README.md) |
| Animação de entrada | [`data-revelar`](../components/reveal/README.md) |

Sem correspondência? [Crie um componente](COMPONENTES.md#criar-um-componente). Se só serve uma página, deixe-o nessa página até ser preciso noutra.

## 3. Trocar o negócio

Por esta ordem. Os componentes não mudam.

| # | O quê | Onde |
|---|---|---|
| 1 | Nome, contactos, app, redes, páginas legais e fuso horário | `js/config.js` |
| 2 | Prefixo do que se guarda no dispositivo | `id`, em `js/config.js` |
| 3 | Nome da cópia offline: `farol-` aparece duas vezes, em `CACHE` e na limpeza das versões antigas | `sw.js` |
| 4 | Palavras: o que se oferece, exemplos, assuntos, formas de atendimento e tipos de parceiro | `words`, `search`, `support`, `contact`, `modes` e `partnerKinds`, em `js/config.js` |
| 5 | Páginas, endereços, títulos, menu e ordem | `js/routes.js`. Só uma página nova precisa também de uma linha em `views`, no `js/app.js` |
| 6 | Dados: prestadores, categorias, zonas, factos, perguntas e parceiros | `data/`, ou só `js/core/data.js` para usar uma API |
| 7 | Ícones das categorias e ilustrações | `js/core/icons.js` e `components/illustration/`, com [CATEGORIAS.md](CATEGORIAS.md) |
| 8 | Cores e aparência inicial | `css/themes.css`, `js/core/theme.js`, `defaults` em `js/config.js` e `<html>` em `index.html`, com [TEMAS.md](TEMAS.md) |
| 9 | Símbolo e ícones da app | `brandMark()`, em `components/illustration/illustration.js`, e `assets/` |
| 10 | Nome e cores fora do JavaScript | `index.html`, `catalogo.html`, `manifest.webmanifest` e `package.json` |
| 11 | Textos das páginas | `js/views/` |
| 12 | Assistente: saudação e sugestões; palavras que reconhece; resposta de exemplo | `assistant`, em `js/config.js`; `js/core/assistant-engine.js`; `js/core/chat-example.js` |
| 13 | Avaliações: retire as de exemplo, diga se as confirma e ligue o servidor | `data/reviews.json` e `reviews`, em `js/config.js`, com [AVALIACOES.md](AVALIACOES.md) |
| 14 | Imagens de cada prestador, com direitos para as usar | `images`, em `data/listings.json`, com [GALERIA.md](GALERIA.md) |
| 15 | Limites geográficos, coordenadas e geocoding opcional | `data/mapa/`, `config.map` em `js/config.js` e `lat`/`lng` em `data/listings.json`, com [MAPA.md](MAPA.md) |

**`data/` é público.** Qualquer pessoa pode abrir `data/listings.json`, mesmo o que a página não mostra. Escreva só o que o prestador aceitou publicar. Sem `"exact": true`, não ponha a morada e arredonde `lat` e `lng` a 2 casas decimais: o site arredonda ao mostrar, mas o ficheiro fica como o escreveu. `npm test` reprova se faltar.

Mude o `id` e o prefixo da cópia offline antes de publicar. Depois, quem já usa o site perde os guardados e as preferências.

Para confirmar que nada ficou, procure o nome antigo em todo o projeto.

## 4. Mudar a forma dos dados

Se os registos forem muito diferentes, altere só `js/wiring.js`: `cardOf()` diz o que aparece em cada cartão, `startSearchBox()` e `startFilterForm()` os campos, `startSupportForm()` o pedido e `startShell()` o que rodeia as páginas.

Os filtros usam os nomes `cat`, `distrito`, `concelho` e `modo`. As etiquetas mudam-se em `labels`; os nomes ficam no endereço.

Para levar só alguns componentes para outra aplicação, siga “Usar noutro projeto” no README de cada um.

## 5. Migrar uma página de cada vez

Para cada página:

1. Monte-a com componentes existentes, em `js/views/`.
2. Ponha os textos reais. Não deixe exemplos.
3. Marque o que desliza e o que surge.
4. Veja-a a 1280, 375 e 320 px, em claro e escuro.
5. Corra `npm test`.

Comece pela página com a tarefa principal, não pela mais fácil.

## 6. Antes de trocar o antigo pelo novo

- [ ] As [verificações de usabilidade](USABILIDADE.md#rever-antes-de-publicar) estão feitas.
- [ ] Os endereços antigos importantes encaminham para os novos.
- [ ] Os formulários enviam mesmo e alguém recebe.
- [ ] As páginas legais e de privacidade existem.
- [ ] Há uma forma de voltar atrás.

**Limites a conhecer:** os endereços usam `#/`, o que ajuda pouco em motores de busca. Não há contas de utilizador nem pagamentos. Um projeto que dependa disso precisa dessa decisão antes da fase 5.

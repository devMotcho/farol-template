# Auditoria de 21 de dezembro de 2026

Duas revisões independentes: código, e design, usabilidade e acessibilidade. Notas do auditor de design: visual 7,5; usabilidade 5,5; acessibilidade 7; mobile 6,5.

Estado: **por corrigir** ou **corrigido** (com a forma como se confirmou).

## Ronda 1: falhas

| # | Problema | Área | Estado |
|---|---|---|---|
| 1 | "canalizador" e outras profissões dão 0 resultados; "cão" devolve canalizadores | Pesquisa | corrigido: 11 frases, no navegador e em testes |
| 2 | Endereço e página ficam diferentes ao voltar depressa | Navegação | corrigido: voltar após 0 a 400 ms, no navegador |
| 3 | Um registo incompleto ou uma lista vazia deita a página abaixo | Dados | corrigido: dados parciais e listas vazias, no navegador e em testes |
| 4 | Um endereço malformado culpa a ligação e deixa a passagem presa | Navegação | corrigido: dois endereços errados, no navegador |
| 5 | Pedir contacto anima como se voltasse atrás | Navegação | corrigido: teste e navegador |
| 6 | Serviço escolhido na sidebar não anima dentro de Pesquisar; Cmd+clique baralha a animação seguinte | Navegação | corrigido: teste e navegador |
| 7 | Horários sem meias horas, pausas nem passagem da meia-noite | Dados | corrigido: testes com datas fixas |
| 8 | Rede presa deixa o site muito tempo sem conteúdo; versões misturadas | Offline | corrigido: rede presa, numa cópia local em modo publicado |
| 9 | Foco do teclado escondido atrás da barra inferior | Acessibilidade | corrigido: 31 elementos tapados passaram a 0, com Tab nas 5 páginas |
| 10 | Texto "Grande" e "Maior" sai do ecrã a 320 px; barra não aumenta | Acessibilidade | corrigido: 320 px nos três tamanhos de texto, no navegador |
| 11 | Botão do assistente tapa ações a 1024 px | Usabilidade | corrigido: 19 controlos tapados passaram a 0 a 1024 px |
| 12 | Assistente sem estado de espera nem limite de tempo | Usabilidade | corrigido: espera e limite no painel; revisto no chat novo |
| 13 | Estilos em linha bloqueados por uma política de segurança estrita | Segurança | corrigido: sem bloqueios com `style-src self`; catálogo corrigido à parte |
| 14 | O esbatimento relê a página toda a cada alteração | Desempenho | corrigido: 161 leituras passaram a 1 |

## Ronda 2: reutilização

| # | Problema | Estado |
|---|---|---|
| 15 | Componentes vão buscar dados e configuração em vez de os receberem | corrigido, com teste |
| 16 | Endereços das páginas escritos em vários componentes | corrigido: `js/routes.js`, com teste |
| 17 | Textos e tipos do negócio dentro de componentes | corrigido: `js/config.js` e propriedades |
| 18 | `MIGRAR.md` e `ARQUITETURA.md` incompletos ou incorretos | corrigido |

## Ronda 3: percurso

| # | Problema | Estado |
|---|---|---|
| 19 | Pesquisar no telemóvel não mostra onde escrever nem que filtros estão ativos | corrigido: campo sempre visível e filtros removíveis |
| 20 | Voltar à lista perde os itens de "Mostrar mais", o lugar e o foco | corrigido: repõe os itens, o lugar e o foco, também ao recarregar |
| 21 | A ficha não tem "Voltar aos resultados" | corrigido: volta pelo histórico e mantém os filtros |
| 22 | Pedir contacto parece falar com o apoio geral | corrigido: página própria, com o nome do prestador |
| 23 | Só o nome do cartão é tocável | corrigido: cartão inteiro tocável |
| 24 | Guardados: remover não atualiza a lista nem permite anular | corrigido: remover com "Anular" |
| 25 | Conselhos errados quando não há resultados; localização sem estado de espera | corrigido: conselho conforme a causa e resultados aproximados |
| 26 | Textos ambíguos ou iguais para ações diferentes | corrigido: “Pedir contacto”, “Falar com o apoio” e “Nas instalações” |

## Ronda 4: testes

| # | Problema | Estado |
|---|---|---|
| 27 | Os testes passam com o site estragado | corrigido: `npm run test:browser` |

## Página inicial e conteúdo

O dono pediu para avançar com tudo e tratar o template como um projeto completo, sem esperar pelo negócio. A solução escolhida em cada caso é uma recomendação nossa e pode ser revertida.

| # | Problema | Solução | Estado |
|---|---|---|---|
| 28 | Página inicial longa | Juntar passos e factos, compactar redes e subir os prestadores, sem retirar blocos pedidos | corrigido: menos 27% a 1280 px e menos 25% a 375 px |
| 29 | O site promete comparar, mas só lista | Criar a comparação lado a lado em Guardados | corrigido: tabela com 2 ou 3 prestadores |
| 30 | Mesma ilustração para profissões diferentes | Desenhar uma por especialidade | corrigido: 24 cenas, uma por especialidade |

## Mapa e galeria, 22 de dezembro de 2026

Três revisões (dispositivos, acessibilidade e código) e um auditor que não participou no trabalho, em duas passagens. Todas em Chrome.

| Área | Antes | Depois |
|---|---|---|
| Experiência | 6 | 8 |
| Design | 7 | 8 |
| Mapa | 5 | 8 |
| Galeria | 7 | 8 |
| Acessibilidade | 7 | 8 |
| Dispositivos | 7 | 8 |
| Código | 7 | 7 |
| Documentação | 7 | 9 |
| Reutilização | 6 | 9 |

**Corrigido:** serviços escondidos no mapa, contagem falsa para leitores de ecrã, mapa perdido ao voltar, "Pedir contacto" fora do ecrã, morada visível com zona aproximada, memória que crescia ao navegar, testes presos aos dados do negócio, ficheiros internos na imagem Docker e cartão tapado pelos botões do mapa.

**Por fazer:**

| Problema | Onde |
|---|---|
| Erros de escrita ("canalisador", "Mirandla") não encontram nada | `js/core/search.js`, `js/core/geocode.js` |
| "arranjar" é largo demais: "arranjar unhas" sugere canalização | `data/taxonomy.json` |
| Uma só fotografia 3:2 aparece com margens laterais | `components/gallery/` |
| Ao voltar, o cartão reabre sem "2 de 5" | `components/map/map.js` |
| Muito ampliado, o mapa tem poucas referências | `components/map/map-draw.js` |
| Primeira visita com muitos pedidos: 142 na pesquisa com mapa | arranque |

**Por verificar:** telemóveis reais, Safari, Firefox, leitores de ecrã e a imagem Docker a correr.

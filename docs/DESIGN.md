# Direção de design

Pedido do dono: coisas bem estruturadas, nos sítios certos, sem complicação, mas com estilo. Sem grandes animações.

## O que estava fraco antes

- **Tudo tem o mesmo peso.** Quase tudo está dentro de uma caixa com contorno, por isso nada se destaca.
- **O amarelo está em todo o lado.** Quando todos os botões chamam, nenhum chama.
- **As listas parecem uma tabela.** Doze faixas iguais, com a imagem pequena e o preço longe do nome.
- **Os títulos repetem-se.** Todas as secções têm o mesmo título à esquerda e o mesmo espaço.
- **A ficha está vazia.** A imagem ocupa o topo e o que a pessoa quer saber fica espalhado.
- **O modo escuro está turvo.** Há fundos esverdeados e acastanhados sem função.

## Princípios

1. **Uma coisa principal por ecrã.** Vê-se em 3 segundos qual é.
2. **Menos caixas.** Separa-se com espaço e alinhamento; depois com uma linha fina; só por fim com uma caixa. Nunca uma caixa dentro de outra.
3. **A cor de destaque tem uma função:** a ação principal. Um botão cheio por zona; os outros são discretos.
4. **O estilo vem da identidade:** o farol, o feixe de luz e as ilustrações, usados em grande e poucas vezes.
5. **O que se compara fica alinhado:** nome, preço e estado sempre no mesmo sítio.
6. **O movimento explica, não enfeita.** Ficam as passagens, os carrosséis e o esbatimento.

## Medidas

| O quê | Valores |
|---|---|
| Espaço | 4, 8, 12, 16, 24, 32, 48, 64, 96 px |
| Entre secções | 96 px no computador, 56 px no telemóvel |
| Entre título e conteúdo | 24 px |
| Texto | 5 tamanhos: pequeno, normal, destaque, título de secção, título de página |
| Peso | Dois: normal e forte |
| Linha de leitura | até 65 caracteres |
| Largura | 1140 px, com uma só grelha de 12 colunas |
| Alvo de toque | 44 px |

Os valores ficam em variáveis, em `css/tokens.css`. Um componente não inventa medidas.

## Páginas

| Página | Estrutura |
|---|---|
| Início | Abertura com pesquisa · serviços em carrossel · prestadores em cartões · como funciona, com os factos · rede · app e redes numa só faixa · perguntas e ajuda |
| Pesquisar | Campo de pesquisa em cima · filtros ativos · resultados com imagem maior e preço junto da ação · filtros ao lado, discretos |
| Ficha | Voltar · nome, zona, estado e nota · galeria · detalhes em secções curtas · semelhantes. O preço e a ação ficam ao lado desde o topo, à vista ao abrir. No telemóvel, a galeria vem primeiro e a ação fica numa barra em baixo |
| Guardados | Lista com seleção e comparação lado a lado |
| Apoio | Uma tarefa: o formulário. Perguntas e contactos em segundo plano |
| Assistente | A conversa ao centro, sem distrações |

## Como se avalia

- Tapar o logótipo e a cor: a página continua organizada?
- Desfocar a imagem: o mais importante ainda se destaca?
- Ver a 1280, 375 e 320 px, em claro e escuro.
- Contar botões cheios à vista: um por zona.

## Referência aprovada

O dono aprovou este design em 21 de dezembro de 2026, e no mesmo dia a barra de navegação ao centro com o menu de apoio. Uma mudança visual compara-se com estas imagens e não pode ficar pior. Se a mudança for pedida, trocam-se as imagens.

| Página | Imagem |
|---|---|
| Início | [claro](referencia/inicio.jpg) · [escuro](referencia/inicio-escuro.jpg) |
| Pesquisar | [ver](referencia/pesquisar.jpg) |
| Pesquisar com mapa | [computador](referencia/mapa.jpg) · [telemóvel](referencia/mapa-telemovel.jpg) |
| Ficha | [ver](referencia/ficha.jpg) |
| Pedir contacto | [ver](referencia/contacto.jpg) |
| Comparar | [ver](referencia/comparar.jpg) |
| Menu de apoio | [ver](referencia/apoio.jpg) |
| Telemóvel | [quatro páginas](referencia/telemovel.jpg) |

# Regras do projeto

A referência para tudo o que se faz aqui e para trazer outros projetos para este formato. Veja também [como migrar um projeto](MIGRAR.md).

**Origem:** “Pedido” é uma regra dada pelo dono do projeto. “Decisão” é uma escolha técnica ou de design feita para cumprir esses pedidos, e pode ser revista.

**Verificação:** “Teste” é confirmada por `npm test`. “Revisão” tem de ser vista por alguém.

## Organização

| # | Regra | Porquê | Origem | Verificação |
|---|---|---|---|---|
| 1 | HTML, CSS e JavaScript simples, sem compilação | Fácil de abrir, perceber e adaptar | Pedido | Revisão |
| 2 | Uma biblioteca só entra quando melhora a experiência. Fica em `vendor/`, com licença | Movimento e usabilidade sem depender de outros sites | Pedido; a forma é decisão | Teste (licença) |
| 3 | Tudo é um componente reutilizável, com pasta própria | Aproveitar noutros projetos | Pedido | Teste |
| 4 | Cada componente tem especificação, com a usabilidade que traz, e exemplo no catálogo | Saber quando e porquê usar | Pedido | Teste |
| 5 | O design fica separado da lógica de negócio | Servir uma empresa completamente diferente | Pedido | Teste (componentes) e revisão |
| 6 | A documentação muda com o código | Não ficar desatualizada | Pedido | Teste (ligações e secções) |

## Design

| # | Regra | Porquê | Origem | Verificação |
|---|---|---|---|---|
| 7 | As cores vêm do tema. Exceções: branco, preto, `#111b1c` e sombras em `rgb()` | Mudar de marca num só sítio | Pedido | Teste |
| 8 | A versão mobile é pensada ao mesmo tempo, com ar de app | Faz parte do design desde o início, não é uma adaptação final | Pedido | Revisão a 375 e 320 px |
| 9 | As ilustrações são originais, em SVG, e seguem o tema | Identidade própria | Pedido | Revisão |
| 10 | Outros sites inspiram funções e comportamentos. Código, textos, imagens e identidade são próprios | O template é público e serve outro negócio | Decisão | Revisão |
| 28 | O design é simples e bem estruturado, com estilo próprio e sem excesso de animação | Percebe-se depressa e tem identidade. Medidas em [DESIGN.md](DESIGN.md) | Pedido | Revisão |
| 29 | O assistente é um chat completo, em painel e em ecrã inteiro | Comporta-se como os bons chats. Regras em [CHAT.md](CHAT.md) | Pedido | Teste e revisão |

## Categorias

Como as definir, com exemplos: [CATEGORIAS.md](CATEGORIAS.md).

| # | Regra | Porquê | Origem | Verificação |
|---|---|---|---|---|
| 25 | Antes de desenhar, organiza-se o que o negócio oferece em categorias e especialidades | A pesquisa, os filtros, a navegação e as imagens dependem disto | Pedido | Revisão |
| 26 | Cada categoria tem ícone, ilustração e texto próprios. Cada especialidade tem a sua ilustração | Distinguem-se num relance e dão qualidade ao design | Pedido | Teste |

## Interação

| # | Regra | Porquê | Origem | Verificação |
|---|---|---|---|---|
| 11 | **Tudo o que desliza esbate a margem** onde há mais conteúdo, com `data-desvanecer` | Percebe-se que há mais para ver | Pedido | Teste |
| 12 | Conjuntos para explorar, como serviços e parceiros, são carrosséis, com o cartão seguinte à espreita | Descobrir sem ocupar a página toda | Pedido | Revisão |
| 13 | A página tem movimento: blocos que surgem, números que contam, filas que andam | Torna a página viva e guia o olhar | Pedido | Revisão |
| 14 | O que se move sozinho tem pausa, e o movimento respeita a definição do dispositivo | Ninguém é impedido de ler | Decisão | Teste (definição do dispositivo) |
| 15 | A informação abre aos poucos, com “saber mais” | Página curta, detalhe para quem quer | Pedido | Revisão |

## Formulários

Medidas e tabela de tipos em [FORMULARIOS.md](FORMULARIOS.md).

| # | Regra | Porquê | Origem | Verificação |
|---|---|---|---|---|
| 32 | Um campo obrigatório tem uma estrela vermelha, explicada uma vez no início do formulário | Sabe-se logo o que é preciso preencher | Pedido | Teste |
| 33 | Cada campo tem etiqueta visível. Dentro tem um exemplo, quando ajuda, que começa por “Ex.:” | O exemplo mostra o formato, mas desaparece ao escrever | Pedido | Teste (etiqueta) |
| 34 | O texto longo tem contador por baixo, à direita, e nunca é cortado sem aviso | Sabe-se quanto falta e não se perde texto | Pedido | Teste |
| 35 | Cada informação usa o tipo de campo próprio | Teclado certo, preenchimento automático e erros claros | Pedido | Teste |
| 36 | O erro aparece junto do campo, diz como corrigir e não surge enquanto se escreve pela primeira vez | Ajuda em vez de repreender | Decisão | Teste (textos) e revisão |

## Avaliações e comentários

Regras completas em [AVALIACOES.md](AVALIACOES.md).

| # | Regra | Porquê | Origem | Verificação |
|---|---|---|---|---|
| 37 | Avaliações e comentários seguem a lógica e o aspeto da conversa. A nota lê-se em texto, nunca só pela cor ou pela forma | Uma só família de componentes, que todos conseguem ler | Pedido; a forma é decisão | Teste (texto) e revisão |
| 38 | Os exemplos dizem que o são, o que fica no dispositivo di-lo, e nada se diz confirmado sem o ser | Avaliações falsas enganam e são ilegais | Decisão | Teste (dados) e revisão |
| 39 | A média sai só das avaliações. “Melhor avaliados” conta também com quantas são | Um só 5 não vale mais do que muitos 4,8 | Decisão | Teste |
| 40 | Uma avaliação por pessoa e prestador. Apagar pode anular-se, e uma falha nunca perde o texto | Contas justas e sem repetir trabalho | Decisão | Teste |

## Navegação

Medidas e fontes em [NAVEGACAO.md](NAVEGACAO.md).

| # | Regra | Porquê | Origem | Verificação |
|---|---|---|---|---|
| 19 | A troca de página parece um movimento, com direção | Percebe-se para onde se foi | Pedido | Teste (direção) |
| 20 | A sidebar entra da esquerda, e a página escolhida nela também | O movimento conta a mesma história | Pedido | Teste (direção) |
| 21 | O que entra por um lado sai pelo mesmo. Voltar é o caminho inverso | Coerência | Decisão | Teste (direção) |
| 22 | Uma passagem demora no máximo 400 ms e nunca impede tocar | Fluida, sem fazer esperar | Decisão | Teste (duração) |
| 27 | Cada publicação aumenta `CACHE` em `sw.js`, e a pessoa decide quando atualizar | Todos recebem a versão nova, inteira | Decisão | Revisão |
| 41 | No computador, os destinos ficam ao centro do cabeçalho, sem caixas. Ao passar o rato, cresce uma linha por baixo, mais clara do que a da página atual | Sóbrio, e vê-se onde se está e para onde se vai | Pedido | Teste no navegador |
| 42 | O apoio abre ali mesmo as formas de contacto que existem e diz se a equipa está disponível | Chega-se a uma pessoa sem perder a página | Pedido; a forma é decisão | Teste no navegador |
| 23 | Voltar repõe o scroll | Continuar onde se estava | Decisão | Revisão |

## Conteúdo da página inicial

| # | Regra | Origem |
|---|---|---|
| 16 | Tem carrossel de serviços, rede de parceiros ou associados, factos, cartão da app para iPhone e Android e redes sociais | Pedido |
| 17 | Há sempre um assistente e apoio ao cliente | Pedido |
| 18 | O que ainda não existe diz “Em breve”. Os números têm de ser comprováveis | Decisão |
| 24 | O template faz-se como um projeto completo, com conteúdo fictício. O que depender do negócio troca-se depois; não fica por fazer à espera dele | Pedido |

## Design e percurso aprovados

Aprovado pelo dono em 21 de dezembro de 2026. Imagens em [DESIGN.md](DESIGN.md#referência-aprovada).

| # | Regra | Porquê | Origem | Verificação |
|---|---|---|---|---|
| 30 | A estrutura, a hierarquia e o estilo aprovados são o ponto de partida de qualquer projeto. Mudam-se a marca, as cores, as imagens e o conteúdo | O nível de qualidade não se perde ao adaptar | Pedido | Comparar com as imagens |
| 31 | O percurso é: pesquisar com o campo sempre à vista, abrir a ficha, pedir contacto, voltar ao mesmo lugar da lista, guardar e comparar | Cada passo leva ao seguinte, sem becos | Pedido | Teste e revisão |

## Galeria da ficha

Regras completas em [GALERIA.md](GALERIA.md).

| # | Regra | Porquê | Origem | Verificação |
|---|---|---|---|---|
| 43 | A ficha abre com uma galeria: mosaico no computador, imagens a deslizar no telemóvel, e “Ver todas” | Percebe-se logo o que se vai encontrar | Pedido | Teste no navegador e revisão |
| 44 | Voltar fecha um nível de cada vez: a imagem, todas as imagens e só depois a ficha | Ninguém sai da página sem querer | Pedido | Teste no navegador |
| 45 | Uma ilustração nunca passa por fotografia de um trabalho. A ficha di-lo uma vez | Uma imagem falsa engana quem escolhe | Decisão | Teste |

## Mapa e localização

Regras completas em [MAPA.md](MAPA.md).

| # | Regra | Porquê | Origem | Verificação |
|---|---|---|---|---|
| 46 | O mapa desenha-se no próprio dispositivo, sem serviços externos, com as cores do tema e a menção obrigatória da fonte | Sem chaves nem dependências de fora, e cumpre a licença CC BY 4.0 | Pedido | Teste e revisão |
| 47 | Quando não há coordenadas exatas do prestador, o mapa mostra o concelho e avisa “Zona aproximada” | Não se promete uma morada que não se conhece | Decisão | Teste |
| 48 | A lista tem sempre os mesmos resultados e funciona mesmo sem mapa ou sem rede | O mapa ajuda a escolher, mas nunca impede de usar o site | Decisão | Teste no navegador |
| 49 | A zona escolhida fica ao centro da parte do mapa que se vê. “Procurar nesta zona” só aparece depois de a pessoa mover o mapa | Tapar o mapa com a lista não é uma escolha da pessoa | Pedido | Teste no navegador |
| 50 | O botão “Lista” ou “Mapa” só existe quando faz falta e nunca tapa ações nem o rodapé | O que tapa uma ação impede-a | Pedido | Teste no navegador |
| 51 | O nome de um concelho escreve-se dentro dele | Um nome sobre o mar ou sobre Espanha engana | Pedido | Revisão |
| 52 | No mapa, nenhum resultado fica escondido por outro: os que se tapavam juntam-se num grupo com o total certo | Um prestador sem marca não existe para quem escolhe pelo mapa | Decisão | Teste e teste no navegador |

## Acrescentar ou mudar uma regra

1. Escreva-a aqui, com o motivo e a origem.
2. Se for possível confirmar com código, junte um teste em `tests/rules.test.mjs`.
3. Se afetar um componente, atualize o `README.md` dele.

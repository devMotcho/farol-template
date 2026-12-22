# Ilustração

Dá identidade e ajuda a reconhecer categorias.

[Ver exemplo no catálogo](../../catalogo.html#illustration) (com o servidor local ligado)

## Quando usar

- **Use:** Na abertura, faixas e cartões.
- **Evite:** Para transmitir informação que não esteja também em texto.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `brandMark()` | função | Símbolo do site, com as cores do tema |
| `heroScene(classe?)` | função | Rua com farol |
| `categoryScene(id)` | função | Cena da categoria, ou texto vazio se não existir |
| `specialtyScene(especialidade, categoria)` | função | Cena da especialidade; se não existir, usa a da categoria |
| `sceneSet(especialidade, categoria, nome, primeira?)` | função | Cinco cenas para uma [galeria](../gallery/README.md): `[{ html, alt, caption, group }]`. Sem cenas próprias, só a capa. `primeira` diz qual vem à frente |

## Exemplo

```js
categoryScene('animais')
specialtyScene('canalizacao', 'casa')
```

## Especialidades

As cenas estão em `specialties.js`. A chave é o `id` da especialidade em `data/taxonomy.json`:

- **Casa:** `canalizacao`, `eletricidade`, `pintura`, `limpeza`, `montagem`
- **Aulas:** `matematica`, `musica`, `linguas`, `estudo`
- **Tecnologia:** `computadores`, `redes`, `sites`, `telemoveis`
- **Eventos:** `catering`, `fotografia`, `festas`, `som`
- **Animais:** `passeios`, `tosquia`, `alojamento-animal`
- **Mobilidade:** `oficina-bicicletas`, `mudancas`, `oficina-auto`, `aluguer-bicicletas`

### Acrescentar uma cena

1. Junte uma linha a `specialtyScenes` com o `id` da especialidade e o interior do SVG (240×130, base em `y=130`).
2. Desenhe um só objeto dominante, com cerca de 110 de altura, e sem texto.
3. Use só as classes de cor: `a` marca, `b` luz, `c` branco, `d` fundo suave, `l` linha da marca, `n` linha branca, `n2` linha escura sobre branco.
4. Faça a silhueta com `a`. As classes `b`, `c` e `d` perdem-se no fundo claro dos cartões.
5. Para uma linha mais grossa, ponha-a em `<g class="l" transform="scale(2)">` e divida as coordenadas por 2.
6. Confirme a 80×43 px, em claro e escuro, nos três temas.

## Cenas da galeria

Cada especialidade tem cinco: a capa, feita com a cena acima, e quatro em `gallery-scenes.js`: pormenor, espaço, material e como chega a si. Ocupam 360×240, até às margens.

1. Junte `id: [[legenda, desenho], …]` a `galleryScenes`, por aquela ordem.
2. Use os blocos de `blocks.js`, como `room()`, `bench()`, `van()` e `items`, para todas parecerem da mesma família.
3. Além de `a`, `b`, `c` e `d`, há `m` médio, `k` fundo, `p` parede, `q` chão e `e` quente; `g` e `h` são linhas grossas e `t` juntas finas.
4. Não desenhe caras, nomes, preços nem nada que pareça um trabalho real.
5. Confirme em claro e escuro, nos três temas, em grande e a 120 px.

## Estados

Modo claro e escuro, nos três temas.

## Usabilidade

- Cada categoria tem uma forma própria, fácil de distinguir.
- As cores vêm do tema, por isso a página mantém-se coerente.

## Acessibilidade

- São decorativas e têm `aria-hidden="true"`; o texto ao lado dá o nome.

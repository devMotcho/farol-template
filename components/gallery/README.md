# Galeria

Mostra imagens em mosaico e deixa ver todas, uma a uma, em ecrã inteiro.

[Ver exemplo no catálogo](../../catalogo.html#gallery) (com o servidor local ligado)

## Quando usar

- **Use:** No topo de uma página de detalhe, com uma ou mais imagens da mesma coisa.
- **Evite:** Para serviços a escolher; use o [carrossel de serviços](../service-carousel/README.md).

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `images` | propriedade | `[{ src, alt, caption?, group?, width?, height?, small? }]`. Em vez de `src`, `html` recebe uma ilustração **de confiança**; o resto é escapado |
| `note` | propriedade | Frase curta sobre a origem das imagens |
| `fallback` | propriedade | `{ images, note }`: o que mostrar se nenhuma das `images` abrir |
| `texts` | propriedade | Textos a trocar, como `{ all: 'Ver fotografias' }`. Dê-os antes de `images` |
| `level` | propriedade | O que está aberto: `{ all, index }`. Mudá-la não emite eventos |
| `nome` | atributo | Nome da galeria, lido por leitores de ecrã |
| `galeria` | evento | `{ action, all, index }`, com `action` igual a `abrir`, `mudar` ou `fechar` |
| `coverOf(image, reserva)` | função pura | HTML da imagem para um cartão. `reserva` aparece se a fotografia não abrir |
| `usable`, `fitOf`, `groupImages`, `validLevel`, `above`, `swipeStep`, `picture` | funções puras | As regras da galeria, para testar ou reutilizar |

Para pôr cada nível no endereço, trave o evento com `preventDefault()` e mude `level` quando o endereço mudar. Sem isso, a galeria funciona sozinha. Exemplo em `js/views/photos.js`.

## Exemplo

```js
const gallery = document.querySelector('image-gallery');
gallery.images = [
  { src: 'fotos/cozinha.jpg', alt: 'Cozinha com bancada nova', caption: 'Depois da obra', group: 'Cozinha', width: 1600, height: 1067 },
  { src: 'fotos/sala.jpg', alt: 'Sala pintada de branco', group: 'Sala', width: 1600, height: 1067 },
];
```

## Estados

- **Sem imagens:** não mostra nada.
- **Uma:** ocupa a largura, sem “Ver todas”.
- **Duas, três, quatro, cinco:** cada número tem a sua disposição, sem lugares vazios.
- **Mais de cinco:** o mosaico mostra cinco e “Ver todas” diz quantas há. Numa coluna até 52rem, mostra quatro.
- **Todas as imagens:** por grupos, com índice quando há mais do que um.
- **Visor:** uma imagem, com contador, setas e legenda.
- **Ampliada:** só fotografias.
- **Imagem que não abre:** se falhou só `small`, tenta `src`. Se também falhar, sai, e as outras ocupam o lugar.

## Usabilidade

- Tocar numa imagem abre logo essa imagem.
- No telemóvel desliza-se de lado, com o contador à vista.
- Uma imagem muito alta ou muito larga aparece inteira, em vez de cortada.
- Fechar sobe um só nível e volta à imagem de onde se partiu.
- As imagens vizinhas carregam antes, para não se esperar entre elas.
- “Ver todas” fica por baixo do mosaico. No telemóvel é só um ícone, no canto.
- Um toque duplo em “Fechar” conta como um: não carrega no que está por baixo.
- Dois toques ampliam uma fotografia no ponto tocado.

## Acessibilidade

- As vistas são `<dialog>`: o foco fica lá dentro e Escape fecha.
- No visor, as setas, Início e Fim do teclado mudam de imagem.
- Ampliada, a imagem é uma zona com nome e as setas percorrem-na, com o foco em qualquer botão.
- Há sempre botões, além dos gestos.
- O número e a descrição da imagem são anunciados.
- Nas pontas, a seta usa `aria-disabled`, para o foco não se perder.
- Com movimento reduzido, muda sem animação.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/gallery/`, `components/scroll-fade/`, `components/reveal/`, `components/button/`.
- **Entra:** `images` e, se quiser, `note`, `fallback` e `texts`.
- **Sai:** o evento `galeria`.

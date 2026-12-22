# Folha deslizante

Mostra uma lista por cima de um mapa ou cabeçalho no telemóvel, deixando arrastar a pega entre três alturas sem criar scroll dentro de scroll.

[Ver exemplo no catálogo](../../catalogo.html#pull-sheet) (com o servidor local ligado)

## Quando usar

- **Use:** No telemóvel, quando quer manter um mapa (ou resumo) visível no topo enquanto a pessoa desliza e abre a lista de resultados por cima.
- **Evite:** Para diálogos ou tarefas curtas que tapam a página toda; use o [painel](../panel/README.md).

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `ativa` | atributo / propriedade | Liga o comportamento de folha deslizante. Sem ele, `<pull-sheet>` comporta-se como um bloco normal |
| `level` | propriedade | Altura atual: `'baixa'`, `'meia'` ou `'alta'`. Mudá-la move a folha para esse nível |
| `altura` | atributo | Reflete a altura de repouso (`'baixa'` ou `'meia'`) |
| `nivel` | atributo | Reflete a altura atual, para o CSS da página |
| `height` | leitura | Quanto da zona anterior fica tapado em píxeis quando a página está no topo |
| `texts` | propriedade | Textos da pega e anúncios: `{ up, down, levels: { baixa, meia, alta } }` |
| `altura` | evento | `{ level, height }` sempre que a altura ou o estado mudam |
| `tamanho` | evento | Quando a janela muda. Ouça-o em vez de `matchMedia`, para a página não ficar presa na memória ao sair |
| `handle` | leitura | O botão da pega, por exemplo para lhe dar o foco |
| `nearestLevel(y, speed, tops)` | função pura | Escolhe o nível mais próximo tendo em conta a velocidade do gesto |

## Exemplo

```html
<pull-sheet>
  <section class="resultados">…</section>
</pull-sheet>
```

```js
const sheet = document.querySelector('pull-sheet');
sheet.active = matchMedia('(max-width: 56.25em)').matches;
sheet.addEventListener('altura', (e) => {
  map.inset = { bottom: e.detail.level === 'alta' ? 0 : e.detail.height };
});
```

## Estados

- **Desativada (computador):** comporta-se como um bloco comum, sem pega visível.
- **Baixa:** deixa o mapa quase todo à vista, mostrando apenas o início da lista.
- **Meia (inicial):** divide o ecrã entre o mapa e os primeiros resultados.
- **Alta:** sobe até logo abaixo do cabeçalho preso, deixando ler e fazer scroll pela lista inteira usando o scroll da própria página.

## Usabilidade

- Quem desliza é a própria página: não há scroll preso dentro de outro scroll, e o botão voltar repõe o sítio exato.
- A pega responde à velocidade do gesto (um toque rápido para cima ou para baixo avança logo um nível).
- Tocar na pega sobe um nível de cada vez; em cima, desce até baixo. Chega-se às três alturas sem arrastar.

## Acessibilidade

- A pega é um botão real com `aria-label` e `aria-expanded`.
- Com o teclado, as setas para cima e para baixo mudam de nível e anunciam o novo estado numa região `role="status"`.
- Em modo de alto contraste (`forced-colors`), ganha contorno e pega visíveis.
- Com movimento reduzido, as trocas de nível acontecem sem animação.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/pull-sheet/`, `components/reveal/`.
- **Entra:** conteúdo HTML dentro de `<pull-sheet>`, `active`, `level` e `texts` opcionais.
- **Sai:** o evento `altura`.

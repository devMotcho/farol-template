# Esbatimento de scroll

Mostra que há mais conteúdo, esbatendo a margem nessa direção.

[Ver exemplo no catálogo](../../catalogo.html#scroll-fade) (com o servidor local ligado)

## Quando usar

- **Use:** Em todas as zonas que deslizam. É a regra deste projeto.
- **Evite:** Em zonas onde tudo cabe; o efeito não aparece, mas o atributo é desnecessário.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `data-desvanecer="x"` | atributo | Desliza na horizontal |
| `data-desvanecer="y"` | atributo | Desliza na vertical |
| `data-desvanecer="sempre"` | atributo | Fila sem fim: esbate sempre os dois lados |
| `data-mais` | atributo automático | `inicio`, `fim` ou ambos; não o escreva à mão |
| `startScrollFade({ footer }?)` | função | Liga o efeito uma vez por página. `footer` é o seletor do rodapé, onde o efeito da página inteira sai |
| `hiddenSides(medidas)` | função pura | Calcula os lados com conteúdo escondido |

## Exemplo

```html
<div data-desvanecer="x">…</div>
```

## Estados

Sem mais conteúdo, só no fim, só no início e dos dois lados.

## Usabilidade

- Substitui a dúvida “acabou aqui?” por um sinal visual constante.
- O foco do teclado não para na zona esbatida.
- Desaparece no fim, para confirmar que não há mais nada.
- Na página inteira, sai antes do rodapé e não bloqueia toques.

## Desempenho

- Mede só as zonas que mudaram, uma vez por fotograma.
- Deteta mudanças no tamanho da zona e dos filhos diretos. Um filho com `position: absolute` a sair do pai direto não é detetado.

## Acessibilidade

- É decorativo: não substitui texto como “Mostrar mais”.
- Uma zona sem elementos focáveis precisa de `tabindex="0"` e nome.
- O que está fora do fluxo, como `.so-leitor`, desliza com a zona. Por isso a zona tem `position: relative`: sem ela, o painel de fora ganhava espaço vazio para deslizar.
- É retirado no modo de alto contraste e não anima com movimento reduzido.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/scroll-fade/`.
- **Entra:** o atributo `data-desvanecer` e o seletor `footer`.
- **Sai:** atributo `data-mais`.

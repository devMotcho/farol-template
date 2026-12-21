# Passagem entre páginas

Anima a troca de página para mostrar de onde se veio e para onde se foi.

[Ver exemplo no catálogo](../../catalogo.html#page-transition) (com o servidor local ligado)

## Quando usar

- **Use:** Ao mudar de página.
- **Evite:** Ao filtrar, ordenar ou atualizar a mesma página. Aí muda só o conteúdo.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `transitionKind({ from, to, order, back, menu, entered })` | função pura | Escolhe o movimento. `order` são os separadores, pela ordem da barra; o resto é detalhe. Ao voltar, `entered` é o movimento com que se entrou |
| `changePage(movimento, trocar)` | função | Troca o conteúdo e anima. Se `trocar` falhar, limpa a passagem e devolve o erro |
| `trackHistory({ order, home })` | função | `home` é o endereço da primeira página. Devolve `start`, `visit({ from, to, menu })`, a chamar em cada `popstate`, e `drawn()`, a chamar com a página já à vista |
| `lastWins()` | função | Só o último pedido de página desenha |
| `plainClick(evento)` | função pura | Falso com Cmd, Ctrl, Shift, Alt ou outro botão |
| `remember(dados)` | função | Junta dados à entrada atual do histórico. `pagina` e `passagem` são reservados |
| `recall()` | função | Devolve os dados da entrada atual |
| `--passagem-entra`, `--passagem-sai` | variáveis CSS | Durações: 340 e 280 ms |

| Movimento | Quando | O que se vê |
|---|---|---|
| `direita` | Separador mais à direita na barra | As duas páginas andam para a esquerda |
| `esquerda` | Separador mais à esquerda | As duas páginas andam para a direita |
| `entrar` | Abrir um detalhe, ou pedir contacto a partir da ficha | A página nova tapa a anterior, vinda da direita |
| `sair` | Voltar do detalhe | A página sai pela direita e a anterior reaparece |
| `menu` | Escolha na sidebar | A página vem da esquerda e tapa tudo |
| `menu-volta` | Voltar de uma escolha na sidebar | A página sai pela esquerda e a anterior reaparece |

## Exemplo

```js
changePage(transitionKind({ from: '', to: 'pesquisar', order: ['', 'pesquisar'] }), () => { main.innerHTML = '…'; });
```

Repor quantos itens estavam à vista, ao voltar à lista:

```js
let limit = recall().limite ?? 12;
more.onclick = () => { limit += 12; remember({ limite: limit }); show(); };
```

## Estados

Parada, a passar, interrompida por outra escolha e sem animação.

## Usabilidade

- A direção segue a ordem da barra, por isso a página vem do lado em que se tocou.
- Voltar inverte o movimento com que se entrou e repõe o scroll, mesmo depois de recarregar.
- Se mudar de ideias a meio, fica a última página pedida.
- As barras ficam paradas, como ponto de referência.
- No telemóvel atravessa o ecrã; em ecrã largo anda só 90 px, com esbatimento.
- Pode tocar durante a passagem, sem esperar que acabe.

## Acessibilidade

- Com movimento reduzido no dispositivo, a troca é imediata.
- O foco passa para o conteúdo da página nova.
- Se o navegador já animar o gesto de voltar, não se anima outra vez.

## Suporte

Usa a [View Transition API](https://developer.mozilla.org/docs/Web/API/View_Transition_API). Um navegador sem ela troca de página sem animação.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/page-transition/`, `components/reveal/`.
- **Entra:** `order` e `home`.
- **Sai:** o movimento escolhido e, em `history.state`, `pagina` e `passagem`.

Neste site, a ordem e a leitura dos endereços estão em `js/routes.js`. O CSS dá nome próprio a `.topo` e `.abas`, da navegação, para ficarem paradas.

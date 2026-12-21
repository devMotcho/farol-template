# Navegação e movimento

Como as páginas mudam e porquê.

## O que fazem as outras plataformas

| Fonte | O que diz | O que fazemos |
|---|---|---|
| [Material, Android](https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md) | Movimento num eixo quando os ecrãs têm relação espacial; esbatimento quando não têm. 300 ms por omissão no eixo partilhado | Eixo horizontal nos separadores e no detalhe |
| [Apple, Motion](https://developer.apple.com/design/human-interface-guidelines/motion) | Movimento com propósito, breve, opcional, que segue o gesto e se pode interromper | Entradas e saídas pelo mesmo lado; toques nunca bloqueados |
| [Chrome, navigation drawer](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-components/navigation-drawer) | `<dialog>` modal, com gesto, botão, Escape e toque fora | A sidebar tem as quatro formas de fechar |
| [View Transition API](https://developer.mozilla.org/docs/Web/API/View_Transition_API) | O navegador anima entre dois estados da página | Usada na troca de página, sem biblioteca |

**Onde nos afastamos:** o Material usa esbatimento, e não deslize, ao trocar de separador na barra inferior. Aqui deslizam, a pedido do dono do projeto. A Apple também recomenda contenção em ações muito frequentes; por isso as passagens são curtas. Se cansarem no uso diário, reduza `--passagem-longe` em `page-transition.css`.

## Medidas

| O quê | Entrar | Sair |
|---|---|---|
| Página | 340 ms | 280 ms |
| Sidebar e painéis | 320 ms | 240 ms |

- **Entrar:** `cubic-bezier(.05, .7, .1, 1)`: começa depressa e pousa devagar.
- **Sair:** a sidebar e os painéis usam `cubic-bezier(.3, 0, .8, .15)`: aceleram para fora.
- **Distância da página:** largura do ecrã no telemóvel, 90 px em ecrã largo.

As duas curvas são as que o Material indica para entrar e sair do ecrã. As durações são escolhas nossas dentro da escala dele.

## Que movimento usar

1. Mudou só o conteúdo da mesma página? **Sem passagem.**
2. Escolheu na sidebar? **Da esquerda.**
3. Abriu um detalhe, ou pediu contacto a partir dele? **Da direita, por cima.**
4. Trocou de separador? **Do lado em que ele está na barra.**
5. Voltou atrás? **O inverso do movimento com que entrou.** Fica guardado em cada entrada do histórico.

## O que é sempre verdade

- **O último pedido ganha.** Uma página pedida antes nunca aparece depois, mesmo com os dados por chegar.
- **Um endereço errado diz “Página não encontrada”**, com ligação para o início.
- **O scroll sobrevive a recarregar**, guardado em `sessionStorage` até fechar o separador.
- **Filtrar não anima:** usa `history.replaceState(history.state, …)`, que conserva o estado.

Para uma página guardar algo seu, como os itens de “Mostrar mais”, use `remember()` e `recall()`, de [page-transition](../components/page-transition/README.md).

## Versões e funcionamento offline

- Depois da primeira visita, os ficheiros vêm logo da cópia guardada, sem esperar pela rede.
- A versão nova é descarregada completa, à parte. As duas nunca se misturam.
- Aparece “Nova versão disponível”. A página só recarrega ao tocar em “Atualizar”; “Depois” esconde o aviso até à próxima visita.
- **Em cada publicação, aumente `CACHE` em `sw.js`.** Sem isso, quem já visitou o site não recebe as alterações.
- Em `localhost`, a rede vem primeiro, para ver logo o que se edita.

## Acrescentar uma página

Acrescente-a a `PAGES`, em `js/routes.js`. Com `menu`, é um separador, pela ordem da lista; sem ele, anima como detalhe.

## Cuidado ao dar nome a elementos

O que tem `view-transition-name` fica parado durante a passagem. Não o ponha em algo que possa ficar com `display: none` a meio: o navegador cancela a animação sem avisar. Foi o que aconteceu com o esbatimento do fundo na página Guardados.

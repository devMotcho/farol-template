# Sidebar

Menu com todas as páginas e serviços, que entra da esquerda.

[Ver exemplo no catálogo](../../catalogo.html#side-nav) (com o servidor local ligado)

## Quando usar

- **Use:** Para mostrar tudo o que existe, incluindo o que não cabe na barra principal.
- **Evite:** Como única forma de chegar às páginas principais. Essas ficam sempre à vista.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `<side-nav>` | elemento | Uma vez por página |
| `menu` | propriedade | `{ title, links, more?, actions? }` |
| `links` | lista | `[{ id, label, href, icon }]` |
| `more()` | função | Pedida ao abrir. Devolve outro grupo, `{ title, links }`, ou uma promessa dele |
| `actions` | lista | `[{ open, label, icon }]`; `open` é o painel a abrir |
| `data-abrir="menu"` | atributo | Abre a sidebar |
| `menu:escolha` | evento | Avisa que a página foi escolhida aqui. `detail` é o endereço |
| `shouldClose(gesto)` | função pura | Decide se o arrasto fecha |

## Exemplo

```js
document.querySelector('side-nav').menu = {
  title: 'Maré Baixa', links,
  more: () => ({ title: 'Géneros', links: [{ label: 'Poesia', href: '/poesia', icon: 'livro' }] }),
};
```

## Estados

Fechada, a entrar, aberta, a ser arrastada e a sair.

## Usabilidade

- Entra e sai pelo mesmo lado: demora 0,32 segundos a entrar e 0,24 a sair.
- Deixa ver parte da página, para se perceber que basta tocar fora.
- Em ecrã tátil, segue o dedo. Fecha com um terço do caminho ou com um gesto rápido.
- A página escolhida entra também da esquerda e tapa a sidebar, mesmo ao trocar de serviço dentro de Pesquisar.
- Abrir uma ligação noutro separador deixa a sidebar aberta.

## Acessibilidade

- É um `<dialog>` modal: prende o foco, fecha com Escape e devolve o foco ao botão.
- O gesto nunca é a única forma de fechar.
- A página atual tem `aria-current` e cor diferente.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/side-nav/`, `components/panel/`, `components/page-transition/`, `components/reveal/`, `components/illustration/`, `components/button/`.
- **Entra:** `menu` e o evento `rota`, no `document`, com o `id` da página atual.
- **Sai:** evento `menu:escolha`.

Abre com o evento `abrir:menu`, no `document`. A navegação emite-o ao tocar em `data-abrir="menu"`; sem ela, emita-o.

# Painel de aparência

Adapta cores, modo, cantos e tamanho do texto.

[Ver exemplo no catálogo](../../catalogo.html#theme-panel) (com o servidor local ligado)

## Quando usar

- **Use:** Quando faz sentido deixar a pessoa escolher.
- **Evite:** Quando a marca é fixa; retire o botão que o abre.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `data-abrir="tema"` | atributo | Abre o painel |
| `options` | propriedade | `{ themes, prefs, change, reset }` |
| `themes` | lista | `[{ id, name, colors }]` |
| `prefs()` | função | Devolve `{ theme, mode, radius, text, brandColor }` |
| `change(alteração)`, `reset()` | funções | Chamadas a cada escolha. Quem as dá guarda e aplica |

Neste site, os temas estão em `js/core/theme.js` e as preferências em `js/core/store.js`.

## Exemplo

```js
panel.options = { themes: THEMES, prefs: store.prefs, change: store.setPrefs, reset: store.resetPrefs };
```

## Estados

Tema original, cor personalizada e reposto.

## Usabilidade

- Cada escolha vê-se logo.
- Repor aparência desfaz tudo.
- Cores claras são escurecidas para manter o texto legível.

## Acessibilidade

- Usa controlos nativos e aceita Escape.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/theme-panel/`, `components/panel/`, `components/segmented/`, `components/illustration/`, `components/field/`, `components/button/`.
- **Entra:** `options`.
- **Sai:** chamadas a `change()` e `reset()`.

Para aplicar as escolhas à página, copie também `applyTheme()`, de `js/core/theme.js`.

Abre com o evento `abrir:tema`, no `document`. A navegação emite-o ao tocar em `data-abrir="tema"`; sem ela, emita-o.

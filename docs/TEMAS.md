# Temas

O painel Aparência permite escolher tema, modo, cantos, tamanho do texto e cor da marca. A escolha fica no dispositivo.

## Acrescentar um tema

Em `css/themes.css`:

```css
[data-theme=novo]{--marca:#234b35;--luz:#ffd166;--tinta-clara:#17251d;--fundo-claro:#f8faf8;--fundo-escuro:#121412}
```

Em `THEMES`, no ficheiro `js/core/theme.js`:

```js
{ id: 'novo', name: 'Novo', colors: ['#234b35', '#ffd166'] },
```

| Variável | Uso |
|---|---|
| `--marca` | Abertura, símbolo e botões no modo claro; precisa de contraste com branco |
| `--luz` | Farol, ilustrações e botões no modo escuro; precisa de contraste com texto escuro |
| `--tinta-clara` | Texto no modo claro |
| `--fundo-claro`, `--fundo-escuro` | Fundos, quase neutros. A cor fica para a marca e a luz |

As restantes cores são calculadas em `css/tokens.css`. `--acao` enche só o botão principal; o que está escolhido, como um filtro ou um separador, usa `--escolha`. A cor escolhida no painel é escurecida até ter contraste de 7:1 com branco.

## Tema inicial

1. Altere `defaults` em `js/config.js`.
2. Em `index.html`, ponha os mesmos valores em `<html data-theme data-mode data-radius data-text>`.
3. Em `index.html`, ponha em `theme-color` a primeira cor do tema, ou `brandColor` se o usar.

Sem os passos 2 e 3, a página abre com a aparência antiga e muda a seguir. `npm test` avisa se faltarem.

Quem já escolheu uma aparência mantém a sua. Para uma empresa com marca fixa, retire `theme` de `menu` e de `actions`, em `startShell()`, no `js/wiring.js`.

São usadas `light-dark()` e `color-mix()`. Conte com Safari 17.5, Chrome 123 e Firefox 120, ou versões mais recentes.

## Ilustrações

Estão em `components/illustration/illustration.js`, em SVG original, e seguem as cores do tema. `heroScene()` é a cena do topo e `scenes` tem uma por categoria, com o mesmo `id` de `data/taxonomy.json`. Uma categoria sem ilustração mostra o ícone.

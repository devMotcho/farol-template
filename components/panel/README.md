# Painel

Mostra uma tarefa curta sem sair da página.

[Ver exemplo no catálogo](../../catalogo.html#panel) (com o servidor local ligado)

## Quando usar

- **Use:** Para aparência, filtros e assistente.
- **Evite:** Para conteúdo longo ou que precise de endereço próprio.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `panelHeader({ id, title, note?, image?, logo? })` | função | Cabeçalho com botão Fechar. `logo: true` mostra o símbolo com as cores do tema |
| `closeOnBackdrop(dialog)` | função | Fecha ao tocar fora |
| `data-fechar` | atributo | Fecha o painel |
| `.painel-corpo` | classe | Zona que desliza |

## Exemplo

```html
<dialog class="painel" aria-labelledby="meu-titulo">
  ${panelHeader({ id: 'meu-titulo', title: 'Filtros' })}
  <div class="painel-corpo" data-desvanecer="y">…</div>
</dialog>
```

## Estados

Fechado, aberto e com conteúdo a deslizar.

## Usabilidade

- No telemóvel sobe da margem inferior, perto do polegar.
- O cabeçalho fica fixo, por isso Fechar está sempre à vista.
- Num ecrã muito baixo ocupa a altura toda, com o cabeçalho mais compacto.
- Tocar num espaço vazio interior não fecha o painel por engano.

## Acessibilidade

- Abra com `showModal()`: prende o foco e aceita Escape.
- O `id` do título liga-se a `aria-labelledby`.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/panel/`, `components/illustration/`, `components/button/`.

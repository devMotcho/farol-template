# Componentes

```text
index.html
css/   tokens, temas, base e um ficheiro por área
js/
  config.js       dados da empresa
  app.js          arranque e rotas
  core/           lógica partilhada
  components/     interface reutilizável
  views/          Início, Pesquisar, Prestador, Guardados e Apoio
data/             conteúdo de demonstração
tests/            testes da lógica
```

| Elemento | Entrada | Resultado |
|---|---|---|
| `<app-header>`, `<app-tabbar>`, `<app-footer>` | `config.js` | Navegação |
| `<search-box>` | dados carregados | Abre a pesquisa filtrada |
| `<filter-form>` | propriedade `value` | Evento `filtros` |
| `<listing-card>` | propriedade `listing` | Guarda ou abre pedido |
| `<theme-panel>` | evento `abrir:tema` | Altera preferências |
| `<assistant-panel>` | evento `abrir:assistente` | Conversa e ligações |
| `<support-form>` | atributo `servico` opcional | Regista ou envia pedido |

Qualquer botão com `data-abrir="tema"` ou `data-abrir="assistente"` abre o painel correspondente.

## Acrescentar uma página

1. Crie `js/views/nome.js` e exporte `{ title, render(root, query, id) }`.
2. Importe-a e registe-a em `routes`, no `js/app.js`.
3. Se for de navegação principal, acrescente-a a `LINKS` em `navigation.js` e ajuste as cinco colunas de `.abas` em `navigation.css`.
4. Acrescente o ficheiro à lista de `sw.js` e aumente a versão de `CACHE`.

## Regras

- Use `esc()` em todos os valores inseridos em HTML.
- Use as variáveis CSS dos temas, sem cores fixas, exceto branco e tinta escura sobre `--marca` ou `--luz`.
- Mantenha as funções de `core/search.js` sem acesso à página.
- Para usar uma API, altere `core/data.js` e devolva o mesmo formato dos ficheiros JSON.

## Contactos de um prestador

Em `data/listings.json` pode acrescentar `phone`, `email` e `address`. A página `#/servico/id` só mostra os botões Ligar, Enviar email e Ver no mapa quando esses campos existem.

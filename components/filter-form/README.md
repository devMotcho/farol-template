# Filtros

Refina os resultados por serviço, zona e atendimento.

[Ver exemplo no catálogo](../../catalogo.html#filter-form) (com o servidor local ligado)

## Quando usar

- **Use:** Ao lado dos resultados ou dentro de um painel.
- **Evite:** Para começar uma pesquisa na página inicial.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `options` | propriedade | `{ categories, districts, modes, labels? }`. Defina-a antes de `value` |
| `modes` | lista | `[{ id, name }]`; `categories` e `districts` são como na caixa de pesquisa |
| `labels` | objeto | Troca textos: `category`, `district`, `town`, `mode`, `noDistrict` |
| `value` | propriedade | Filtros atuais; desenha o formulário |
| `filtros` | evento | `{ cat, distrito, concelho, modo }` em `detail`, sempre com os quatro |

## Exemplo

```js
form.options = { categories, districts, modes: [{ id: 'online', name: 'Online' }] };
form.value = { cat: 'casa' };
form.addEventListener('filtros', (e) => aplicar({ ...filtros, ...e.detail }));
```

## Estados

Vazio, ativo e com o concelho indisponível.

## Usabilidade

- Os resultados mudam logo, sem botão Aplicar.
- Mudar de distrito limpa o concelho antigo.
- O texto, “Aberto agora” e “Perto de mim” ficam fora: usam-se mais e estão sempre à vista na página.

## Acessibilidade

- O foco mantém-se em Limpar filtros depois de limpar.
- Cada campo tem etiqueta sempre visível.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/filter-form/`, `components/field/`, `components/button/`.
- **Entra:** `options` e depois `value`.
- **Sai:** evento `filtros`, a cada mudança.

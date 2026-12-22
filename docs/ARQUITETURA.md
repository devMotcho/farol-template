# Arquitetura

```text
index.html          site
catalogo.html       catálogo de componentes
components/         uma pasta por componente
css/                variáveis, temas, base e disposição das páginas
js/
  config.js         dados da empresa
  routes.js         endereços, títulos, menu e ordem das páginas
  wiring.js         liga componentes a dados, textos e endereços
  app.js            arranque e troca de página
  core/             lógica partilhada
  views/            páginas: juntam componentes e dados
data/               conteúdo de demonstração
vendor/             bibliotecas externas e licenças
docs/               documentação geral
tests/              testes automáticos
```

## Como se liga

1. `app.js` lê o endereço, carrega os dados e escolhe a página em `views/`.
2. A página junta componentes. O que se repete entre páginas, como o cartão e os formulários, liga-se em `wiring.js`.
3. Os componentes recebem tudo por propriedades e atributos, e avisam por eventos ou funções recebidas.
4. `core/store.js` guarda preferências, guardados e registos de pedidos no dispositivo.

As dependências seguem um sentido: páginas → `wiring.js` → componentes. Um componente só usa outros componentes e ajudas de `core` sem dados nem estado: `dom.js`, `icons.js` e `geo.js`. Nada em `core` importa um componente.


## Acrescentar uma página

1. Crie `js/views/nome.js` e exporte `{ render(root, query, id) }`.
2. Acrescente uma linha a `PAGES`, em `js/routes.js`: nome, título e, para a pôr no menu, `menu`. A ordem da lista é a do menu e a da animação. Se tiver ligações para ela, acrescente o endereço a `to`.
3. Junte a vista a `views`, no `js/app.js`, com o mesmo nome.
4. Acrescente o ficheiro a `sw.js` e aumente a versão de `CACHE`.

## Dados

`core/data.js` é o único ponto de acesso. Para usar uma API, altere esse ficheiro e devolva o mesmo formato.

`loadData()` completa o que falta e ignora registos sem `id` ou `name`, com um aviso na consola. O que não existe não aparece na página.

**Prestador** (`listings.json`), só `id` e `name` são obrigatórios:

| Campo | Exemplo |
|---|---|
| `category`, `specialty`, `district`, `town` | `id` existente em `taxonomy.json` |
| `summary`, `keywords`, `priceFrom` | `"Pequenas fugas"`, `["esquentador"]`, `35` |
| `does` | Até três frases curtas sobre o que faz: `["Troca de torneiras"]`. Também se pesquisam |
| `modes` | `["domicilio", "online", "presencial"]` |
| `hours` | `[{ "days": [1, 2], "from": "09:30", "to": "13:00" }]` |
| `images` | Fotografias, por ordem; a primeira é a capa. Formato em [GALERIA.md](GALERIA.md). Sem elas, há ilustrações |
| `lat`, `lng`, `exact` | Coordenadas opcionais para o mapa. Formato em [MAPA.md](MAPA.md). Sem elas, usa o concelho |
| `phone`, `email`, `timeZone` | Contactos e fuso horário próprios |
| `address` | Morada. Só se mostra com `exact: true`; sem isso, não a escreva: o ficheiro é público |

Em `days`, 0 é domingo. Vários intervalos permitem pausa de almoço. Se `to` não for depois de `from`, fecha no dia seguinte.

**Avaliações e perguntas** (`reviews.json`): opcionais, por prestador. Formato e servidor em [AVALIACOES.md](AVALIACOES.md). `core/reviews.js` junta-as ao que se escreveu no dispositivo.

**Categorias, especialidades e zonas** (`taxonomy.json`): veja [CATEGORIAS.md](CATEGORIAS.md).

## Decisões

| Decisão | Vantagem | Custo |
|---|---|---|
| Sem compilação | Simples de abrir e alterar | Menos automatismos |
| Embla só na rede de parceiros | Fila sem fim, com arrasto | Um ficheiro externo para manter atualizado |
| Endereços com `#/` | Funciona em alojamento estático e em app | Menos indicado para motores de busca |
| CSS com `@import` | Uma só lista de componentes | Mais pedidos na primeira visita |

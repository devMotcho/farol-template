# Mapa

Mostra formas geográficas, pontos com preço, nomes de localidades e cartão de detalhe, desenhado no próprio dispositivo sem serviços externos.

[Ver exemplo no catálogo](../../catalogo.html#map) (com o servidor local ligado)

## Quando usar

- **Use:** Quando a localização ajuda a comparar resultados (pesquisa por zona, distrito ou concelho) ou para situar um prestador na ficha.
- **Evite:** Quando a zona não muda a escolha (por exemplo, serviços exclusivamente online) ou para mostrar ruas exatas sem um servidor de mapas próprio.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `options` | propriedade | `{ map, home, credit?, texts?, card?, limits?, min?, max?, maxFit? }`. `map` é o resultado de `readTopology()` (com `land`, `places` e `wide` opcionais); `home` são os limites iniciais; `card(id)` devolve o elemento do cartão flutuante |
| `points` | propriedade | `[{ id, lat, lng, label, name }]`, por ordem de prioridade. Sem `label`, o ponto aparece como marca simples |
| `circles` | propriedade | Zonas aproximadas: `[{ lat, lng, radius }]`, com raio em metros |
| `area` | propriedade | Lista de IDs das formas a destacar (por exemplo, os concelhos de um distrito) |
| `highlight` | propriedade | ID do registo a realçar (por exemplo, ao passar o rato no cartão da lista) |
| `inset` | propriedade | Margens tapadas por outros elementos: `{ top, right, bottom, left }` em píxeis |
| `bounds` | leitura | Limites visíveis (descontando `inset`): `{ south, west, north, east }` |
| `place` | propriedade | `{ lat, lng, zoom }`. A meio de uma viagem, é o destino |
| `restore(place, { moved })` | método | Repõe uma vista guardada. Com `moved: false`, o último `fit()` volta a valer quando o tamanho mudar |
| `boundsOfShapes(ids)` | método | Devolve os limites que juntam as formas com os IDs dados |
| `fit(bounds, opts)` | método | Enquadra os limites pedidos (`{ smooth, exact }`) |
| `zoomBy(step, at)` | método | Amplia ou afasta sem mexer no ponto `at` |
| `select(id, opts)` | método | Abre o cartão do registo indicado |
| `close(opts)` | método | Fecha o cartão aberto |
| `grow(on)` | método | Alterna o estado ampliado (`aumentado`) |
| `gestos` | atributo | `pagina` (por omissão: exige Ctrl/⌘ ou dois dedos), `lado` (um dedo livre no telemóvel) ou `livre` |
| `parado` | atributo | Mostra o mapa bloqueado até a pessoa tocar em “Mexer no mapa” |
| `sem-aumentar` | atributo | Esconde o botão de aumentar o mapa |
| `mover` | evento | `{ bounds, place }`, disparado depois de a pessoa parar de mexer no mapa |
| `parar` | evento | `{ place, moved }`, sempre que o mapa para. `moved` diz se foi uma pessoa. Sirva-se dele para guardar a vista |
| `escolher` | evento | `{ id, by }` ao abrir o cartão de um ponto |
| `apontar` | evento | `{ ids }` ao passar o rato ou focar um ponto (vazio ao sair) |
| `fechar` | evento | Ao fechar o cartão flutuante |
| `ampliar` | evento | `{ on }` ao aumentar ou reduzir o mapa |
| `centrar` | evento | Ao carregar em “Ver tudo”, que repõe o último `fit()` |
| `mapCard(item)` | função pura | Cartão pequeno para o interior do mapa (em `map-card.js`), com os mesmos dados de `<listing-card>` |

Defina `options` antes de `points`, `area`, `circles` ou `fit()`.

## Exemplo

```js
import { readTopology } from '../../js/core/geo.js';
import { mapCard } from '../../components/map/map-card.js';

const map = document.querySelector('area-map');
map.options = {
  map: readTopology(topology),
  home: { south: 36.9, west: -9.6, north: 42.2, east: -6.1 },
  credit: 'Fonte: DGT, CAOP 2025 (CC BY 4.0), limites simplificados',
  card: (id) => mapCard(itemsById.get(id)),
};
map.points = [{ id: 's01', lat: 41.806, lng: -6.757, label: '35 €', name: 'Cano da Serra, desde 35 €' }];
```

## Estados

- **Normal:** mostra costa, fronteira com Espanha, distritos, concelhos e nomes sem sobreposição.
- **Grupo:** os pontos que se tapavam juntam-se num círculo com o total. Tocar nele amplia até se separarem. Se forem do mesmo sítio, abre o cartão com setas. Nenhum registo fica sem marca: a soma das marcas é sempre o total.
- **Preço:** um ponto com espaço mostra o seu `label`.
- **Selecionado ou destacado:** o ponto fica em destaque acima dos restantes e abre o cartão (junto ao ponto no computador, ou preso ao fundo em ecrãs estreitos).
- **Zona aproximada:** desenha um círculo com o raio indicado, sem prometer morada exata.
- **Parado:** mostra o botão “Mexer no mapa” para não prender o scroll da página.
- **Sem rede ou falha:** a lista continua disponível com os mesmos resultados.

## Usabilidade

- Passar o rato num cartão da lista destaca o ponto no mapa, e vice-versa.
- O mapa nunca prende o scroll por acidente na página de detalhe (`parado` / `gestos="pagina"`).
- Ao abrir um cartão que não cabe, o mapa desloca-se apenas o necessário.
- Ao mudar de tema, modo escuro, cantos ou tamanho de texto, o mapa relê logo as cores e a tipografia.
- As fronteiras terrestres diferem da costa para não confundir o limite com o mar.
- A escala e a fonte dos limites ficam sempre visíveis.

## Acessibilidade

- A tela do mapa usa `role="application"` com instruções para teclado: setas para mover (Shift acelera), `+` e `-` para ampliar, `0` para ver tudo e `Escape` para fechar o cartão ou reduzir.
- Sem arrastar: “Mover com botões” abre quatro botões de direção, de 44 px.
- Cada ponto é um botão real dentro de `role="group"`. O nome acessível contém sempre o texto que se vê: “12 resultados em Bragança e perto: ampliar”.
- Os pontos são uma só paragem do Tab, depois dos botões. As setas, Home e End passam de um a outro.
- Pontos fora da vista não recebem foco.
- Quando o mapa para, uma região `role="status"` diz o concelho ao centro e o número de resultados à vista. Sem `card`, não conta resultados.
- A lista ao lado contém sempre a alternativa completa ao mapa.
- Com movimento reduzido, as transições do mapa acontecem sem animação.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/map/`, `components/listing-card/`, `components/tag/`, `components/rating/`, `components/reveal/`, `js/core/geo.js`.
- **Entra:** `options` (com o resultado de `readTopology()`), `points`, `circles`, `area`, `highlight` e `inset`.
- **Sai:** os eventos `mover`, `escolher`, `apontar`, `fechar`, `ampliar` e `centrar`.

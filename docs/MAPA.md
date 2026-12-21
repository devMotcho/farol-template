# Mapa e localização

O mapa do Farol é desenhado no próprio dispositivo com `<canvas>`, sem serviços de mapas externos, sem chaves de API e sem pedidos para fora do site. As regras do projeto estão em [REGRAS.md](REGRAS.md#mapa-e-localização).

## Como está dividido

| Peça | Ficheiro | Função |
|---|---|---|
| Limites simplificados | `data/mapa/concelhos.json` | 308 concelhos de Portugal (continente, Açores e Madeira) em TopoJSON quantizado (275 KB; ~78 KB gzip) |
| Localidades | `data/mapa/localidades.json` | 308 concelhos e 3259 freguesias com coordenadas (146 KB; ~47 KB gzip) |
| Terra vizinha | `data/mapa/vizinhos.json` | Contorno simples para distinguir fronteira terrestre de costa |
| Contas geográficas | `js/core/geo.js` | Projeção Web Mercator, leitura de TopoJSON, enquadramento, escala, colisões, agrupamento e ponto em polígono (sem DOM) |
| Geocoding local | `js/core/geocode.js` | Nome → coordenadas (concelhos, distritos e freguesias) e inverso, mais ponto de entrada opcional para moradas exatas |
| Componente do mapa | `components/map/` | Elemento `<area-map>` reutilizável e cartão `mapCard()` |
| Folha deslizante | `components/pull-sheet/` | Lista por cima do mapa no telemóvel, com três alturas |
| Ligação na pesquisa | `js/views/search-map.js` | Liga o mapa aos filtros, ao endereço (`mapa=1` e `zona=…`) e às sugestões de freguesias |

## Fonte e licença dos limites

Os limites e pontos foram preparados a partir da **Carta Administrativa Oficial de Portugal 2025 (CAOP 2025)** da **Direção-Geral do Território (DGT)**, sob licença **CC BY 4.0**. Os limites foram simplificados e os pontos calculados com os guiões em [`ferramentas/mapa/README.md`](../ferramentas/mapa/README.md).

**Obrigatório:** a atribuição definida em `config.map.credit` (`"Fonte: DGT, CAOP 2025 (CC BY 4.0), limites simplificados"`) tem de continuar visível no mapa.

## Coordenadas nos registos

Cada registo em `data/listings.json` pode ter coordenadas próprias (opcionais):

```json
{
  "district": "braganca",
  "town": "braganca",
  "lat": 41.8061,
  "lng": -6.7572,
  "exact": true
}
```

- Com `lat` e `lng` (`exact: true`), o ponto mostra a localização do serviço e o mapa da ficha marca o ponto.
- Sem coordenadas próprias, o Farol usa o ponto do concelho (com raio de zona aproximada) e avisa que é **“Zona aproximada”**.
- Os dados de exemplo incluem 31 serviços fictícios espalhados pelos 12 concelhos do distrito de Bragança, além dos restantes distritos.

## Geocoding e moradas exatas

Por omissão, `js/core/geocode.js` trabalha apenas no dispositivo com `data/mapa/localidades.json`:

- Ignora acentos e maiúsculas.
- Distingue nomes repetidos (por exemplo, “Lagoa, Faro” e “Lagoa, Ilha de São Miguel”).
- Tolera um pequeno erro de escrita quando a palavra é comprida e aponta para um único nome.
- Converte coordenadas para o concelho certo usando as formas (ou para a localidade mais próxima, marcando `approx: true`).

O mapa **não tem ruas**. Para pesquisar moradas exatas, ligue um servidor seu em `config.map.endpoint` (`js/config.js`):

- **Pedido:** `POST` com JSON `{ "q": "morada" }` (enviado no corpo, nunca no URL, por ser um dado pessoal).
- **Resposta:** `{ "results": [{ "name": "…", "lat": 41.806, "lng": -6.757, "exact": true }] }`.
- Se `endpoint` estiver vazio (omissão) ou falhar, o site continua a funcionar apenas com concelhos e freguesias.

## Trocar por outro país ou outro negócio

1. Prepare os limites e localidades seguindo [`ferramentas/mapa/README.md`](../ferramentas/mapa/README.md).
2. Substitua `data/mapa/concelhos.json`, `data/mapa/localidades.json` e `data/mapa/vizinhos.json`.
3. Atualize `config.map.home` e `config.map.credit` em `js/config.js`.
4. Atualize os códigos de concelho (`code`) em `data/taxonomy.json` para corresponder aos IDs do TopoJSON.
5. Corra `npm test` e `npm run test:browser`.

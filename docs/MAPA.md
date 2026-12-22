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

Todos os campos de um prestador estão em [ARQUITETURA.md](ARQUITETURA.md#dados). Aqui ficam só os do mapa.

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

- Com `lat`, `lng` e `exact: true`, o ponto é o sítio certo e o mapa da ficha marca-o. Use-o só se o prestador quiser tornar a morada pública.
- Com `lat` e `lng` sem `exact`, as coordenadas arredondam-se a cerca de 1 km e o mapa desenha um círculo com esse raio.
- Sem coordenadas próprias, o Farol usa o ponto do concelho (com raio de zona aproximada) e avisa que é **“Zona aproximada”**.
- Os dados de exemplo incluem 31 serviços fictícios espalhados pelos 12 concelhos do distrito de Bragança, além dos restantes distritos.

## Geocoding e moradas exatas

Por omissão, `js/core/geocode.js` trabalha apenas no dispositivo com `data/mapa/localidades.json`:

- Ignora acentos e maiúsculas.
- Distingue nomes repetidos (por exemplo, “Lagoa, Faro” e “Lagoa, Ilha de São Miguel”).
- Tolera um pequeno erro de escrita quando a palavra é comprida e aponta para um único nome.
- Converte coordenadas para o concelho certo usando as formas (ou para a localidade mais próxima, marcando `approx: true`).

O mapa **não tem ruas**. Para pesquisar moradas exatas, ligue um servidor seu em `config.map.endpoint` (`js/config.js`):

- **Pedido:** `POST` com JSON `{ "q": "morada" }`, enviado no corpo.
- **Privacidade:** o servidor de moradas não a recebe no endereço, mas o que se escreve na pesquisa fica no endereço da página (`q=…`) e, por isso, no histórico do navegador e nas ligações que se partilham. Avise disso se ligar um servidor de moradas.
- **Resposta:** `{ "results": [{ "name": "…", "lat": 41.806, "lng": -6.757, "exact": true }] }`.
- Se `endpoint` estiver vazio (omissão) ou falhar, o site continua a funcionar apenas com concelhos e freguesias.

## Como se comporta

- **Lista e folha.** No telemóvel, a lista é uma folha com três alturas. A zona escolhida fica ao centro da parte do mapa que se vê em cada altura, até a pessoa mover o mapa. A partir daí, mantém-se o centro que a pessoa escolheu.
- **“Lista” e “Mapa”.** O botão só existe quando faz falta: “Lista” com a folha em baixo, sobre o mapa; “Mapa” com a folha em cima, à esquerda, longe de “Pedir contacto”. Fica dentro dos resultados, por isso nunca tapa o rodapé.
- **Telemóvel deitado.** Lista e mapa ficam lado a lado, porque uma folha não deixava ver o mapa.
- **“Procurar nesta zona”.** Só aparece depois de a pessoa mover o mapa. O resultado é um filtro que se retira.
- **Nomes.** O nome de um concelho fica dentro do concelho. Se não couber, só aparece ao ampliar. O de uma capital pode sair, encostado ao seu sítio.
- **Grupos.** Os serviços que se tapavam juntam-se num círculo com o total certo. Tocar amplia até se separarem. No mesmo sítio, abre um cartão com “1 de 2” e setas. A soma do que se vê no mapa é sempre o número de resultados.
- **Voltar.** Zona, ampliação, cartão e altura da folha ficam no histórico do navegador. Voltar da ficha, ou recarregar, repõe tudo.
- **Pouca altura.** Abaixo de 416 px de altura não há folha: vem o mapa e, a seguir, a lista. O tablet ao alto usa a folha, porque o mapa ao lado ficava estreito e quase vazio.

## Sem rede

Os três ficheiros de `data/mapa/` (cerca de 414 KB) não vão na instalação de todos. O `sw.js` guarda-os na primeira vez que alguém abre um mapa, ou escreve um sítio; a partir daí, funcionam sem rede.

## Desempenho

Medido no Chrome, sem janela, a arrastar com um dedo a 375 × 812 (densidade 3) e com o rato a 1440 × 900 (densidade 2), com o processador 4 vezes mais lento: mediana de 16,7 ms por quadro, percentil 95 de 16,8 ms e nenhuma tarefa acima de 50 ms. A ampliar, o quadro mais lento demorou 33,5 ms. A medição não torna a placa gráfica mais lenta: confirme num telemóvel modesto.

## Ligar um mapa externo

O resto do site só fala com `<area-map>` por propriedades e eventos. Para usar outro mapa, crie um elemento com as mesmas (`options`, `points`, `area`, `circles`, `highlight`, `inset`, `place`, `bounds`, `fit()`, `select()`) e troque-o em `startMap()`, em `js/wiring.js`. Terá de abrir a política de segurança (CSP) a esse serviço e de avisar as pessoas de que ele recebe o endereço delas.

## Trocar por outro país ou outro negócio

1. Prepare os limites e localidades seguindo [`ferramentas/mapa/README.md`](../ferramentas/mapa/README.md).
2. Substitua `data/mapa/concelhos.json`, `data/mapa/localidades.json` e `data/mapa/vizinhos.json`.
3. Atualize `config.map.home` e `config.map.credit` em `js/config.js`.
4. Atualize os códigos de concelho (`code`) em `data/taxonomy.json` para corresponder aos IDs do TopoJSON.
5. Corra `npm test` e `npm run test:browser`.

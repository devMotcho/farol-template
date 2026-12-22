# Gerar o mapa

Só é preciso para atualizar os limites ou para usar outro país. O site não depende desta pasta.

1. Descarregue os GeoPackage da CAOP, em [dgterritorio.gov.pt](https://www.dgterritorio.gov.pt/cartografia/cartografia-tematica/caop), para uma pasta à parte, e extraia-os em `Continente/`, `RAA/` e `RAM/`.
2. `python3 1-ler-gpkg.py`: lê concelhos e freguesias, sem instalar nada.
3. Com o [mapshaper](https://github.com/mbloch/mapshaper), passe cada ficheiro para WGS 84: `mapshaper cont_municipios.json -proj from=EPSG:3763 wgs84 -o wgs_cont_municipios.json`. Os códigos são 3763 (continente), 5015 e 5014 (Açores) e 5016 (Madeira).
4. Limites: `mapshaper -i wgs_*_municipios.json combine-files -merge-layers name=concelhos -filter-islands min-area=100000m2 -simplify weighted interval=120 keep-shapes -clean -o concelhos.json format=topojson quantization=60000`
5. Pontos: `mapshaper wgs_cont_freguesias.json -points inner -o pf_cont.json`, e o mesmo com `municipios` e `pm_`.
6. `python3 2-localidades.py ../../data/mapa/localidades.json`
7. `python3 3-zonas.py`: escreve distritos e concelhos em `data/taxonomy.json`. Mantém os identificadores e os nomes que já lá estão.

## Fonte

Direção-Geral do Território (DGT), Carta Administrativa Oficial de Portugal 2025, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Os limites foram simplificados e os pontos calculados. **A menção tem de aparecer no mapa.**

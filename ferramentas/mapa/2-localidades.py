# Junta concelhos e freguesias em data/mapa/localidades.json. Corra na pasta com os ficheiros pm_*.json e pf_*.json; o destino é o primeiro argumento.
import json, sys, unicodedata
norm = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))
PARTS = 'cont raa_cen_ori raa_oci ram'.split()
load = lambda k: [f for p in PARTS for f in json.load(open(f'{k}_{p}.json'))['features']]
# A sede vem da freguesia com o nome do concelho. Quando não há, fica aqui, à centésima de grau.
SEATS = {'Anadia': (40.44, -8.43), 'Aveiro': (40.64, -8.65), 'Castelo de Paiva': (41.04, -8.27), 'Estarreja': (40.75, -8.57), 'Vale de Cambra': (40.85, -8.39), 'Odemira': (37.60, -8.64), 'Celorico de Basto': (41.39, -8.00), 'Guimarães': (41.44, -8.29), 'Terras de Bouro': (41.72, -8.31), 'Bragança': (41.81, -6.76), 'Penela': (40.03, -8.39), 'Vila Nova de Poiares': (40.21, -8.26), 'Montemor-o-Novo': (38.65, -8.22), 'Vila Viçosa': (38.78, -7.42), 'Celorico da Beira': (40.64, -7.39), 'Óbidos': (39.36, -9.16), 'Lisboa': (38.72, -9.14), 'Torres Vedras': (39.09, -9.26), 'Amadora': (38.76, -9.23), 'Arronches': (39.12, -7.28), 'Campo Maior': (39.01, -7.07), 'Castelo de Vide': (39.42, -7.46), 'Elvas': (38.88, -7.16), 'Nisa': (39.52, -7.65), 'Portalegre': (39.29, -7.43), 'Felgueiras': (41.37, -8.20), 'Marco de Canaveses': (41.19, -8.15), 'Porto': (41.15, -8.61), 'Vila Nova de Gaia': (41.13, -8.61), 'Trofa': (41.34, -8.56), 'Entroncamento': (39.46, -8.47), 'Ourém': (39.66, -8.58), 'Melgaço': (42.11, -8.26), 'Chaves': (41.74, -7.47), 'Santa Marta de Penaguião': (41.21, -7.78), 'Penalva do Castelo': (40.68, -7.70), 'Angra do Heroísmo': (38.66, -27.22), 'Calheta de São Jorge': (38.60, -28.01)}
towns = {f['properties']['id']: f for f in load('pm')}
parishes = load('pf')
best = {}
for f in parishes:
    i = f['properties']['id'][:4]; a = norm(f['properties']['n']); b = norm(towns[i]['properties']['n'])
    rank = 3 if a == b else 2 if b in a else 0
    if rank > best.get(i, (0,))[0]: best[i] = (rank, f['geometry']['coordinates'])
r = lambda v: round(v, 3)
rows = []
for i, f in sorted(towns.items()):
    n = f['properties']['n']
    if i in best: lng, lat = best[i][1]
    elif n in SEATS: lat, lng = SEATS[n]
    else: raise SystemExit(f'Falta a sede de {n}')
    rows.append([i, n, f['properties']['d'], r(lat), r(lng)])
json.dump({
    'fonte': 'Direção-Geral do Território (DGT), CAOP 2025, CC BY 4.0. Alterações: limites simplificados e pontos calculados.',
    'concelhos': rows,
    'freguesias': [[f['properties']['n'], f['properties']['id'][:4], r(f['geometry']['coordinates'][1]), r(f['geometry']['coordinates'][0])] for f in parishes],
}, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'concelhos,', len(parishes), 'freguesias')

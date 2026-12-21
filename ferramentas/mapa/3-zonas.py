# Escreve os distritos, ilhas e concelhos em data/taxonomy.json, a partir de data/mapa/localidades.json.
# Corra na pasta do projeto: python3 ferramentas/mapa/3-zonas.py. O que já lá estiver mantém id, coordenadas, alias e prep.
import json, re, unicodedata
PLACES, TAXONOMY = 'data/mapa/localidades.json', 'data/taxonomy.json'
plain = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', plain(s)).strip('-')
# “no Porto”, “na Guarda”. Sem artigo, usa-se “em”.
PREP = {
    'no': 'Alandroal|Barreiro|Bombarral|Cadaval|Cartaxo|Corvo|Crato|Entroncamento|Funchal|Fundão|Gavião|Marco de Canaveses|Montijo|Nordeste|Peso da Régua|Porto|Porto Moniz|Porto Santo|Redondo|Sabugal|Sardoal|Seixal',
    'na': 'Amadora|Azambuja|Batalha|Calheta|Calheta de São Jorge|Chamusca|Covilhã|Figueira da Foz|Golegã|Guarda|Horta|Lourinhã|Lousã|Madalena|Maia|Marinha Grande|Mealhada|Mêda|Moita|Murtosa|Nazaré|Pampilhosa da Serra|Ponta do Sol|Povoação|Póvoa de Lanhoso|Póvoa de Varzim|Praia da Vitória|Ribeira Brava|Ribeira Grande|Sertã|Trofa|Vidigueira',
    'nas': 'Caldas da Rainha|Lajes das Flores|Lajes do Pico|Velas',
}
PREP = {n: p for p, names in PREP.items() for n in names.split('|')}
# Nomes que também são palavras do dia a dia. Só contam como zona com a preposição certa: “cópia de chaves” não é Chaves.
COMMON = set('Almeida|Alvito|Amares|Anadia|Ansião|Avis|Barreiro|Batalha|Beja|Borba|Cadaval|Calheta|Caminha|Chaves|Constância|Corvo|Crato|Cuba|Entroncamento|Espinho|Fronteira|Gavião|Guarda|Góis|Horta|Lagoa|Lagos|Madalena|Maia|Mira|Moita|Monforte|Monção|Mora|Moura|Mourão|Murtosa|Murça|Nelas|Nordeste|Oleiros|Ourique|Paredes|Penela|Pombal|Portel|Povoação|Redondo|Resende|Sabrosa|Santana|Sardoal|Seixal|Serpa|Sertã|Silves|Soure|Tomar|Trancoso|Trofa|Tábua|Vagos|Valença|Velas'.split('|'))
ALIAS = {'Alfândega da Fé': ['Alfândega'], 'Angra do Heroísmo': ['Angra'], 'Carrazeda de Ansiães': ['Carrazeda'], 'Freixo de Espada à Cinta': ['Freixo'], 'Macedo de Cavaleiros': ['Macedo'], 'Peso da Régua': ['Régua'], 'Torre de Moncorvo': ['Moncorvo'], 'Vila Nova de Famalicão': ['Famalicão'], 'Vila Nova de Foz Côa': ['Foz Côa']}
# Ilhas: o endereço usa o nome curto.
SHORT = {'Lagoa/Ilha de São Miguel': 'lagoa-sao-miguel'}
places = json.load(open(PLACES)); taxonomy = json.load(open(TAXONOMY))
old = {d['name']: d for d in taxonomy['districts']}
districts = []
for name in sorted({c[2] for c in places['concelhos']}, key=lambda n: (n.startswith('Ilha'), plain(re.sub(r'^Ilha (de|da|das|do) |^Ilha ', '', n)))):
    known = old.get(name, {}); before = {t.get('code') or t['name']: t for t in known.get('towns', [])}
    towns = []
    for code, n, _, lat, lng in sorted((c for c in places['concelhos'] if c[2] == name), key=lambda c: plain(c[1])):
        t = {'id': SHORT.get(f'{n}/{name}', slug(n)), 'name': n, 'lat': lat, 'lng': lng}
        if n in PREP: t['prep'] = PREP[n]
        if n in ALIAS: t['alias'] = ALIAS[n]
        if n in COMMON: t['common'] = True
        towns.append({**t, **(before.get(code) or before.get(n) or {}), 'code': code})
    d = {'id': slug(re.sub(r'^Ilha (de|da|das|do) |^Ilha ', '', name)), 'name': name}
    if name.startswith('Ilha'): d['prep'] = 'na'
    elif name in PREP: d['prep'] = PREP[name]
    if name in COMMON: d['common'] = True
    if name == 'Ilha da Madeira': d |= {'alias': ['Madeira'], 'common': True}
    districts.append({**d, **{k: v for k, v in known.items() if k != 'towns'}, 'towns': towns})
ids = [t['id'] for d in districts for t in d['towns']]
assert len(ids) == len(set(ids)) and len({d['id'] for d in districts}) == len(districts), 'há ids repetidos'
line = lambda v: json.dumps(v, ensure_ascii=False)
rows = ',\n'.join('    ' + line({k: v for k, v in d.items() if k != 'towns'})[:-1] + ', "towns": [\n' + ',\n'.join('      ' + line(t) for t in d['towns']) + '\n    ]}' for d in districts)
rest = json.dumps({k: v for k, v in taxonomy.items() if k != 'districts'}, ensure_ascii=False, indent=2)
open(TAXONOMY, 'w').write(rest[:-2] + ',\n  "districts": [\n' + rows + '\n  ]\n}\n')
print(len(districts), 'distritos e ilhas,', len(ids), 'concelhos')

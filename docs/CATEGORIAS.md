# Definir categorias e ilustrá-las

O primeiro passo de qualquer projeto novo com este template. Cumpre as regras 25 e 26 de [REGRAS.md](REGRAS.md).

## Dois níveis

- **Categoria:** a família. Serve para navegar. Exemplo: Casa e reparações.
- **Especialidade:** aquilo de que a pessoa precisa. Serve para pesquisar e distinguir cartões. Exemplo: Canalização.

## Como chegar às categorias

1. **Liste tudo** o que o negócio oferece, sem agrupar.
2. **Junte pelo que a pessoa quer resolver**, não pelos departamentos da empresa.
3. **Dê nomes que o cliente usaria.** Teste com alguém de fora: em que categoria procuraria isto?
4. **Aponte de 4 a 8 categorias.** Menos do que isso, talvez baste um filtro. Mais, junte ou crie especialidades.
5. **Cada item tem uma categoria principal.** Se couber em duas, os nomes não estão claros. Evite “Outros”.
6. **Escreva as palavras que as pessoas procuram**, incluindo a profissão e o problema: “canalizador”, “torneira”, “fuga”.

O intervalo de 4 a 8 é uma orientação nossa para caber no telemóvel, não um limite técnico.

## Exemplos noutros negócios

| Negócio | Categorias | Especialidades de uma delas |
|---|---|---|
| Clínica | Consultas, Exames, Dentária, Fisioterapia | Dentária: higiene, implantes, ortodontia |
| Imobiliária | Comprar, Arrendar, Férias, Escritórios | Comprar: apartamento, moradia, terreno |
| Restaurante | Entradas, Pratos, Sobremesas, Bebidas | Pratos: carne, peixe, vegetariano |
| Loja | Por uso: cozinha, quarto, jardim, escritório | Cozinha: facas, panelas, arrumação |
| Software | Vender, Cobrar, Atender, Analisar | Cobrar: faturas, pagamentos, lembretes |

## Ilustrar

- **Categoria:** um ícone, uma cena e uma frase.
- **Especialidade:** uma cena com um só objeto, o mais associado a ela. Torneira para canalização, rolo para pintura.
- **Teste do relance:** reduza a cena a 80×43 px e tape o nome. Se alguém a confundir com outra, redesenhe.
- **O texto está sempre ao lado.** A imagem ajuda a reconhecer, mas não substitui o nome.
- **Todas parecem da mesma família:** mesmas formas, peso e cores do tema.

Como desenhar: [Ilustração](../components/illustration/README.md).

## Onde se escreve

| O quê | Onde |
|---|---|
| Categorias: `id`, `name`, `icon`, `text`, `keywords` | `data/taxonomy.json` |
| Especialidades: `id`, `name`, `category`, `keywords` | `data/taxonomy.json` |
| Especialidade de cada item | `specialty`, em `data/listings.json` |
| Ícone | `js/core/icons.js` |
| Cena da categoria | `components/illustration/illustration.js` |
| Cena da especialidade | `components/illustration/specialties.js` |
| Cenas da galeria | `components/illustration/gallery-scenes.js` |

`npm test` avisa se faltar um ícone, um texto ou uma cena, ou se uma especialidade apontar para uma categoria que não existe.

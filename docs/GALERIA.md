# Galeria da ficha

Como dar imagens a um prestador. O componente está descrito em [Galeria](../components/gallery/README.md).

## Dar imagens

O campo `images`, em `data/listings.json`, é opcional. Os outros campos de um prestador estão em [Dados](ARQUITETURA.md#dados).

```json
"images": [
  { "src": "assets/fotos/s01-1.jpg", "small": "assets/fotos/s01-1-p.jpg", "alt": "Bancada de cozinha com torneira nova", "caption": "Torneira trocada em Alvalade", "group": "Cozinhas", "width": 1600, "height": 1067 }
]
```

| Campo | Para que serve |
|---|---|
| `src` | Endereço da imagem. O único obrigatório; pode escrever só `"images": ["assets/fotos/s01-1.jpg"]` |
| `alt` | O que se vê, para quem não vê. Sem ele, lê-se “Nome do prestador, imagem 1 de 3” |
| `caption` | Legenda curta, à vista |
| `group` | Nome da secção em “Todas as imagens”. O índice só aparece com dois grupos ou mais |
| `width`, `height` | Medidas em píxeis. Evitam saltos e dizem se a imagem cabe sem cortes |
| `small` | Versão pequena, para o mosaico e os cartões. Se falhar, tenta-se `src` |

A primeira imagem é a capa: aparece também nos cartões, no pedido de contacto e na comparação.

## Sem imagens

A ficha mostra cinco ilustrações da especialidade e diz uma vez: “Ilustrações de exemplo. Não mostram trabalhos deste prestador.” Com fotografias, a frase desaparece. Se nenhuma fotografia abrir, voltam as ilustrações e a frase.

A capa roda entre as cinco, para dois prestadores seguidos da mesma especialidade não parecerem iguais. Conta a posição em `data/listings.json`: cada um mantém a sua capa em todas as páginas. Junte os novos no fim, ou as capas dos seguintes mudam.

Para mudar as cenas, veja [Ilustração](../components/illustration/README.md#cenas-da-galeria).

## Preparar fotografias

| O quê | Medida |
|---|---|
| Proporção | 3:2, ao baixo. Outras funcionam; as muito altas ou muito largas aparecem com margem |
| Tamanho | 1600 px de largura; 640 px em `small` |
| Formato | AVIF ou WebP; JPEG se não puder |
| Peso | Até 250 KB; até 50 KB em `small` |
| Quantidade | Cinco a dez por prestador |

- Ponha primeiro a que melhor explica o serviço.
- Não escreva texto dentro da imagem: não se traduz, não aumenta e não se lê em voz alta.
- As de outro site têm de ser permitidas em `img-src`, se usar uma política de segurança (CSP). O mais simples é guardá-las no projeto.
- Só a primeira carrega logo. As outras carregam quando estão perto de aparecer.

## Direitos e verdade

- Use só fotografias do prestador ou com autorização escrita para este fim.
- Pessoas, moradas e matrículas reconhecíveis precisam de consentimento, ou não entram.
- Retire a localização guardada no ficheiro.
- Uma imagem de banco de imagens não é um trabalho do prestador. Não a apresente como se fosse.

## Níveis e endereço

| Nível | Endereço |
|---|---|
| Ficha | `/servico/s01` |
| Todas as imagens | `/servico/s01?imagens=todas` |
| Uma imagem | `/servico/s01?imagem=3`, ou com `imagens=todas` se foi aberta daí |

1. Abrir um nível cria uma entrada no histórico: Voltar, o gesto do telemóvel, Escape e “Fechar” sobem um só nível.
2. Passar de imagem não cria entradas. Voltar não obriga a rever todas.
3. Recarregar mantém o nível.
4. Num endereço partilhado não há nível anterior: “Fechar” sobe no mesmo lugar, sem sair do site.
5. Um número que não existe mostra a ficha.
6. “Partilhar” envia sempre o endereço da ficha.

A ligação entre a galeria e o endereço está em `js/views/photos.js`.

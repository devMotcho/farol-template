# Cartão da app

Convida a instalar a app para iPhone ou Android.

[Ver exemplo no catálogo](../../catalogo.html#app-card) (com o servidor local ligado)

## Quando usar

- **Use:** Uma vez, na página inicial.
- **Evite:** Se não houver app prevista.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `title, text` | texto | Mensagem |
| `points` | `[[ícone, texto]]` | Vantagens |
| `app` | `{ ios, android }` | Endereços `https`, em `js/config.js` |
| `scenes` | lista de ids | Ilustrações dentro do telefone |

## Exemplo

```js
appCard({ title: 'Leve o Farol consigo', text: 'Tudo no telemóvel.', app: config.app, scenes: ['casa', 'animais'] })
```

## Estados

Lojas disponíveis, só uma disponível e nenhuma.

## Usabilidade

- Os dois sistemas aparecem lado a lado, sem obrigar a adivinhar.
- As lojas sem endereço ficam numa só frase: “Em breve para iPhone e Android”.
- Não tem fundo próprio; a página inicial junta-o às redes sociais numa só faixa.

## Acessibilidade

- O telefone é decorativo e é ignorado por leitores de ecrã.
- Se usar os distintivos oficiais, siga as regras de cada loja.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/app-card/`, `components/illustration/`, `components/button/`.

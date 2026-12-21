# Carrossel de serviços

Apresenta os serviços um a um, com espaço para explicar cada um.

[Ver exemplo no catálogo](../../catalogo.html#service-carousel) (com o servidor local ligado)

## Quando usar

- **Use:** Para três a oito serviços que merecem uma explicação curta.
- **Evite:** Para comparar muitas opções ao mesmo tempo; use os cartões de categoria.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `items` | propriedade | `[{ id, icon?, name, text, points, href, action }]`; `id` escolhe a ilustração e `icon` o ícone do nome |
| `nome`, `anterior`, `seguinte` | atributos | Nome do carrossel e das setas, lidos por leitores de ecrã |
| `activeSlide(medidas)` | função pura | Calcula o cartão ativo |

## Exemplo

```js
document.querySelector('service-carousel').items = [
  { id: 'casa', name: 'Casa', text: 'Reparações e obras.', points: ['Desde 25 €'], href: '/casa', action: 'Ver prestadores' },
];
```

## Estados

Primeiro, intermédio e último cartão; nome ativo e setas indisponíveis nos extremos. Sem itens, não mostra nada.

## Usabilidade

- Há três formas de avançar: deslizar, setas ou escolher o nome.
- Os nomes, cada um com o seu ícone, mostram tudo o que existe.
- O cartão inteiro abre o serviço.
- Até 900 px não há setas: desliza-se ou toca-se no nome.
- Não avança sozinho, para dar tempo de ler.
- O cartão seguinte espreita e a margem esbate-se.

## Acessibilidade

- O estado “2 de 6” é anunciado.
- As setas usam `aria-disabled`, para o foco não se perder no fim.
- Com movimento reduzido, muda sem animação.

## Usar noutro projeto

- **Copie:** a [base](../../docs/COMPONENTES.md#a-base) e `components/service-carousel/`, `components/illustration/`, `components/scroll-fade/`, `components/reveal/`, `components/button/`.
- **Entra:** `items` e os três atributos.
- **Sai:** nada; são ligações.

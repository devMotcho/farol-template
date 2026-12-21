# Usabilidade

Princípios seguidos no projeto. As regras completas estão em [REGRAS.md](REGRAS.md). São decisões de design, ainda **não validadas com utilizadores da empresa**.

| Princípio | Como se aplica |
|---|---|
| Mostrar que há mais | Tudo o que desliza esbate a margem na direção do conteúdo escondido |
| Dar sempre um passo seguinte | Listas vazias e erros têm uma ação |
| Responder logo | Filtros e aparência mudam sem botão Aplicar |
| Dizer o mesmo nome | “Pedir contacto” é para um prestador; “Falar com o apoio” é para a equipa |
| Não repetir | “Em breve” aparece uma vez por grupo |
| Pedir pouco | Campos de pesquisa opcionais; apoio só com o necessário |
| Ser honesto | O assistente diz que é automático; o formulário avisa quando não envia |
| Manter o contexto | Os filtros ficam no endereço e as tarefas curtas abrem num painel |
| Chegar com o polegar | Navegação em baixo e painéis que sobem da margem inferior |
| Não depender da cor | Estados com texto, forma ou ícone |

## Scroll

1. Use `data-desvanecer="x"` ou `"y"` em qualquer zona que deslize.
2. O efeito aparece só do lado com mais conteúdo e desaparece no fim.
3. Em listas horizontais, deixe o item seguinte à espreita.
4. Evite zonas a deslizar dentro de outras na mesma direção.

## Movimento

1. O movimento mostra o que mudou ou para onde se vai. Não é decoração constante.
2. Tudo o que se move mais de 5 segundos tem botão de pausa.
3. Use `calm()` em JavaScript e `prefers-reduced-motion` em CSS.
4. Anime só opacidade e posição, para a página se manter fluida.
5. Nunca faça esperar por uma animação para ler ou tocar.

## Textos

- Trate a pessoa por “você”, sem o escrever.
- Comece os botões por um verbo.
- Num erro, diga o que aconteceu e como resolver.

## Rever antes de publicar

- [ ] A tarefa principal faz-se só com o teclado.
- [ ] A página funciona a 320 px e com o texto “Maior”.
- [ ] O foco vê-se nos três temas, em claro e escuro.
- [ ] Cada lista tem estado vazio e estado de erro.
- [ ] As zonas que deslizam mostram o esbatimento.
- [ ] Testou num telemóvel real e com um leitor de ecrã.
- [ ] Observou pelo menos cinco pessoas a tentar a tarefa principal.

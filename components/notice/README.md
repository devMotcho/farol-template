# Aviso

Confirma o resultado de uma ação.

[Ver exemplo no catálogo](../../catalogo.html#notice) (com o servidor local ligado)

## Quando usar

- **Use:** Depois de guardar ou quando algo falha sem bloquear.
- **Evite:** Para erros que exigem correção; mostre-os junto do campo.

## API

| Nome | Tipo | Descrição |
|---|---|---|
| `announce(texto, ligação?)` | função em `js/core/dom.js` | Mostra o aviso durante 3,2 segundos. Com `{ label, href }`, junta uma ligação e fica 6 segundos |
| `#aviso` | elemento | Tem de existir na página |
| `.aviso-acoes` | classe | Botões dentro do aviso, como em “Nova versão disponível” |
| `.demo` | classe | Nota fixa dentro da página |

## Exemplo

```html
import { announce } from '../../js/core/dom.js';
announce('Torneira Certa guardado');
```

## Estados

Escondido, visível por 3,2 segundos e com botões. Com botões, fica até a pessoa escolher.

## Usabilidade

- Aparece perto da navegação e não interrompe a tarefa.
- Diz o nome do que mudou.

## Acessibilidade

- `role="status"` anuncia o texto sem mover o foco.
- Não ponha aqui a única cópia de informação essencial, porque desaparece.

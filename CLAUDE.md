# Farol

Template em HTML, CSS e JavaScript, sem compilação. Escreva em português europeu.

Antes de alterar a interface, leia `docs/REGRAS.md` e `docs/DESIGN.md`. Para trazer outro projeto, siga `docs/MIGRAR.md`.

- Arrancar: `npm start` · Testar: `npm test`
- Num negócio novo, comece por `docs/CATEGORIAS.md`: categorias e especialidades, cada uma com ilustração própria.
- Reutilize um componente de `components/` antes de criar outro. Cada pasta tem a sua especificação.
- Uma regra nova dada pelo utilizador entra em `docs/REGRAS.md` na mesma alteração.
- Ao juntar ou retirar ficheiros, atualize `FILES` em `sw.js`. Em cada publicação, aumente `CACHE`.

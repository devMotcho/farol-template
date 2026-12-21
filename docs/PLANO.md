# Plano

## Objetivo

Ter uma base local, original e fácil de adaptar à empresa, com a mesma estrutura em computador, telemóvel e numa futura app.

O site de referência serviu para identificar funcionalidades: pesquisa, categorias, zonas, assistente e apoio. A marca, o layout, os textos, os ícones e o código deste projeto são próprios.

## Decisões

| Decisão | Motivo |
|---|---|
| Web Components sem biblioteca | Separação por componentes sem compilação |
| Endereços com `#/` | Funcionam em alojamento estático e dentro de uma app |
| Dados num único módulo | Trocar JSON por API sem mexer nos componentes |
| Assistente por regras | Funciona localmente; pode ser ligado a um servidor |

## Fases

1. **Base (feita):** componentes, pesquisa, guardados, temas, mobile, assistente e apoio em modo local.
2. **Empresa:** nome, logótipo, público, objetivo principal, textos, categorias e campos dos registos.
3. **Dados e serviços:** API, envio de pedidos, gestão de conteúdos e assistente ligado ao conhecimento da empresa.
4. **Lançamento web:** domínio, privacidade, termos, medição e testes com utilizadores.
5. **App:** protótipo com Capacitor e publicação nas lojas, se houver funções que a justifiquem.

## Por decidir na fase 2

- Qual é a ação principal: contactar, marcar, comprar ou pedir orçamento?
- Quantos registos existem e quem os atualiza?
- Quem recebe os pedidos de apoio e em que prazo responde?
- O assistente só orienta ou também executa ações?

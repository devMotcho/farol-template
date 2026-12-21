# Mobile

Até 900 px, a navegação passa para cinco separadores em baixo, e os filtros, a aparência e o assistente abrem em folhas inferiores. O layout respeita as áreas seguras do telemóvel.

## Instalar como app web

O projeto inclui manifesto, ícones e funcionamento offline depois da primeira visita. A instalação num telemóvel requer HTTPS. Em iPhone: Partilhar → Adicionar ao ecrã principal.

O site publicado abre a partir da cópia guardada, por isso funciona com rede fraca. **Em cada publicação, mesmo só de textos, aumente `CACHE` em `sw.js`;** sem isso, quem já visitou o site não recebe as alterações. Depois aparece “Nova versão disponível”, e a pessoa decide quando atualizar. Ao acrescentar ou retirar ficheiros, atualize também `FILES`. Dentro do Capacitor, o service worker não é registado.

## Passar para as lojas

O caminho previsto é o Capacitor, que reutiliza este código em iOS e Android. **Ainda não está configurado.** Nessa fase:

1. Copiar os ficheiros públicos para uma pasta de distribuição.
2. Criar os projetos iOS e Android e definir o identificador da app.
3. Declarar o motivo do acesso à localização em cada plataforma.
4. Substituir o armazenamento local para dados importantes.
5. Testar teclado, botão de retroceder e áreas seguras em aparelhos reais.

As lojas podem recusar uma app que seja apenas um site. Notificações, marcações ou outra função própria da app ajudam a justificar a publicação.

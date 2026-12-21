import '../../components/chat/chat-page.js';
import { recall, remember } from '../../components/page-transition/page-transition.js';
import { to } from '../routes.js';
import { chat, chatOptions } from '../core/chat-session.js';
export const assistantView = { render(root) {
  // Recarregar, ou voltar aqui, abre a conversa que estava à vista.
  if (!chat.current && recall().conversa) chat.select(recall().conversa);
  const keep = () => { if (page.isConnected) remember({ conversa: chat.current?.id ?? '' }); else leave(); };
  const page = Object.assign(document.createElement('chat-page'), { session: chat, options: chatOptions() });
  // Sem página anterior neste site, volta ao início.
  page.addEventListener('sair', () => { if (recall().pagina > 0) history.back(); else location.hash = to.home(); });
  root.append(page);
  const leave = chat.subscribe(keep);
  keep();
  // A página acaba de receber o foco; com rato ou teclado, passa logo para o campo. Num telemóvel abriria o teclado sem ninguém pedir.
  if (matchMedia('(pointer: fine)').matches) queueMicrotask(() => root.querySelector('chat-view')?.focusField());
} };

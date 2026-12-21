// Resposta longa de exemplo, para quando não há servidor. Os prestadores, preços e horários são os da pesquisa do site.
// Para outro negócio, mude só TEXTS. Cada lista tem três versões, para que perguntar de novo dê outra resposta.
import { euros } from './dom.js';
import { openStatus } from './hours.js';
import { NAMES, readRoute, to } from '../routes.js';
import { fromQuery, searchListings } from './search.js';
const TEXTS = {
  label: '**Resposta de exemplo.** Os prestadores e os preços vêm da pesquisa deste site. Os conselhos são gerais e servem para mostrar como fica uma resposta completa.',
  found: ['O que encontrei', 'Opções para comparar', 'Por onde começar'],
  near: ['O mais parecido', 'Alternativas disponíveis', 'O que há em vez disso'],
  areas: ['O que pode procurar', 'Áreas disponíveis', 'Por onde começar'],
  columns: { name: 'Prestador', place: 'Zona', price: 'Desde', area: 'Área', total: 'Prestadores' },
  noPrice: 'A confirmar',
  modes: { presencial: 'nas instalações', domicilio: 'ao domicílio', online: 'online' },
  details: ['Em poucas palavras:', 'O que cada um faz:', 'Para decidir mais depressa:'],
  steps: ['Antes de contactar', 'Como avançar', 'Os próximos passos'],
  stepsIntro: [
    'Um pedido claro recebe uma resposta mais útil. Estes passos demoram poucos minutos e evitam surpresas no valor final:',
    'Com esta informação à mão, a primeira conversa é mais curta e os orçamentos ficam mais fáceis de comparar:',
    'Se tiver pouco tempo, siga esta ordem. Cada passo ajuda o prestador a perceber o que precisa mesmo de ser feito:',
  ],
  quote: 'O valor “desde” é o mais baixo indicado pelo prestador. O preço final depende do trabalho e deve ser confirmado antes de avançar.',
  compare: [
    '**Como comparar:** olhe primeiro para o que está incluído e só depois para o preço. Um valor mais baixo pode deixar de fora a deslocação, os materiais ou os acabamentos.',
    '**Como comparar:** faça a todos as mesmas perguntas, pela mesma ordem. As diferenças de preço passam a ter explicação e percebe-se melhor quem ouviu o que pediu.',
    '**Como comparar:** repare também na forma de resposta. Quem explica bem o que vai fazer, com prazos e limites, costuma dar menos surpresas durante o trabalho.',
  ],
  ask: ['### Perguntas úteis', '- Quando pode começar e quanto tempo demora?\n- O que acontece se for preciso mais trabalho do que o previsto?\n- Há alguma coisa que eu possa preparar antes?'],
  end: [
    `Pode guardar os prestadores que lhe interessam e voltar a esta conversa mais tarde: fica neste dispositivo. Se preferir falar com uma pessoa, use o [apoio](${to.support()}).`,
    `Se nenhuma opção servir, diga-me outra zona ou outra forma de atendimento e volto a procurar. Também pode deixar um pedido à equipa de [apoio](${to.support()}).`,
    `Quer afinar a procura? Junte um dia, uma zona ou o tipo de atendimento. Para casos fora do comum, a equipa de [apoio](${to.support()}) ajuda a encontrar o caminho.`,
  ],
  // Conselhos por categoria de data/taxonomy.json. “geral” serve para tudo o resto.
  tips: {
    geral: ['**Descreva o resultado que quer.** Diga como está agora e como gostava que ficasse, sem se preocupar com termos técnicos.', '**Indique a zona e a disponibilidade.** Dois ou três horários possíveis bastam para começar a combinar.', '**Pergunte o que está incluído.** Deslocação, materiais e garantia mudam muito o valor final.', '**Peça a confirmação por escrito.** Uma mensagem com preço, data e tarefas chega para evitar mal-entendidos.'],
    casa: ['**Fotografe o problema.** Uma imagem de perto e outra da divisão inteira ajudam a perceber a dimensão do trabalho.', '**Diga há quanto tempo acontece.** Se for uma fuga ou uma falha elétrica, refira também se já desligou a água ou o quadro.', '**Pergunte pela deslocação e pelos materiais.** São os dois pontos que mais mudam o valor final.', '**Combine o acesso à casa.** Estacionamento, elevador e horário do prédio contam para o tempo de trabalho.'],
    aulas: ['**Defina um objetivo.** Preparar um exame, recuperar matéria ou aprender por gosto pedem ritmos diferentes.', '**Diga o ano e o nível atual.** Um exemplo recente, como um teste ou um exercício, ajuda a preparar a primeira aula.', '**Escolha o formato.** Online poupa deslocações; em pessoa pode ser melhor para quem se distrai com facilidade.', '**Peça uma aula para experimentar.** Uma sessão chega para perceber se o método funciona.'],
    tecnologia: ['**Anote o que aparece no ecrã.** O texto exato de um erro vale mais do que uma descrição geral.', '**Faça uma cópia do que é importante.** Fotografias e documentos primeiro, antes de qualquer reparação.', '**Indique marca, modelo e idade.** Permite saber se compensa reparar e se há peças.', '**Não envie palavras-passe por mensagem.** Se forem mesmo precisas, escreva-as no próprio aparelho.'],
    eventos: ['**Feche a data e o número de pessoas.** Mesmo aproximados, são o que mais pesa num orçamento.', '**Descreva o espaço.** Interior ou exterior, luz, tomadas e hora de acesso para montar.', '**Conte o que não pode faltar.** Uma lista curta de prioridades ajuda a cortar o resto, se for preciso.', '**Pergunte por alterações.** Saiba até quando pode mudar o número de convidados ou a hora.'],
    animais: ['**Apresente o animal.** Idade, tamanho, rotina e feitio dizem mais do que a raça.', '**Fale da saúde.** Medicação, alergias e contacto do veterinário devem ficar escritos.', '**Combine um primeiro encontro.** Uma visita curta mostra como o animal reage à pessoa nova.', '**Peça notícias durante o serviço.** Uma mensagem ou uma fotografia por dia chega para ficar descansado.'],
    mobilidade: ['**Meça o que vai transportar ou reparar.** Medidas e fotografias evitam uma segunda viagem.', '**Descreva o percurso.** Andares, elevador e estacionamento contam tanto como a distância.', '**Peça um valor máximo.** Assim sabe até onde pode ir antes de aprovar uma reparação.', '**Confirme prazos e contacto.** Saiba a quem ligar no próprio dia, se houver um atraso.'],
  },
  follow: ['Como funcionam os preços?', 'Falar com o apoio', 'Onde ficam os guardados?'],
};
const NEED = 250; // Palavras a partir das quais a resposta já é longa o suficiente.
const clean = (v) => String(v).replace(/[\\`*_[\]|<>#]/g, '\\$&');
const pick = (list, n) => list[n % list.length];
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const sentence = (s) => (/[.!?]$/.test(s) ? s : `${s}.`);
const words = (s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/** Os prestadores da primeira ligação da resposta: os mesmos que a pessoa vê ao tocar. */
const behind = (reply, { listings, taxonomy }) => {
  const { name, query } = readRoute(reply.actions[0]?.href ?? '');
  return name === NAMES.search && query ? searchListings(listings, fromQuery(query), taxonomy) : [];
};
/** Compõe a resposta: { text, actions, suggestions }. Função pura. reply vem de localReply(). */
export function exampleAnswer(message, reply, { listings, taxonomy, attempt = 0, now = new Date() }) {
  const found = behind(reply, { listings, taxonomy }).slice(0, 4), first = found[0], T = TEXTS, C = T.columns;
  const towns = taxonomy.districts.flatMap((d) => d.towns.map((t) => ({ ...t, district: d })));
  const zone = (l) => towns.find((t) => t.id === l.town) ?? taxonomy.districts.find((d) => d.id === l.district);
  const name = (l) => `[${clean(l.name)}](${to.listing(l.id)})`;
  const exact = reply.text.startsWith('Encontrei');
  const table = found.length
    ? [`| ${C.name} | ${C.place} | ${C.price} |`, '|---|---|---|', ...found.map((l) => `| ${name(l)} | ${clean(zone(l)?.name ?? '–')} | ${l.priceFrom === null || l.priceFrom === undefined ? T.noPrice : euros(l.priceFrom)} |`)]
    : [`| ${C.area} | ${C.total} |`, '|---|---|', ...taxonomy.categories.map((c) => `| [${clean(c.name)}](${to.search({ cat: c.id })}) | ${listings.filter((l) => l.category === c.id).length} |`)];
  const details = found.slice(0, 3).map((l) => {
    const how = (l.modes ?? []).map((m) => T.modes[m] ?? m).join(' ou '), open = openStatus(l, now).text;
    return `- **${clean(l.name)}:** ${[l.summary && lower(clean(l.summary)), how && `trabalha ${how}`, open && lower(open)].filter(Boolean).join('; ')}.`;
  });
  const own = T.tips[first?.category] ?? T.tips.geral, tips = own.map((_, i) => own[(i + attempt) % own.length]);
  const build = (steps, compare, ask) => [
    [clean(sentence(reply.text)), ...(reply.actions[0] && found.length ? [`[${clean(reply.actions[0].label)}](${reply.actions[0].href})`] : [])].join(' '), T.label,
    `## ${pick(found.length ? (exact ? T.found : T.near) : T.areas, attempt)}`, table.join('\n'),
    ...(details.length ? [pick(T.details, attempt), details.join('\n')] : []),
    `> ${T.quote}`,
    `## ${pick(T.steps, attempt)}`, pick(T.stepsIntro, attempt), steps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
    ...(ask ? T.ask : []), ...(compare ? [pick(T.compare, attempt)] : []), pick(T.end, attempt),
  ].join('\n\n');
  // Com muitos prestadores, menos conselhos: o tamanho fica parecido.
  const text = [build(tips.slice(0, 3), false), build(tips.slice(0, 3), true), build(tips, true), build(tips, true, true)].reduce((best, next) => (words(best) >= NEED ? best : next));
  return { text, actions: reply.actions, suggestions: follow(message, found, { listings, taxonomy, zone }) };
}
/** Sugere serviços da mesma categoria que existem mesmo e uma pergunta geral. */
function follow(message, found, { listings, taxonomy, zone }) {
  const others = listings.filter((l) => l.specialty && zone(l) && !found.includes(l) && (!found.length || l.category === found[0].category));
  const near = others.slice(0, 2).map((l) => `${taxonomy.specialties.find((s) => s.id === l.specialty).name} ${zone(l).prep || 'em'} ${zone(l).name}`);
  return [...near, ...TEXTS.follow].filter((s) => s !== message).slice(0, 3);
}
const pause = (ms, signal) => new Promise((ok) => { const t = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(t); ok(); }, { once: true }); });
/** Envia a resposta como um servidor o faria: text/event-stream, com pedaços e pausas irregulares. */
export function exampleResponse({ text, actions, suggestions }, { signal, wait = pause, random = Math.random } = {}) {
  const encoder = new TextEncoder(), event = (name, data) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
  const pieces = [];
  for (let i = 0; i < text.length;) { const n = 3 + Math.floor(random() * 16); pieces.push(text.slice(i, i + n)); i += n; }
  const events = [...pieces.map((p) => event('texto', { text: p })), ...actions.map((a) => event('acao', a)), ...suggestions.map((s) => event('sugestao', { text: s })), event('fim', {})];
  let i = -1, rest = null;
  const body = new ReadableStream({
    async pull(out) {
      i += 1;
      await wait(i === 0 ? 450 + random() * 350 : random() < 0.04 ? 250 + random() * 300 : 15 + random() * 45, signal);
      if (signal?.aborted) return out.error(signal.reason);
      const bytes = rest ?? encoder.encode(events.shift());
      // Às vezes um evento chega partido, até a meio de uma letra acentuada, como na rede.
      const at = !rest && random() < 0.2 ? 1 + Math.floor(random() * (bytes.length - 1)) : bytes.length;
      rest = at < bytes.length ? bytes.slice(at) : null;
      out.enqueue(bytes.slice(0, at));
      if (!events.length && !rest) out.close();
    },
  });
  return new Response(body, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } });
}

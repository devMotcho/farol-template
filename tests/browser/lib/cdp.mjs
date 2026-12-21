// Fala com o Chrome pelo protocolo de depuração, com o WebSocket do Node.
let shared;
async function connect() {
  if (!process.env.FAROL_CHROME) throw new Error('Corra estes testes com: npm run test:browser');
  const socket = new WebSocket(process.env.FAROL_CHROME), waiting = new Map(), listeners = new Map();
  let last = 0;
  await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = () => fail(new Error('Não consegui ligar ao Chrome.')); });
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const { ok, fail, method } = waiting.get(m.id);
      waiting.delete(m.id);
      m.error ? fail(new Error(`${method}: ${m.error.message}`)) : ok(m.result);
    } else listeners.get(m.sessionId)?.(m.method, m.params);
  };
  socket.onclose = () => { waiting.forEach(({ fail, method }) => fail(new Error(`${method}: o Chrome fechou.`))); waiting.clear(); };
  return {
    send: (method, params = {}, sessionId) => new Promise((ok, fail) => { const id = ++last; waiting.set(id, { ok, fail, method }); socket.send(JSON.stringify({ id, method, params, sessionId })); }),
    listen: (sessionId, fn) => listeners.set(sessionId, fn),
  };
}
export const browser = () => (shared ??= connect());

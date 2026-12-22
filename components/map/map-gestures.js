// Rato, dedos e teclado sobre o mapa. Traduz gestos em ampliar e mover; quem desenha decide o resto.
const SLOP = 6; // Píxeis até um toque passar a arrasto.
const TAP = 300; // Milissegundos entre dois toques seguidos.
/**
 * area: onde se tocam os gestos · skip: seletor do que não os recebe ·
 * free(kind): diz se “roda” ou “dedo” podem usar o mapa sem mais nada; se não, pede-se ⌘/Ctrl ou dois dedos ·
 * on: { grab(), move(dx, dy), zoom(fator, ponto, suave), throw(vx, vy), end(), tap(ponto), double(ponto), refuse(kind) }.
 * Devolve uma função que desliga tudo.
 */
export function followGestures(area, { skip, free, on }) {
  const fingers = new Map();
  let start = null, moving = false, trail = [], pinch = null, last = null, blocked = false;
  const at = (e) => { const r = area.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const two = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, far: Math.hypot(a.x - b.x, a.y - b.y) }; };
  const down = (e) => {
    // Um botão largado fora da janela não avisa ninguém.
    if (e.pointerType === 'mouse') fingers.clear();
    if (e.button || e.target.closest(skip)) return;
    fingers.set(e.pointerId, at(e));
    if (fingers.size === 1) { start = at(e); moving = false; trail = []; on.grab(); }
    if (fingers.size >= 2) { pinch = two(); moving = true; }
  };
  const move = (e) => {
    if (!fingers.has(e.pointerId)) return;
    if (e.pointerType === 'mouse' && !e.buttons) return up(e);
    const now = at(e), before = fingers.get(e.pointerId);
    fingers.set(e.pointerId, now);
    if (fingers.size >= 2) {
      const next = two();
      on.move(next.x - pinch.x, next.y - pinch.y);
      if (pinch.far > 20) on.zoom(Math.log2(next.far / pinch.far), next, false);
      pinch = next;
      return;
    }
    if (e.pointerType === 'touch' && !free('dedo')) return;
    if (!moving) {
      if (Math.hypot(now.x - start.x, now.y - start.y) < SLOP) return;
      moving = true;
      // Só agora: antes disso, o clique ainda pode ser num ponto do mapa.
      area.setPointerCapture(e.pointerId);
      area.toggleAttribute('data-arrasta', true);
      on.move(now.x - start.x, now.y - start.y);
    } else on.move(now.x - before.x, now.y - before.y);
    trail.push({ ...now, t: e.timeStamp });
    while (trail.length > 2 && e.timeStamp - trail[0].t > 90) trail.shift();
  };
  const up = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (fingers.size) { pinch = fingers.size > 1 ? two() : null; if (fingers.size === 1) { start = [...fingers.values()][0]; trail = []; } return; }
    area.removeAttribute('data-arrasta');
    if (e.type === 'pointercancel') { if (e.pointerType === 'touch' && !free('dedo') && !moving) on.refuse('dedo'); on.end(); return; }
    if (moving) {
      blocked = true; // O clique que vem a seguir pertence ao arrasto.
      setTimeout(() => { blocked = false; });
      const [a] = trail, b = trail.at(-1), time = b && b.t - a.t;
      if (time > 20 && e.timeStamp - b.t < 60) on.throw((b.x - a.x) / time, (b.y - a.y) / time);
      else on.end();
      return;
    }
    const now = at(e);
    if (!area.contains(e.target)) return on.end(); // Largado fora: não é um toque no mapa.
    if (e.target.closest('button')) return on.end();
    if (last && e.timeStamp - last.t < TAP && Math.hypot(now.x - last.x, now.y - last.y) < 30) { last = null; on.double(now); return; }
    last = { ...now, t: e.timeStamp };
    on.tap(now);
  };
  const click = (e) => { if (blocked) { e.stopPropagation(); e.preventDefault(); } };
  const wheel = (e) => {
    const asked = e.ctrlKey || e.metaKey;
    if (!asked && !free('roda')) return on.refuse('roda');
    if (e.target.closest(skip) && !asked) return;
    e.preventDefault();
    const lines = e.deltaMode ? 24 : 1, step = -e.deltaY * lines * (e.ctrlKey ? .012 : .0035);
    if (step) on.zoom(Math.max(-.8, Math.min(.8, step)), at(e), !e.ctrlKey && Math.abs(e.deltaY * lines) >= 40);
  };
  // Com dois dedos, o navegador deslizava a página ao mesmo tempo.
  const touch = (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };
  const all = [['pointerdown', down], ['pointermove', move], ['click', click, true], ['wheel', wheel, { passive: false }], ['touchstart', touch, { passive: false }], ['touchmove', touch, { passive: false }]];
  all.forEach(([name, fn, o]) => area.addEventListener(name, fn, o));
  // Na janela, porque se pode premir junto à margem e largar fora do mapa.
  const ends = ['pointerup', 'pointercancel'];
  ends.forEach((name) => addEventListener(name, up));
  return () => { all.forEach(([name, fn, o]) => area.removeEventListener(name, fn, o)); ends.forEach((name) => removeEventListener(name, up)); };
}

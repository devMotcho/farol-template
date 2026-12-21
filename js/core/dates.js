// Datas para ler: “há 3 meses”, e a data exata para confirmar.
const DAY = 86400000;
/** Aceita “2026-09-14” (dia, sem fuso) ou uma data completa. Devolve null se não for uma data. */
export function toDate(value) {
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value || NaN);
  return Number.isNaN(+d) ? null : d;
}
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const ago = (n, one, many) => `há ${n} ${n === 1 ? one : many}`;
/** hoje, ontem, há 4 dias, há 2 semanas, há 3 meses, há 1 ano. Sem data válida, texto vazio. */
export function relativeDate(value, now = new Date()) {
  const d = toDate(value);
  if (!d) return '';
  const days = Math.round((midnight(now) - midnight(d)) / DAY);
  if (days < 1) return 'hoje';
  if (days === 1) return 'ontem';
  if (days < 7) return ago(days, 'dia', 'dias');
  if (days < 31) return ago(Math.floor(days / 7), 'semana', 'semanas');
  if (days < 365) return ago(Math.max(1, Math.floor(days / 30.44)), 'mês', 'meses');
  return ago(Math.floor(days / 365.25) || 1, 'ano', 'anos');
}
/** 14 de setembro de 2026 */
export const exactDate = (value) => toDate(value)?.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' }) ?? '';

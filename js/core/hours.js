import { config } from '../config.js';
// Horários: [{ days: [1, 2], from: '09:30', to: '13:00' }], ou um só intervalo. 0 é domingo.
const DAY = 1440, WEEK = 7 * DAY;
const NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const zone = () => config.timeZone || 'Europe/Lisbon';

/** Aceita 9, "9", "09:30" ou "9h30". Devolve minutos desde a meia-noite, ou null. */
function minutes(value) {
  const [, h, m = 0] = /^(\d{1,2})(?:[:h](\d{2})?)?$/.exec(String(value ?? '').trim()) ?? [];
  const total = h === undefined || m > 59 ? NaN : h * 60 + Number(m);
  return total <= DAY ? total : null;
}
/** Intervalos válidos, em minutos. O fecho passa de 1440 quando é no dia seguinte. */
function slots(hours) {
  return [hours].flat().flatMap((h) => {
    const from = minutes(h?.from), to = minutes(h?.to);
    if (from === null || to === null || from === DAY || !Array.isArray(h.days)) return [];
    const days = [...new Set(h.days.map(Number))].filter((d) => d >= 0 && d <= 6 && Number.isInteger(d));
    return days.map((day) => ({ day, from, to: to > from ? to : to + DAY }));
  });
}
const formats = new Map();
function format(timeZone) {
  if (!formats.has(timeZone)) {
    let f;
    try { f = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }); }
    catch { f = format(zone()); } // Um fuso mal escrito não pode deitar a página abaixo.
    formats.set(timeZone, f);
  }
  return formats.get(timeZone);
}
/** Minutos desde domingo às 0h, na hora do prestador. */
function weekMinute(listing, now) {
  const p = Object.fromEntries(format(listing.timeZone || zone()).formatToParts(now).map((x) => [x.type, x.value]));
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) * DAY + Number(p.hour) * 60 + Number(p.minute);
}
export const today = (listing, now = new Date()) => Math.floor(weekMinute(listing, now) / DAY);

const clock = (min) => `${Math.floor(min / 60) % 24}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`;
const at = (min) => (min % DAY === 0 ? 'à meia-noite' : `${Math.floor(min / 60) % 24 === 1 ? 'à' : 'às'} ${clock(min)}`);
/** "amanhã ", "segunda " ou nada, se for hoje. */
const when = (min, now) => {
  const days = Math.floor(min / DAY) - Math.floor(now / DAY);
  return days === 0 ? '' : days === 1 ? 'amanhã ' : `${NAMES[Math.floor(min / DAY) % 7]} `;
};
/** O que está a acontecer agora: null sem horário válido, { until } se está aberto, { next } se está fechado. */
function moment(listing, current) {
  // Repetir as semanas vizinhas evita casos especiais na passagem de sábado para domingo.
  const all = slots(listing.hours).flatMap(({ day, from, to }) => [-WEEK, 0, WEEK, 2 * WEEK].map((w) => [w + day * DAY + from, w + day * DAY + to])).sort((a, b) => a[0] - b[0]);
  if (!all.length) return null;
  // Junta intervalos seguidos: fechar às 24h e abrir às 0h é continuar aberto.
  let until = current;
  for (const [from, to] of all) if (from <= until && to > until) until = to;
  return until > current ? { until } : { next: all.find(([from]) => from > current)[0] };
}
/** Estado legível: aberto até, ou quando volta a abrir. Sem horário válido, o texto fica vazio. */
export function openStatus(listing, now = new Date()) {
  const current = weekMinute(listing, now), m = moment(listing, current);
  if (!m) return { open: false, text: '' };
  if (m.until - current >= WEEK) return { open: true, text: 'Aberto 24 horas' };
  if (m.until) return { open: true, text: `Aberto até ${m.until - current >= DAY ? when(m.until, current) : ''}${at(m.until)}` };
  return { open: false, text: `Abre ${when(m.next, current)}${at(m.next)}` };
}
/** Minutos até abrir: 0 se está aberto, Infinity sem horário. Serve para ordenar. */
export function nextOpening(listing, now = new Date()) {
  const current = weekMinute(listing, now), m = moment(listing, current);
  return !m ? Infinity : m.until ? 0 : m.next - current;
}
export const isOpen = (listing, now = new Date()) => openStatus(listing, now).open;
export const hasHours = (listing) => slots(listing.hours).length > 0;
/** Intervalos de um dia, para uma tabela: ["9h30 às 13h", "14h30 às 19h"]. */
export const dayHours = (listing, day) => slots(listing.hours).filter((s) => s.day === day).sort((a, b) => a.from - b.from)
  .map(({ from, to }) => (to - from === DAY ? '24 horas' : `${clock(from)} ${at(to)}`));
const capital = (s) => s[0].toUpperCase() + s.slice(1);
/** Semana resumida, com os dias iguais juntos: ["Segunda a sábado: 9h às 20h", "Domingo: fechado"]. */
export function weekSummary(listing) {
  if (!hasHours(listing)) return [];
  const groups = [];
  for (const day of [1, 2, 3, 4, 5, 6, 0]) {
    const text = dayHours(listing, day).join(', ') || 'fechado', last = groups.at(-1);
    if (last?.text === text) last.to = day; else groups.push({ from: day, to: day, text });
  }
  if (groups.length === 1) return [`Todos os dias: ${groups[0].text}`];
  return groups.map(({ from, to, text }) => `${capital(NAMES[from])}${from === to ? '' : ` ${(to - from + 7) % 7 === 1 ? 'e' : 'a'} ${NAMES[to]}`}: ${text}`);
}

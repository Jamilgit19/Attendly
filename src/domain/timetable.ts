import { getISODay, parseISO, addDays, format, differenceInCalendarDays } from 'date-fns';
import type { Slot, Semester, Snapshot, Session, Mark } from './types';

export const dayKey = (d: Date) => format(d, 'yyyy-MM-dd');
export const localTime = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm:ss");
export const clock = (n: number) =>
  [Math.floor(n / 60), n % 60].map((x) => String(x).padStart(2, '0')).join(':');
export function minutes(time: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return -1;
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}
export const within = (date: string, term: Semester | null) =>
  !!term && date >= term.start && date <= term.end;
export function occurs(slot: Slot, date: string, term: Semester | null) {
  return within(date, term) && getISODay(parseISO(date)) === slot.weekday;
}
export function overlaps(a: Slot, b: Slot) {
  return a.weekday === b.weekday && a.start < b.end && a.end > b.start;
}
export function classes(data: Snapshot, date: string) {
  return data.slots.filter((s) => occurs(s, date, data.semester)).sort((a, b) => a.start - b.start);
}
export function markFor(data: Snapshot, s: Slot, date: string): Mark {
  return data.sessions.find((m) => m.slotId === s.id && m.date === date)?.status ?? 'unmarked';
}
export function setMark(data: Snapshot, s: Slot, date: string, status: Mark, now: Date): Snapshot {
  const old = data.sessions.find((m) => m.slotId === s.id && m.date === date);
  const updated: Session = {
    id: old?.id ?? s.id + '_' + date,
    slotId: s.id,
    subjectId: s.subjectId,
    date,
    status,
    markedAt: status === 'unmarked' ? null : localTime(now),
  };
  return { ...data, sessions: [...data.sessions.filter((m) => m !== old), updated] };
}
export function nextClass(data: Snapshot, now: Date) {
  const term = data.semester;
  if (!term || !data.slots.length) return null;
  const today = dayKey(now);
  const first = today < term.start ? parseISO(term.start) : now;
  for (let d = first; dayKey(d) <= term.end; d = addDays(d, 1)) {
    const date = dayKey(d);
    const slot = classes(data, date).find(
      (s) =>
        (date !== today || s.start >= now.getHours() * 60 + now.getMinutes()) &&
        markFor(data, s, date) === 'unmarked',
    );
    if (slot) return { slot, date, days: differenceInCalendarDays(d, now) };
  }
  return null;
}

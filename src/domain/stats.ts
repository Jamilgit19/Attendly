import { addDays, parseISO, startOfISOWeek, startOfMonth, endOfMonth, format } from 'date-fns';
import type { Snapshot } from './types';
import { dayKey } from './timetable';
import { summary } from './attendance';

export const ranges = ['This week', 'This month', 'This semester'] as const;
export function stats(data: Snapshot, range: (typeof ranges)[number], now: Date) {
  const week = range === ranges[0],
    month = range === ranges[1];
  const first = week ? startOfISOWeek(now) : month ? startOfMonth(now) : parseISO(data.semester!.start);
  const last = week ? addDays(first, 6) : month ? endOfMonth(now) : parseISO(data.semester!.end);
  const inRange = (date: string) => date >= dayKey(first) && date <= dayKey(last);
  const records = data.sessions.filter((s) => inRange(s.date));
  const tasks = data.tasks.filter((t) => inRange(t.dueAt.slice(0, 10)));
  const done = tasks.filter((t) => !!t.doneAt).length;
  const bars = [];
  for (
    let start = week ? first : startOfISOWeek(first);
    start <= last;
    start = addDays(start, week ? 1 : 7)
  ) {
    const from = dayKey(start),
      to = dayKey(addDays(start, week ? 0 : 6));
    const r = summary(
      records.filter((s) => s.date >= from && s.date <= to),
      data.settings.threshold,
    );
    bars.push({
      key: from,
      label: format(start, week ? 'EEE' : 'd MMM'),
      present: r.present,
      absent: r.absent,
      total: r.total,
    });
  }
  return {
    bars,
    done,
    open: tasks.length - done,
    completion: tasks.length ? Math.floor((done * 100) / tasks.length) : null,
    subjects: data.subjects
      .map((s) => ({ subject: s, percent: summary(records, s.threshold, s.id).percent }))
      .sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101)),
  };
}

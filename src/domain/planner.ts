import { addDays, addMinutes, differenceInCalendarDays, getISODay, parseISO } from 'date-fns';
import { attendance, summary } from './attendance';
import { classes, dayKey, localTime, markFor } from './timetable';
import type { Snapshot, Subject, Task } from './types';

export type StudyBlock = NonNullable<Task['study']>;
export const durations = [25, 50, 90] as const;
const minuteOfDay = (d: Date) => 60 * d.getHours() + d.getMinutes();

export function forecast(data: Snapshot, subject: Subject, now: Date, missed: readonly string[]) {
  const current = summary(data.sessions, subject.threshold, subject.id);
  const upcoming: { key: string; date: string; start: number }[] = [];
  const term = data.semester;
  let remaining = 0;
  if (term) {
    const today = dayKey(now);
    const first = today < term.start ? parseISO(term.start) : now;
    const end = parseISO(term.end);
    const excluded = new Set(
      data.sessions
        .filter((s) => s.subjectId === subject.id && s.status !== 'unmarked')
        .map((s) => s.date + '/' + s.slotId),
    );
    // Count weekly repetitions arithmetically. Collect only the first five available dates per slot.
    for (const slot of data.slots.filter((s) => s.subjectId === subject.id)) {
      const offset = (slot.weekday - getISODay(first) + 7) % 7;
      let start = addDays(first, offset);
      if (dayKey(start) === today && slot.start < minuteOfDay(now)) start = addDays(start, 7);
      const weeks = Math.max(0, Math.floor(differenceInCalendarDays(end, start) / 7) + 1);
      remaining += weeks;
      for (let week = 0, found = 0; week < weeks && found < 5; week++) {
        const date = dayKey(addDays(start, week * 7));
        const key = date + '/' + slot.id;
        if (excluded.has(key)) continue;
        upcoming.push({ key, date, start: slot.start });
        found++;
      }
    }
    const slots = new Map(data.slots.map((s) => [s.id, s]));
    for (const s of data.sessions) {
      if (s.subjectId !== subject.id || s.status === 'unmarked') continue;
      if (s.date > today || (s.date === today && slots.get(s.slotId)!.start >= minuteOfDay(now)))
        remaining--;
    }
  }
  const rows = upcoming.sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start).slice(0, 5);
  let { present, absent } = current;
  const steps = rows.map((row) => {
    const skip = missed.includes(row.key);
    if (skip) absent++;
    else present++;
    return { ...row, skip, result: attendance(present, absent, subject.threshold) };
  });
  const projected = steps.at(-1)?.result ?? current;
  const best = attendance(present + remaining - steps.length, absent, subject.threshold);
  return { current, steps, projected, remaining, best };
}

export function studyEnd(block: StudyBlock) {
  return addMinutes(parseISO(block.start), block.minutes);
}

function conflicts(data: Snapshot, taskId: string, block: StudyBlock) {
  const start = parseISO(block.start),
    end = studyEnd(block);
  const date = dayKey(start);
  return (
    classes(data, date).some(
      (s) =>
        markFor(data, s, date) !== 'cancelled' &&
        s.start < minuteOfDay(end) &&
        s.end > minuteOfDay(start),
    ) ||
    data.tasks.some(
      (t) =>
        t.id !== taskId &&
        !t.doneAt &&
        t.study &&
        parseISO(t.study.start) < end &&
        studyEnd(t.study) > start,
    )
  );
}

export function studyStatus(data: Snapshot, task: Task, now: Date) {
  const block = task.study;
  if (!block) return null;
  const end = studyEnd(block);
  if (end > parseISO(task.dueAt) || conflicts(data, task.id, block)) return 'Reschedule';
  if (end <= now) return 'Ended';
  return parseISO(block.start) <= now ? 'In progress' : 'Planned';
}

// Return several distinct gaps rather than near-identical consecutive start times.
export function studyWindows(data: Snapshot, task: Task, now: Date, minutes: StudyBlock['minutes']) {
  const windows: StudyBlock[] = [];
  const due = parseISO(task.dueAt);
  if (task.doneAt || due <= now) return windows;
  for (let day = 0; day < 7 && windows.length < 4; day++) {
    const date = addDays(now, day);
    date.setHours(8, 0, 0, 0);
    if (date >= due) break;
    const close = new Date(date);
    close.setHours(22);
    const first = Math.max(date.getTime(), Math.ceil(now.getTime() / 300000) * 300000);
    const last = Math.min(close.getTime(), due.getTime());
    const spans: [number, number][] = [];
    const key = dayKey(date);
    for (const slot of classes(data, key)) {
      if (markFor(data, slot, key) === 'cancelled') continue;
      const at = (n: number) =>
        new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, n).getTime();
      spans.push([at(slot.start), at(slot.end)]);
    }
    for (const other of data.tasks) {
      if (other.id === task.id || other.doneAt || !other.study) continue;
      spans.push([parseISO(other.study.start).getTime(), studyEnd(other.study).getTime()]);
    }
    let cursor = first;
    spans.push([last, last]);
    for (const [start, end] of spans.sort((a, b) => a[0] - b[0])) {
      if (cursor + minutes * 60000 <= Math.min(last, start)) {
        windows.push({ start: localTime(new Date(cursor)), minutes });
        if (windows.length === 4) break;
      }
      cursor = Math.max(cursor, end);
      if (cursor >= last) break;
    }
  }
  return windows;
}

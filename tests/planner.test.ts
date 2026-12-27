import { parseISO } from 'date-fns';
import { demo } from '@/data/demo';
import { forecast, studyWindows, studyStatus, studyEnd } from '@/domain/planner';
import { setMark, localTime } from '@/domain/timetable';
import { backupSchema } from '@/domain/backup';
import type { Snapshot } from '@/domain/types';

const now = parseISO('2026-12-28T07:55:00');
function scenario() {
  const data = demo(now);
  const slot = data.slots[0];
  data.slots = [slot];
  data.sessions = [];
  data.tasks[0].dueAt = '2026-12-28T14:00:00';
  return { data, slot, subject: data.subjects[0], task: data.tasks[0] };
}
test('forecast respects term boundaries and ignores planned cancellations and recorded sessions', () => {
  const { data, slot, subject } = scenario();
  data.semester!.end = '2027-01-25';
  const cancelled = setMark(data, slot, '2027-01-04', 'cancelled', now);
  const marked = setMark(cancelled, slot, '2027-01-11', 'present', now);
  const before = JSON.stringify(marked);
  const f = forecast(marked, subject, now, ['2026-12-28/' + slot.id]);
  expect(f.steps.map((s) => s.date)).toEqual(['2026-12-28', '2027-01-18', '2027-01-25']);
  expect(f.steps.map((s) => s.result.percent)).toEqual([50, 66, 75]);
  expect(f.projected.mustAttend).toBe(0);
  expect(f.remaining).toBe(3);
  expect(f.best.percent).toBe(75);
  expect(JSON.stringify(marked)).toBe(before);
});
test('forecast handles future terms, expired weeks and past slots', () => {
  const { data, subject } = scenario();
  const end = parseISO('2027-04-01');
  expect(forecast(data, subject, end, []).steps).toHaveLength(0);
  expect(forecast(data, subject, parseISO('2026-12-28T11:00:00'), []).steps[0].date).toBe('2027-01-04');
  data.semester!.start = '2027-01-01';
  const f = forecast(data, subject, now, []);
  expect(f.steps).toHaveLength(5);
  expect(f.steps[0].date).toBe('2027-01-04');
  expect(f.best.percent).toBe(100);
  expect(forecast({ ...data, semester: null }, subject, now, []).remaining).toBe(0);
});
test('a missed last class cannot be recovered if no sessions remain', () => {
  const { data, subject, slot } = scenario();
  data.semester!.end = '2026-12-28';
  const f = forecast(data, subject, now, ['2026-12-28/' + slot.id]);
  expect(f.best.percent).toBe(0);
  expect(f.projected.mustAttend).toBe(3);
  expect(forecast(setMark(data, slot, '2026-12-28', 'absent', now), subject, now, []).remaining).toBe(0);
});
test('study suggestions fit before the deadline, avoid classes and allow back-to-back bookings', () => {
  const { data, task, slot } = scenario();
  expect(studyWindows(data, task, now, 50).map((w) => w.start)).toEqual([
    '2026-12-28T08:00:00',
    '2026-12-28T10:30:00',
  ]);
  expect(studyWindows(data, task, now, 90)[0].start).toBe('2026-12-28T10:30:00');
  const cancelled = setMark(data, slot, '2026-12-28', 'cancelled', now);
  expect(studyWindows(cancelled, task, now, 90)[0].start).toBe('2026-12-28T08:00:00');
  data.tasks[1].study = { start: '2026-12-28T08:00:00', minutes: 25 };
  expect(studyWindows(data, task, now, 25)[0].start).toBe('2026-12-28T08:25:00');
  expect(studyWindows(data, task, now, 50)[0].start).toBe('2026-12-28T10:30:00');
  task.dueAt = '2026-12-28T11:20:00';
  expect(localTime(studyEnd(studyWindows(data, task, now, 50)[0]))).toBe(task.dueAt);
  task.dueAt = '2026-12-28T11:19:00';
  expect(studyWindows(data, task, now, 50)).toEqual([]);
});
test('focus blocks are optional in older backups and report changes to the timetable', () => {
  const { data, task } = scenario();
  expect(studyStatus(data, task, now)).toBeNull();
  expect(backupSchema.parse(data)).toEqual(data);
  task.study = { start: '2026-12-28T08:00:00', minutes: 50 };
  expect(backupSchema.parse(data)).toEqual(data);
  expect(studyStatus(data, task, now)).toBe('Planned');
  expect(studyStatus(data, task, parseISO(task.study.start))).toBe('In progress');
  expect(studyStatus(data, task, studyEnd(task.study))).toBe('Ended');
  data.slots[0].start = 510;
  expect(studyStatus(data, task, now)).toBe('Reschedule');
  const edited: Snapshot = { ...data, slots: [] };
  data.tasks[1].study = task.study;
  expect(studyStatus(edited, task, now)).toBe('Reschedule');
  task.dueAt = '2026-12-28T08:20:00';
  expect(studyStatus(edited, task, now)).toBe('Reschedule');
  expect(
    backupSchema.safeParse({ ...data, tasks: [{ ...task, study: { ...task.study, minutes: -5 } }] })
      .success,
  ).toBe(false);
});
test('late nights, overdue tasks and completed tasks never produce unusable plans', () => {
  const { data, task } = scenario();
  const late = parseISO('2026-12-28T22:03:00');
  expect(studyWindows(data, task, late, 25)).toEqual([]);
  task.dueAt = '2027-01-15T12:00:00';
  const windows = studyWindows(data, task, late, 50);
  expect(windows).toHaveLength(4);
  expect(windows[0].start).toBe('2026-12-29T08:00:00');
  task.doneAt = localTime(now);
  expect(studyWindows(data, task, now, 50)).toEqual([]);
});

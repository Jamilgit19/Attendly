import { parseISO, addDays } from 'date-fns';
import { attendance, summary } from '@/domain/attendance';
import { backupSchema } from '@/domain/backup';
import { groupTasks, dueGroup } from '@/domain/tasks';
import { ranges, stats } from '@/domain/stats';
import {
  classes,
  dayKey,
  clock,
  minutes,
  markFor,
  occurs,
  overlaps,
  nextClass,
  setMark,
} from '@/domain/timetable';
import { demo } from '@/data/demo';
import { empty, upsert, withoutSubject } from '@/data/repositories';
import { webRepository } from '@/data/web';

const now = parseISO('2026-12-28T08:00:00');
const data = demo(now);
const slot = classes(data, dayKey(now))[0];
describe('Attendance', () => {
  test.each([
    [9, 1, 75, 90, 2, 0],
    [7, 3, 75, 70, 0, 2],
    [3, 1, 75, 75, 0, 0],
    [0, 0, 75, null, 0, 0],
    [4, 1, 80, 80, 0, 0],
    [3, 2, 80, 60, 0, 5],
    [748, 252, 75, 74, 0, 8],
    [29, 71, 75, 29, 0, 184],
    [1, 0, 50, 100, 1, 0],
    [2, 1, 75, 66, 0, 1],
  ])('%i present %i absent at %i%%', (p, a, t, percent, canSkip, mustAttend) => {
    const result = attendance(p!, a!, t!);
    expect(result).toMatchObject({
      percent,
      canSkip,
      mustAttend,
      status: percent === null ? 'No data yet' : mustAttend ? 'At risk' : 'Safe',
    });
  });
  test('only counts present and absent marks', () => {
    expect(
      summary(
        data.sessions.filter((s) => s.status === 'cancelled'),
        75,
      ),
    ).toMatchObject({ rate: null, advice: '' });
    expect(attendance(3, 1, 75).advice).toBe('Attend the next class to stay safe.');
    expect(attendance(748, 252, 75).rate).toBe(0.748);
  });
  test('advice is minimal at every 5 point threshold', () => {
    for (let t = 50; t <= 90; t += 5)
      for (let p = 0; p <= 12; p++)
        for (let a = 0; a <= 12; a++) {
          const { mustAttend: n, canSkip: k } = attendance(p, a, t);
          if (!p && !a) continue;
          if (n) {
            expect(100 * (p + n)).toBeGreaterThanOrEqual(t * (p + a + n));
            expect(100 * (p + n - 1)).toBeLessThan(t * (p + a + n - 1));
          } else {
            expect(100 * p).toBeGreaterThanOrEqual(t * (p + a + k));
            expect(100 * p).toBeLessThan(t * (p + a + k + 1));
          }
        }
  });
});
describe('Timetable', () => {
  test('Monday through Sunday, inclusive semester boundaries', () => {
    const sem = { ...data.semester!, start: '2026-12-28', end: '2027-01-04' };
    expect(occurs(slot, sem.start, sem)).toBe(true);
    expect(occurs(slot, sem.end, sem)).toBe(true);
    expect(occurs(slot, '2027-01-11', sem)).toBe(false);
    expect(occurs(slot, '2027-01-03', sem)).toBe(false);
    expect(occurs({ ...slot, weekday: 7 }, '2027-01-03', sem)).toBe(true);
    expect(classes(empty(), sem.start)).toEqual([]);
  });
  test('shared boundary is valid, partial and nested collisions are blocked', () => {
    expect(overlaps(slot, { ...slot, start: slot.end })).toBe(false);
    expect(overlaps(slot, { ...slot, weekday: 2 })).toBe(false);
    expect(overlaps(slot, { ...slot, start: slot.end - 1 })).toBe(true);
    expect(overlaps(slot, { ...slot, start: slot.start - 1, end: slot.end + 1 })).toBe(true);
  });
  test('clock input rejects malformed times', () => {
    expect(clock(59)).toBe('00:59');
    expect(minutes('23:59')).toBe(1439);
    expect(minutes('24:00')).toBe(-1);
  });
  test('marks are upserted and advance the next class', () => {
    const date = dayKey(now);
    expect(markFor(data, slot, date)).toBe('unmarked');
    const marked = setMark(data, slot, date, 'present', now);
    expect(nextClass(marked, now)?.slot.id).not.toBe(slot.id);
    const undone = setMark(marked, slot, date, 'unmarked', now);
    expect(undone.sessions).toHaveLength(marked.sessions.length);
    expect(nextClass(undone, now)?.slot.id).toEqual(slot.id);
    expect(nextClass(data, addDays(now, -60))?.days).toBe(25);
    expect(nextClass(empty(), now)).toBeNull();
    expect(nextClass(data, addDays(now, 300))).toBeNull();
    expect(nextClass(data, parseISO('2026-12-28T23:59:00'))?.days).toBe(1);
  });
});
describe('Task dates and stats', () => {
  test.each([
    ['2026-12-28T07:59:59', 'Overdue'],
    ['2026-12-28T08:00:00', 'Today'],
    ['2026-12-28T23:59:59', 'Today'],
    ['2026-12-29T00:00:00', 'Tomorrow'],
    ['2027-01-04T23:59:59', 'This week'],
    ['2027-01-05T00:00:00', 'Later'],
  ])('%s to %s', (when, group) => expect(dueGroup(when, now)).toBe(group));
  test('open and done lists have separate ordering', () => {
    expect(groupTasks(data.tasks, false, now).map((g) => g[0])).toEqual([
      'Today',
      'Tomorrow',
      'This week',
      'Later',
    ]);
    expect(
      groupTasks([...data.tasks, { ...data.tasks[0], doneAt: data.tasks[5].doneAt }], true, now),
    ).toHaveLength(1);
  });
  test('counts marked classes once and sorts subjects', () => {
    for (const range of ranges) {
      const r = stats(data, range, now);
      expect(r.bars.length).toBeGreaterThan(0);
      if (range === 'This semester') {
        expect(r.bars.reduce((a, b) => a + b.total, 0)).toBe(summary(data.sessions, 75).total);
        expect(r.open).toBe(5);
        expect(r.done).toBe(1);
        expect(r.subjects[0].percent!).toBeLessThanOrEqual(r.subjects[1].percent!);
      }
    }
    expect(stats(data, 'This week', addDays(now, 250)).completion).toBeNull();
  });
});
describe('Backups and web repository', () => {
  test('round trip, update and cascade', async () => {
    const memory = new Map<string, string>();
    const repo = webRepository({
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => memory.set(k, v),
    });
    expect(await repo.load()).toBeNull();
    await repo.save(data);
    expect(await repo.load()).toEqual(data);
    const subject = data.subjects[0],
      changed = { ...subject, name: 'Different' };
    const subjects = upsert(data.subjects, changed);
    expect(subjects).toHaveLength(5);
    expect(upsert([], changed)).toEqual([changed]);
    const deleted = withoutSubject({ ...data, subjects }, subject.id);
    await repo.save(deleted);
    expect((await repo.load())?.tasks.some((t) => t.subjectId === subject.id)).toBe(false);
    await repo.save(empty());
    expect(await repo.load()).toEqual(empty());
    memory.set('attendly.v1', '{}');
    await expect(repo.load()).rejects.toThrow();
  });
  test('invalid references, dates, versions, duplicate keys, and conflicts are rejected', () => {
    for (const bad of [
      { version: 2 },
      { semester: null },
      { slots: [slot, slot] },
      { subjects: [] },
      { sessions: [data.sessions[0], data.sessions[0]] },
      { semester: { ...data.semester, end: '2026-02-31' } },
    ]) {
      expect(backupSchema.safeParse({ ...data, ...bad }).success).toBe(false);
    }
  });
});

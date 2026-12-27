import { addDays, getISODay } from 'date-fns';
import { classes, dayKey, localTime } from '@/domain/timetable';
import type { Snapshot, Subject } from '@/domain/types';
import { empty } from './repositories';

export const demoEnabled = __DEV__ || process.env.EXPO_PUBLIC_DEMO === '1';
export function demo(now: Date): Snapshot {
  const date = (i: number) => dayKey(addDays(now, i));
  const createdAt = localTime(addDays(now, -35));
  const names = [
    'Data Structures',
    'Linear Algebra',
    'Computer Networks',
    'Operating Systems',
    'Database Systems',
  ];
  const codes = ['CS 201', 'MATH 204', 'CS 305', 'CS 301', 'CS 220'];
  const palette: Subject['color'][] = ['cobalt', 'violet', 'teal', 'amber', 'rose'];
  const rooms = ['Room 204', 'Room 301', 'Lab 2', 'Room 105', 'Lab 1'];
  const data = empty();
  data.settings.student = 'Alex Morgan';
  const season = now.getMonth() < 5 ? 'Spring' : now.getMonth() < 8 ? 'Summer' : 'Fall';
  data.semester = {
    id: 'demo',
    name: season + ' ' + now.getFullYear(),
    createdAt,
    start: date(-35),
    end: date(72),
  };
  data.subjects = names.map((name, i) => ({
    name,
    id: 'sub' + i,
    code: codes[i],
    threshold: 75,
    createdAt,
    color: palette[i],
  }));
  const current = now.getHours() * 60 + now.getMinutes();
  const base = current >= 480 && current < 930 ? Math.ceil((current + 25) / 15) * 15 : 540;
  const start = base > 540 ? base - 105 : base;
  const shift = base > 540 ? 4 : 0;
  for (let d = 0; d < 7; d++) {
    const weekday = getISODay(addDays(now, d));
    const count = [4, 3, 3, 2, 3, 2, 1][d];
    for (let k = 0; k < count; k++) {
      const i = (d === 0 ? k + shift : d + k + 4) % 5;
      const at = (d === 0 ? start : 540) + [0, 105, 240, 360][k];
      data.slots.push({
        id: 'slot' + weekday + k,
        subjectId: 'sub' + i,
        weekday,
        start: at,
        end: at + (k % 2 ? 60 : 90),
        room: rooms[i],
        createdAt,
      });
    }
  }
  const counts = [0, 0, 0, 0, 0];
  for (let d = -28; d <= 0; d++) {
    for (const s of classes(data, date(d))) {
      if (!d && s.start >= current) continue;
      const i = Number(s.subjectId.slice(-1));
      const n = ++counts[i];
      const status =
        n === 2 && i === 3 ? 'cancelled' : n % [10, 3, 8, 7, 9][i] === 0 ? 'absent' : 'present';
      data.sessions.push({
        id: s.id + '_' + date(d),
        subjectId: s.subjectId,
        slotId: s.id,
        date: date(d),
        status,
        markedAt: date(d) + 'T18:00:00',
      });
    }
  }
  const titles = [
    'Binary tree assignment',
    'Problem set 4',
    'Network lab report',
    'Process scheduling quiz',
    'ER diagram draft',
    'Matrix exercises',
  ];
  data.tasks = titles.map((title, i) => ({
    id: 'task' + i,
    title,
    subjectId: 'sub' + [0, 1, 2, 3, 4, 1][i],
    priority: i === 0 ? 'high' : i === 1 ? 'medium' : 'low',
    dueAt:
      date([0, 1, 3, 6, 10, -2][i]) +
      'T' +
      ['23:59', '17:00', '11:30', '14:00', '23:59', '20:00'][i] +
      ':00',
    doneAt: i === 5 ? date(-3) + 'T12:00:00' : null,
    notes: '',
    remind: false,
    createdAt,
  }));
  return data;
}

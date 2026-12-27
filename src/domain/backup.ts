import { z } from 'zod';
import { colors, priorities, marks } from './types';
import { occurs, overlaps } from './timetable';

const id = z.string().trim().min(1).max(128);
const title = z.string().trim().min(1, 'Enter a name.').max(100);
const stamp = z.iso
  .datetime({ local: true, precision: 0 })
  .refine((v) => !v.endsWith('Z'), 'Use local time.');
const row = { id, createdAt: stamp };
const threshold = z.number().int().min(50).max(90);
export const termSchema = z
  .object({ ...row, name: title, start: z.iso.date(), end: z.iso.date() })
  .refine((t) => t.start < t.end, { path: ['end'], message: 'End date must be after start date.' });
export const subjectSchema = z.object({
  ...row,
  name: title,
  code: z.string().max(30),
  color: z.enum(colors),
  threshold,
});
const minute = z.number().int().min(0).max(1439);
export const slotSchema = z
  .object({
    ...row,
    subjectId: id,
    weekday: z.number().int().min(1).max(7),
    start: minute,
    end: minute,
    room: z.string().max(80),
  })
  .refine((s) => s.start < s.end, { path: ['end'], message: 'End time must be after start time.' });
export const studyBlockSchema = z.object({
  start: stamp,
  minutes: z.union([z.literal(25), z.literal(50), z.literal(90)]),
});
export const taskSchema = z.object({
  ...row,
  title: title.min(1, 'Enter a task title.'),
  notes: z.string().max(5000),
  subjectId: id.nullable(),
  priority: z.enum(priorities),
  dueAt: stamp,
  doneAt: stamp.nullable(),
  remind: z.boolean(),
  study: studyBlockSchema.optional(),
});
export const sessionSchema = z.object({
  id,
  slotId: id,
  subjectId: id,
  date: z.iso.date(),
  markedAt: stamp.nullable(),
  status: z.enum(marks),
});
export const backupSchema = z
  .object({
    version: z.literal(1),
    semester: termSchema.nullable(),
    settings: z.object({
      theme: z.enum(['system', 'light', 'dark']),
      threshold,
      student: z.string().max(60),
      lead: z.union([z.literal(0), z.literal(10), z.literal(30), z.literal(60)]),
      remind: z.boolean(),
    }),
    subjects: z.array(subjectSchema),
    slots: z.array(slotSchema),
    sessions: z.array(sessionSchema),
    tasks: z.array(taskSchema),
  })
  .superRefine((d, ctx) => {
    const invalid = (message: string) => ctx.addIssue({ code: 'custom', message });
    const subjects = new Set(d.subjects.map((s) => s.id));
    const slots = new Map(d.slots.map((s) => [s.id, s]));
    if (!d.semester && (subjects.size || slots.size || d.tasks.length)) invalid('Missing semester.');
    for (const rows of [d.subjects, d.slots, d.tasks, d.sessions]) {
      if (new Set(rows.map((r) => r.id)).size !== rows.length) invalid('Duplicate IDs.');
    }
    if (
      d.slots.some(
        (s, i) => !subjects.has(s.subjectId) || d.slots.slice(0, i).some((b) => overlaps(s, b)),
      )
    )
      invalid('Invalid or overlapping classes.');
    if (d.tasks.some((t) => t.subjectId !== null && !subjects.has(t.subjectId)))
      invalid('Unknown task subject.');
    const seen = new Set<string>();
    for (const m of d.sessions) {
      const slot = slots.get(m.slotId),
        key = m.slotId + '_' + m.date;
      if (!slot || slot.subjectId !== m.subjectId || !occurs(slot, m.date, d.semester) || seen.has(key))
        invalid('Invalid attendance record.');
      seen.add(key);
    }
  });

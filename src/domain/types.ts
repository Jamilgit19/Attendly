import type { z } from 'zod';
import type {
  backupSchema,
  subjectSchema,
  slotSchema,
  taskSchema,
  termSchema,
  sessionSchema,
} from './backup';

export type Snapshot = z.infer<typeof backupSchema>;
export type Subject = z.infer<typeof subjectSchema>;
export type Semester = z.infer<typeof termSchema>;
export type Slot = z.infer<typeof slotSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type Mark = Session['status'];
export type Task = z.infer<typeof taskSchema>;
export type Settings = Snapshot['settings'];
export const colors = ['cobalt', 'teal', 'amber', 'rose', 'violet', 'slate'] as const;
export const priorities = ['low', 'medium', 'high'] as const;
export const marks = ['present', 'absent', 'cancelled', 'unmarked'] as const;
export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

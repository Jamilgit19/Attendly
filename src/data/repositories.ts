import type { Snapshot, Subject, Slot, Task, Session, Semester, Settings } from '@/domain/types';
import { localTime } from '@/domain/timetable';

export interface SemesterRepo {
  semester: Semester | null;
}
export interface SubjectRepo {
  subjects: Subject[];
}
export interface SlotRepo {
  slots: Slot[];
}
export interface TaskRepo {
  tasks: Task[];
}
export interface SessionRepo {
  sessions: Session[];
}
export interface SettingsRepo {
  settings: Settings;
}
export interface Records
  extends SemesterRepo, SubjectRepo, SlotRepo, TaskRepo, SessionRepo, SettingsRepo {
  version: 1;
}
export interface Repository {
  load(): Promise<Records | null>;
  save(next: Snapshot): Promise<void>;
}
export function empty(): Snapshot {
  return {
    version: 1,
    semester: null,
    settings: { theme: 'system', threshold: 75, lead: 0, student: '', remind: true },
    subjects: [],
    tasks: [],
    slots: [],
    sessions: [],
  };
}
export function newRow() {
  return {
    id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10),
    createdAt: localTime(new Date()),
  };
}
export function upsert<T extends { id: string }>(rows: T[], item: T) {
  return rows.some((r) => r.id === item.id)
    ? rows.map((r) => (r.id === item.id ? item : r))
    : [...rows, item];
}
export function withoutSubject(data: Snapshot, id: string): Snapshot {
  return {
    ...data,
    subjects: data.subjects.filter((s) => s.id !== id),
    slots: data.slots.filter((s) => s.subjectId !== id),
    tasks: data.tasks.filter((t) => t.subjectId !== id),
    sessions: data.sessions.filter((m) => m.subjectId !== id),
  };
}

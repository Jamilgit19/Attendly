import { openDatabaseAsync } from 'expo-sqlite';
import type { Repository } from '../repositories';
import { backupSchema } from '@/domain/backup';
import { migrate } from './migrations';

export async function openRepository(): Promise<Repository> {
  const db = await openDatabaseAsync('attendly.db');
  await migrate(db);
  return {
    async load() {
      const prefs = await db.getAllAsync<{ key: string; value: string }>('SELECT * FROM settings');
      if (!prefs.length) return null;
      const semester = await db.getFirstAsync(
        'SELECT id,name,start_date AS start,end_date AS end,created_at AS createdAt FROM semesters',
      );
      const subjects = await db.getAllAsync(
        'SELECT id,name,code,color,threshold,created_at AS createdAt FROM subjects',
      );
      const slots = await db.getAllAsync(
        'SELECT id,subject_id AS subjectId,weekday,start_min AS start,end_min AS end,room,created_at AS createdAt FROM slots',
      );
      const sessions = await db.getAllAsync(
        'SELECT id,slot_id AS slotId,subject_id AS subjectId,date,status,marked_at AS markedAt FROM sessions',
      );
      const tasks = await db.getAllAsync<{ remind: number; study: string | null }>(
        'SELECT id,subject_id AS subjectId,title,notes,due_at AS dueAt,priority,done_at AS doneAt,remind,created_at AS createdAt,study FROM tasks',
      );
      return backupSchema.parse({
        version: 1,
        semester,
        subjects,
        slots,
        sessions,
        tasks: tasks.map(({ study, ...t }) => ({
          ...t,
          remind: !!t.remind,
          ...(study ? { study: JSON.parse(study) } : {}),
        })),
        settings: Object.fromEntries(prefs.map((p) => [p.key, JSON.parse(p.value)])),
      });
    },
    async save(input) {
      const data = backupSchema.parse(input);
      await db.withTransactionAsync(async () => {
        // One semester is a single atomic unit, including cascades and backup imports.
        await db.execAsync('DELETE FROM tasks; DELETE FROM semesters; DELETE FROM settings;');
        const sem = data.semester;
        for (const [k, v] of Object.entries(data.settings))
          await db.runAsync('INSERT INTO settings VALUES (?,?)', k, JSON.stringify(v));
        if (!sem) return;
        await db.runAsync(
          'INSERT INTO semesters VALUES (?,?,?,?,?)',
          sem.id,
          sem.name,
          sem.start,
          sem.end,
          sem.createdAt,
        );
        for (const s of data.subjects)
          await db.runAsync(
            'INSERT INTO subjects VALUES (?,?,?,?,?,?,?)',
            s.id,
            sem.id,
            s.name,
            s.code,
            s.color,
            s.threshold,
            s.createdAt,
          );
        for (const s of data.slots)
          await db.runAsync(
            'INSERT INTO slots VALUES (?,?,?,?,?,?,?)',
            s.id,
            s.subjectId,
            s.weekday,
            s.start,
            s.end,
            s.room,
            s.createdAt,
          );
        for (const s of data.sessions)
          await db.runAsync(
            'INSERT INTO sessions VALUES (?,?,?,?,?,?)',
            s.id,
            s.slotId,
            s.subjectId,
            s.date,
            s.status,
            s.markedAt,
          );
        for (const t of data.tasks)
          await db.runAsync(
            'INSERT INTO tasks VALUES (?,?,?,?,?,?,?,?,?,?,?)',
            t.id,
            t.subjectId,
            t.title,
            t.notes,
            t.dueAt,
            t.priority,
            Number(!!t.doneAt),
            t.doneAt,
            Number(t.remind),
            t.createdAt,
            t.study ? JSON.stringify(t.study) : null,
          );
      });
    },
  };
}

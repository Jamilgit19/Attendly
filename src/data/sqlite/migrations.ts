import type { SQLiteDatabase } from 'expo-sqlite';

export const migrations = [
  `
CREATE TABLE semesters (id TEXT PRIMARY KEY, name TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE subjects (id TEXT PRIMARY KEY, semester_id TEXT NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
 name TEXT NOT NULL, code TEXT, color TEXT NOT NULL, threshold INTEGER NOT NULL DEFAULT 75, created_at TEXT NOT NULL);
CREATE TABLE slots (id TEXT PRIMARY KEY, subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
 weekday INTEGER NOT NULL CHECK(weekday BETWEEN 1 AND 7), start_min INTEGER NOT NULL, end_min INTEGER NOT NULL, room TEXT, created_at TEXT NOT NULL, CHECK(end_min>start_min));
CREATE TABLE sessions (id TEXT PRIMARY KEY, slot_id TEXT NOT NULL REFERENCES slots(id) ON DELETE CASCADE, subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
 date TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('present','absent','cancelled','unmarked')), marked_at TEXT, UNIQUE(slot_id,date));
CREATE TABLE tasks (id TEXT PRIMARY KEY, subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL, title TEXT NOT NULL, notes TEXT, due_at TEXT NOT NULL, priority TEXT NOT NULL CHECK(priority IN ('low','medium','high')) DEFAULT 'medium', done INTEGER NOT NULL DEFAULT 0, done_at TEXT, remind INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`,
  `ALTER TABLE tasks ADD COLUMN study TEXT;`,
];
export async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
  const version = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!
    .user_version;
  if (version > migrations.length) throw new Error('Update Attendly to read this database.');
  for (let i = version; i < migrations.length; i++)
    await db.withTransactionAsync(async () => {
      await db.execAsync(migrations[i]);
      await db.execAsync('PRAGMA user_version = ' + (i + 1));
    });
}

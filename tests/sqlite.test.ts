import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { openRepository } from '@/data/sqlite';
import { demo } from '@/data/demo';
import { empty } from '@/data/repositories';
import { migrate } from '@/data/sqlite/migrations';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
test('native schema migrates once, enforces constraints, rolls back and reads all records', async () => {
  const db = new DatabaseSync(':memory:');
  const adapter = {
    execAsync: async (sql: string) => db.exec(sql),
    getFirstAsync: async (sql: string) => db.prepare(sql).get() ?? null,
    getAllAsync: async (sql: string) => db.prepare(sql).all(),
    runAsync: async (sql: string, ...params: SQLInputValue[]) => db.prepare(sql).run(...params),
    withTransactionAsync: async (write: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await write();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  } as unknown as SQLiteDatabase;
  jest.mocked(openDatabaseAsync).mockResolvedValue(adapter);
  try {
    const repo = await openRepository();
    expect(await repo.load()).toBeNull();
    const data = demo(new Date(2026, 5, 15, 9));
    await repo.save(data);
    await migrate(adapter);
    expect(await repo.load()).toEqual(data);
    expect(() => db.exec("UPDATE sessions SET status='unknown'")).toThrow();
    db.exec(
      "CREATE TRIGGER interrupted BEFORE INSERT ON slots BEGIN SELECT RAISE(ABORT,'write failed'); END;",
    );
    await expect(repo.save({ ...data, tasks: [] })).rejects.toThrow();
    expect(await repo.load()).toEqual(data);
    await repo.save(empty());
    expect(await repo.load()).toEqual(empty());
    db.exec('PRAGMA user_version=40');
    await expect(migrate(adapter)).rejects.toThrow('Update Attendly');
  } finally {
    db.close();
  }
});

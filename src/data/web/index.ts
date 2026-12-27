import { backupSchema } from '@/domain/backup';
import type { Repository } from '../repositories';
export function webRepository(
  storage: Pick<Storage, 'setItem' | 'getItem'>,
  key = 'attendly.v1',
): Repository {
  return {
    async load() {
      const raw = storage.getItem(key);
      return raw === null ? null : backupSchema.parse(JSON.parse(raw));
    },
    async save(data) {
      storage.setItem(key, JSON.stringify(backupSchema.parse(data)));
    },
  };
}

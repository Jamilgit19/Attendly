import type { Snapshot } from '@/domain/types';
export async function permission(request = false): Promise<string> {
  return 'unavailable';
}
export async function syncNotifications(data: Snapshot): Promise<void> {}

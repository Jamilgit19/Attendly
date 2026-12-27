import * as N from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import memory from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';
import { addDays, parseISO } from 'date-fns';
import type { Snapshot } from '@/domain/types';
import { classes, dayKey, clock, markFor } from '@/domain/timetable';

N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
export async function permission(request = false): Promise<string> {
  if (request && Platform.OS === 'android')
    await N.setNotificationChannelAsync('reminders', {
      name: 'Reminders',
      importance: AndroidImportance.HIGH,
    });
  const p = await (request ? N.requestPermissionsAsync() : N.getPermissionsAsync());
  return p.granted ? 'granted' : p.status;
}
type Reminder = { title: string; body: string; time: number; key: string };
// Serialize reconciliations so an edit can't race a pending request.
let queue = Promise.resolve();
export function syncNotifications(data: Snapshot) {
  const run = queue.then(() => reconcile(data));
  queue = run.catch(() => {});
  return run;
}
async function reconcile(data: Snapshot) {
  const now = new Date();
  const pending = await N.getAllScheduledNotificationsAsync();
  const desired = new Map<string, Reminder>();
  const allowed = (await permission()) === 'granted';
  const lead = data.settings.lead;
  if (allowed && lead) {
    for (let i = 0; i < 7; i++) {
      const date = dayKey(addDays(now, i));
      for (const s of classes(data, date)) {
        const time = parseISO(date + 'T' + clock(s.start)).getTime() - lead * 60000;
        if (time <= now.getTime() || markFor(data, s, date) !== 'unmarked') continue;
        const title = data.subjects.find((b) => b.id === s.subjectId)!.name;
        const body = 'Starts in ' + lead + ' min' + (s.room ? ' · ' + s.room : '');
        desired.set('class-' + s.id + '-' + date, {
          title,
          body,
          time,
          key: JSON.stringify([time, title, body]),
        });
      }
    }
  }

  const saved: Record<string, string> = JSON.parse((await memory.getItem('task-schedules')) ?? '{}');
  const next: Record<string, string> = {};
  if (allowed && data.settings.remind)
    for (const task of data.tasks) {
      if (task.doneAt || !task.remind) continue;
      const due = parseISO(task.dueAt).getTime(),
        key = JSON.stringify([task.title, task.dueAt]),
        id = 'task-' + task.id;
      next[id] = key;
      // Don't keep firing a missed deadline on every launch.
      if (due <= now.getTime() && saved[id] === key && !pending.some((n) => n.identifier === id))
        continue;
      desired.set(id, {
        key,
        time: due > now.getTime() ? due : now.getTime() + 60000,
        title: task.title,
        body: 'Task due · ' + task.dueAt.slice(0, 16).replace('T', ' '),
      });
    }
  for (const n of pending) {
    if (!/^(task|class)-/.test(n.identifier)) continue;
    const target = desired.get(n.identifier);
    if (target && n.content.data?.key === target.key) desired.delete(n.identifier);
    else await N.cancelScheduledNotificationAsync(n.identifier);
  }
  for (const [identifier, { time, title, body, key }] of desired) {
    await N.scheduleNotificationAsync({
      identifier,
      content: { title, body, data: { key } },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DATE,
        date: new Date(time),
        channelId: 'reminders',
      },
    });
  }
  await memory.setItem('task-schedules', JSON.stringify(next));
}

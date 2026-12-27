import * as Notifications from 'expo-notifications';
import { demo } from '@/data/demo';
import { classes, dayKey, setMark } from '@/domain/timetable';
import { syncNotifications } from '@/notifications';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: async () => ({ granted: true }),
  scheduleNotificationAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItem: async () => null, setItem: jest.fn() },
}));
test('reminder reconciliation skips marked classes, avoids duplicates and cancels completed tasks', async () => {
  const now = new Date(2026, 11, 28, 7),
    today = dayKey(now);
  jest.useFakeTimers().setSystemTime(now);
  try {
    const data = demo(now);
    data.settings.lead = 30;
    data.tasks[0].remind = true;
    const slot = classes(data, today)[0];
    const pending = jest.mocked(Notifications.getAllScheduledNotificationsAsync);
    const schedule = jest.mocked(Notifications.scheduleNotificationAsync);
    const cancel = jest.mocked(Notifications.cancelScheduledNotificationAsync);
    pending.mockResolvedValue([]);
    await syncNotifications(data);
    expect(schedule).toHaveBeenCalledTimes(data.slots.length + 1);
    const calls = schedule.mock.calls.map(([request]) => request);
    const classId = 'class-' + slot.id + '-' + today;
    expect(calls.find((n) => n.identifier === classId)?.trigger).toMatchObject({
      date: new Date(2026, 11, 28, 8, 30),
    });
    pending.mockResolvedValue(calls as unknown as Notifications.NotificationRequest[]);
    schedule.mockClear();
    await syncNotifications(data);
    expect(schedule).not.toHaveBeenCalled();
    data.tasks[0].doneAt = data.tasks[0].dueAt;
    await syncNotifications(setMark(data, slot, today, 'cancelled', now));
    expect(cancel).toHaveBeenCalledWith('task-' + data.tasks[0].id);
    expect(cancel).toHaveBeenCalledWith(classId);
  } finally {
    jest.useRealTimers();
  }
});

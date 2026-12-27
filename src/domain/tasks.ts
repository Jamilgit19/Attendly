import { parseISO, differenceInCalendarDays, format } from 'date-fns';
import type { Task } from './types';
export function dueGroup(dueAt: string, now: Date) {
  const due = parseISO(dueAt),
    days = differenceInCalendarDays(due, now);
  if (due < now) return 'Overdue';
  if (!days) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days <= 7) return 'This week';
  return 'Later';
}
export function groupTasks(list: Task[], done: boolean, now: Date) {
  const rows = list
    .filter((t) => !!t.doneAt === done)
    .sort((a, b) => (done ? b.doneAt!.localeCompare(a.doneAt!) : a.dueAt.localeCompare(b.dueAt)));
  const groups = new Map<string, Task[]>();
  for (const t of rows) {
    const key = done ? format(parseISO(t.doneAt!), 'EEE, d MMM yyyy') : dueGroup(t.dueAt, now);
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  return [...groups.entries()];
}

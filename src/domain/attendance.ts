import type { Session } from './types';

export function attendance(present: number, absent: number, threshold: number) {
  const total = present + absent;
  if (!total)
    return {
      present,
      absent,
      total,
      rate: null,
      percent: null,
      status: 'No data yet',
      canSkip: 0,
      mustAttend: 0,
      advice: '',
    } as const;
  // Scale first so that thresholds like 80% are exact at the boundary.
  const surplus = present * 100 - total * threshold;
  const canSkip = Math.max(0, Math.floor(surplus / threshold));
  const mustAttend = Math.max(0, Math.ceil(-surplus / (100 - threshold)));
  const needed = mustAttend === 1 ? 'class' : 'classes';
  const advice = mustAttend
    ? `Attend the next ${mustAttend} ${needed} to reach ${threshold}%.`
    : canSkip
      ? `You can skip ${canSkip} more ${canSkip === 1 ? 'class' : 'classes'}.`
      : 'Attend the next class to stay safe.';
  return {
    present,
    absent,
    total,
    rate: present / total,
    percent: Math.floor((present * 100) / total),
    status: surplus >= 0 ? 'Safe' : 'At risk',
    canSkip,
    mustAttend,
    advice,
  } as const;
}
export function summary(sessions: Session[], threshold: number, subject?: string) {
  let present = 0,
    absent = 0;
  for (const item of sessions) {
    if (subject && item.subjectId !== subject) continue;
    if (item.status === 'present') present++;
    if (item.status === 'absent') absent++;
  }
  return attendance(present, absent, threshold);
}
export type Summary = ReturnType<typeof summary>;

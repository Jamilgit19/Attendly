import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { useApp } from '@/state';
import { durations, studyEnd, studyStatus, studyWindows, type StudyBlock } from '@/domain/planner';
import {
  Button,
  Card,
  EmptyState,
  Header,
  Icon,
  IconButton,
  ListRow,
  Screen,
  SegmentedControl,
  Tap,
  Text,
  flex,
  line,
} from '@/components/ui';
import { sp, useTheme } from '@/theme';

function blockLabel(b: StudyBlock) {
  return format(parseISO(b.start), 'EEE, d MMM · HH:mm') + ' – ' + format(studyEnd(b), 'HH:mm');
}
export default function Study() {
  const { data, now, save, notify } = useApp(),
    c = useTheme();
  const { task } = useLocalSearchParams<{ task?: string }>();
  const [duration, setDuration] = useState<StudyBlock['minutes']>(50);
  const [open, setOpen] = useState(false);
  const tasks = data.tasks.filter((t) => !t.doneAt).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const [picked, setPicked] = useState(
    () =>
      task ??
      tasks.find((t) => !t.study && studyWindows(data, t, now, 50).length)?.id ??
      tasks.find((t) => parseISO(t.dueAt) > now)?.id,
  );
  const active = tasks.find((t) => t.id === picked) ?? tasks[0];
  if (!active)
    return (
      <Screen small>
        <Header title="Plan study time" back />
        <Card>
          <EmptyState
            title="No open tasks"
            body="Add a deadline to find a study window."
            icon="time-outline"
            action={{ label: 'Add task', onPress: () => router.push('/task-editor') }}
          />
        </Card>
      </Screen>
    );
  const windows = studyWindows(data, active, now, duration);
  const status = studyStatus(data, active, now);
  async function reserve(study?: StudyBlock) {
    if (
      study &&
      !studyWindows(data, active, new Date(), study.minutes).some((w) => w.start === study.start)
    ) {
      notify('That time is no longer available. Pick another window.');
      return;
    }
    const tasks = data.tasks.map((t) => (t.id === active.id ? { ...t, study } : t));
    if (await save({ ...data, tasks }))
      notify(study ? 'Study time saved. Your deadline is unchanged.' : 'Study block removed.');
  }
  return (
    <Screen small>
      <Header title="Plan study time" back />
      <Card style={{ gap: sp.md }}>
        <Text kind="overline" color={c.muted}>
          DEADLINE
        </Text>
        <Tap label="Choose task" onPress={() => setOpen(!open)} style={[line, { gap: sp.md }]}>
          <View style={[flex, { gap: sp.xs }]}>
            <Text kind="section">{active.title}</Text>
            <Text kind="detail" color={c.muted}>
              Due {format(parseISO(active.dueAt), 'EEE, d MMM · HH:mm')}
            </Text>
          </View>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} color={c.primary} />
        </Tap>
        {open &&
          tasks.map((t) => (
            <Tap
              key={t.id}
              label={'Plan ' + t.title}
              selected={active.id === t.id}
              onPress={() => {
                setPicked(t.id);
                setOpen(false);
              }}
            >
              <ListRow>
                <View style={flex}>
                  <Text kind="bodyStrong" color={active.id === t.id ? c.primary : c.text}>
                    {t.title}
                  </Text>
                  <Text kind="label" color={c.muted}>
                    {format(parseISO(t.dueAt), 'd MMM · HH:mm')}
                    {t.study ? ' · ' + studyStatus(data, t, now) : ''}
                  </Text>
                </View>
                {active.id === t.id && <Icon name="checkmark" color={c.primary} />}
              </ListRow>
            </Tap>
          ))}
      </Card>
      {active.study && (
        <Card
          style={[
            line,
            { backgroundColor: status === 'Reschedule' ? c.badSoft : c.goodSoft, gap: sp.sm },
          ]}
        >
          <View style={flex}>
            <Text kind="bodyStrong" color={status === 'Reschedule' ? c.danger : c.positive}>
              {status === 'Reschedule'
                ? 'Conflict · pick another time'
                : status + ' · ' + active.study.minutes + ' min'}
            </Text>
            <Text kind="detail">{blockLabel(active.study)}</Text>
          </View>
          <IconButton
            label="Remove study block"
            icon="trash-outline"
            color={c.danger}
            onPress={() => void reserve()}
          />
        </Card>
      )}
      <Text kind="section">{active.study ? 'Change study time' : 'Session length'}</Text>
      <SegmentedControl
        options={['25', '50', '90'] as const}
        labels={durations.map((n) => n + ' min')}
        value={String(duration) as '25' | '50' | '90'}
        onChange={(v) => setDuration(Number(v) as StudyBlock['minutes'])}
      />
      <Card style={{ gap: sp.sm }}>
        <View style={[line, { gap: sp.sm }]}>
          <Icon name="time-outline" color={c.primary} />
          <Text kind="section" style={flex}>
            Free before due
          </Text>
        </View>
        <Text kind="label" color={c.muted}>
          The next 7 days, 08:00–22:00. Classes and other study blocks are excluded.
        </Text>
        {windows.length ? (
          windows.map((w, i) => {
            const same = active.study?.start === w.start && active.study.minutes === w.minutes;
            return (
              <ListRow
                key={w.start}
                last={i === windows.length - 1}
                style={{ flexWrap: 'wrap', gap: sp.sm }}
              >
                <View style={{ flexGrow: 1 }}>
                  <Text kind="label" color={c.muted}>
                    {format(parseISO(w.start), 'EEE, d MMM')}
                  </Text>
                  <Text kind="row">
                    {format(parseISO(w.start), 'HH:mm')} – {format(studyEnd(w), 'HH:mm')}
                  </Text>
                </View>
                <Button
                  label={same ? 'Saved' : active.study ? 'Move here' : 'Save'}
                  compact
                  disabled={same}
                  variant="secondary"
                  onPress={() => void reserve(w)}
                />
              </ListRow>
            );
          })
        ) : (
          <EmptyState
            icon="calendar-outline"
            title={
              parseISO(active.dueAt) <= now ? 'The deadline has passed' : 'No gap fits this session'
            }
            body="Choose a different task, try a shorter session or update the deadline."
            action={{
              label: 'Edit task',
              onPress: () => router.push({ pathname: '/task-editor', params: { id: active.id } }),
            }}
          />
        )}
      </Card>
      <Text kind="label" color={c.muted}>
        One block per task. You can move or remove it here. Reminders still follow the original deadline.
      </Text>
    </Screen>
  );
}

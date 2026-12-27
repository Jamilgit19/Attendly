import { View, useWindowDimensions } from 'react-native';
import { format, parseISO } from 'date-fns';
import { router } from 'expo-router';
import { useApp } from '@/state';
import { art, sp, radius, size, useTheme } from '@/theme';
import { nextClass, clock, dayKey, classes } from '@/domain/timetable';
import { summary } from '@/domain/attendance';
import { groupTasks } from '@/domain/tasks';
import { Campus, Sun } from '@/components/campus';
import { AttendanceRing, ClassRow } from '@/components/attendance';
import { TaskRow } from '@/components/task-row';
import {
  Arrow,
  Button,
  Card,
  EmptyState,
  Icon,
  IconButton,
  Screen,
  Tap,
  Text,
  line,
  flex,
  middle,
  useWide,
  useNarrow,
} from '@/components/ui';

function NextClass() {
  const { now, data } = useApp(),
    wide = useWide(),
    width = useWindowDimensions().width;
  const next = nextClass(data, now);
  const minute = now.getHours() * 60 + now.getMinutes();
  const remaining = next ? next.slot.start - minute : 0;
  const countdown =
    next?.days === 1
      ? 'Tomorrow'
      : next?.days
        ? format(parseISO(next.date), 'EEE, d MMM')
        : remaining === 0
          ? 'Starts now'
          : remaining >= 60
            ? 'In ' +
              Math.floor(remaining / 60) +
              'h' +
              (remaining % 60 ? ' ' + (remaining % 60) + 'm' : '')
            : 'In ' + remaining + ' min';
  const sub = data.subjects.find((s) => s.id === next?.slot.subjectId);
  const add = () => router.push('/slot-editor');
  return (
    <View
      style={{
        backgroundColor: art.blue,
        borderRadius: radius.card,
        overflow: 'hidden',
        minHeight: wide ? size.hero : 156,
        justifyContent: 'center',
        padding: wide ? sp.xxl : sp.side,
        gap: sp.lg,
      }}
    >
      <Campus
        width={wide ? Math.min(308, width * 0.264) : Math.min(254, width * 0.415)}
        opacity={!wide && width < 490 ? 0.67 : 1}
      />
      {next ? (
        <View style={{ gap: wide ? sp.md : sp.sm, alignItems: 'flex-start' }}>
          <View style={[line, { gap: sp.sm, flexWrap: 'wrap', maxWidth: '100%' }]}>
            <Text kind="overline" color={art.white}>
              NEXT CLASS
            </Text>
            <View
              style={[
                line,
                {
                  gap: sp.xs,
                  paddingVertical: sp.xs,
                  paddingHorizontal: sp.md,
                  borderRadius: radius.pill,
                  backgroundColor: art.faint,
                },
              ]}
            >
              <Icon color={art.white} name="time-outline" n={16} />
              <Text color={art.white} kind="label">
                {countdown}
              </Text>
            </View>
          </View>
          <Text
            kind={wide ? 'hero' : 'title'}
            color={art.white}
            style={{ maxWidth: wide ? '66%' : '92%' }}
          >
            {sub?.name}
          </Text>
          <View
            style={[
              line,
              {
                gap: wide ? sp.lg : sp.xs,
                flexDirection: wide ? 'row' : 'column',
                alignItems: wide ? 'center' : 'flex-start',
                flexWrap: wide ? 'wrap' : 'nowrap',
                width: wide ? '80%' : '74%',
              },
            ]}
          >
            <View style={[line, { gap: sp.sm, maxWidth: '100%' }]}>
              <Icon name="time-outline" n={18} color={art.white} />
              <Text kind={wide ? 'bodyStrong' : 'label'} color={art.white} style={{ flexShrink: 1 }}>
                {clock(next.slot.start)} – {clock(next.slot.end)}
              </Text>
            </View>
            {!!next.slot.room && (
              <View style={[line, { gap: sp.xs, flexShrink: 1, maxWidth: '100%' }]}>
                <Icon name="location-outline" n={19} color={art.white} />
                <Text
                  kind={wide ? 'bodyStrong' : 'label'}
                  color={art.white}
                  style={{ flexShrink: 1 }}
                  lines={2}
                >
                  {next.slot.room}
                </Text>
              </View>
            )}
          </View>
        </View>
      ) : (
        <View style={{ alignItems: 'flex-start', gap: sp.lg }}>
          <Text color={art.white} kind="title">
            {data.slots.length ? 'No upcoming classes' : 'Plan your week'}
          </Text>
          <Button
            label={data.slots.length ? 'View timetable' : 'Add your first class'}
            variant="secondary"
            onPress={data.slots.length ? () => router.navigate('/timetable') : add}
          />
        </View>
      )}
    </View>
  );
}

export default function Today() {
  const { now, data } = useApp(),
    c = useTheme(),
    wide = useWide(),
    narrow = useNarrow();
  const name = data.settings.student.trim().split(/\s+/)[0] || 'there';
  const day = dayKey(now),
    h = now.getHours();
  const greeting = narrow
    ? 'Hello, ' + name
    : 'Good ' + (h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening') + ', ' + name;
  const slots = classes(data, day);
  const due = groupTasks(data.tasks, false, now)
    .filter(([key]) => key !== 'Later' && key !== 'Overdue')
    .flatMap(([, t]) => t)
    .slice(0, 3);
  const result = summary(data.sessions, data.settings.threshold);
  const col = wide ? { flex: 1.55 } : undefined,
    other = wide ? flex : undefined;
  const wrap = {
    flexDirection: wide ? ('row' as const) : ('column' as const),
    gap: wide ? sp.xl : sp.lg,
  };
  const pad = wide ? sp.xl : narrow ? sp.md : sp.lg;
  return (
    <Screen style={{ paddingTop: wide ? sp.big : sp.side }}>
      <View
        style={[line, { justifyContent: 'space-between', gap: sp.lg, marginBottom: wide ? sp.xs : 0 }]}
      >
        <View style={[flex, { gap: sp.xs }]}>
          <View style={[line, { gap: sp.md }]}>
            <Text kind={wide ? 'headline' : 'title'} heading style={{ flexShrink: 1 }}>
              {greeting}
            </Text>
            {h < 18 ? (
              <Sun n={wide ? 34 : 25} />
            ) : (
              <Icon name="moon" color={art.sun} n={wide ? 30 : 22} />
            )}
          </View>
          {!wide && (
            <Text kind="detail" color={c.muted}>
              {format(now, 'EEEE, d MMMM yyyy')}
            </Text>
          )}
        </View>
        {wide ? (
          <View style={[line, { gap: sp.sm }]}>
            <Icon name="calendar-outline" n={19} color={c.muted} />
            <Text kind="detail" color={c.muted}>
              {format(now, 'EEEE, d MMMM yyyy')}
            </Text>
          </View>
        ) : (
          <IconButton
            label="Settings"
            icon="settings-outline"
            onPress={() => router.push('/settings')}
          />
        )}
      </View>
      <View style={wrap}>
        <View style={col}>
          <NextClass />
        </View>
        <Tap label="View attendance" onPress={() => router.navigate('/attendance')} style={other}>
          <Card style={{ flexGrow: 1, padding: pad, justifyContent: 'center' }}>
            <AttendanceRing result={result} threshold={data.settings.threshold} home />
          </Card>
        </Tap>
      </View>
      {!!data.semester && (!!data.subjects.length || data.tasks.some((t) => !t.doneAt)) && (
        <View style={[line, { gap: sp.sm, flexWrap: 'wrap' }]}>
          {!!data.subjects.length && (
            <Button
              label="Forecast"
              icon="trending-up"
              variant="secondary"
              compact
              style={{ flexGrow: 1 }}
              onPress={() => router.push('/forecast')}
            />
          )}
          {data.tasks.some((t) => !t.doneAt) && (
            <Button
              label="Study plan"
              icon="timer-outline"
              variant="secondary"
              compact
              style={{ flexGrow: 1 }}
              onPress={() => router.push('/study')}
            />
          )}
        </View>
      )}
      <View style={wrap}>
        <View style={col}>
          <Card
            style={[{ flexGrow: 1, paddingHorizontal: pad, paddingTop: sp.lg, paddingBottom: sp.sm }]}
          >
            <View style={[line, { gap: sp.md, paddingBottom: sp.sm }]}>
              <Text kind="section" heading style={{ flexShrink: 1 }}>
                Today’s classes
              </Text>
              <View
                style={[
                  middle,
                  {
                    minWidth: sp.xl,
                    height: sp.xl,
                    backgroundColor: c.surfaceAlt,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <Text kind="label" color={c.muted}>
                  {slots.length}
                </Text>
              </View>
              <View style={flex} />
              <Arrow label={wide ? 'Timetable' : 'View'} onPress={() => router.navigate('/timetable')} />
            </View>
            {slots.length ? (
              slots.map((slot, i) => (
                <ClassRow key={slot.id} slot={slot} date={day} last={i === slots.length - 1} />
              ))
            ) : (
              <EmptyState icon="cafe-outline" title="No classes today. Enjoy the break." />
            )}
          </Card>
        </View>
        <View style={other}>
          <Card
            style={[{ flexGrow: 1, paddingHorizontal: pad, paddingTop: sp.lg, paddingBottom: sp.sm }]}
          >
            <View style={[line, { justifyContent: 'space-between', paddingBottom: sp.sm }]}>
              <Text kind="section" heading>
                Due soon
              </Text>
              <Arrow label="See all" onPress={() => router.navigate('/tasks')} />
            </View>
            {due.length ? (
              due.map((t) => <TaskRow key={t.id} task={t} home />)
            ) : (
              <EmptyState title="Nothing due this week." icon="checkmark-done-outline" />
            )}
            <View style={{ flexGrow: 1, justifyContent: 'center', paddingVertical: sp.sm }}>
              <Tap
                label="Add task"
                onPress={() => router.push('/task-editor')}
                style={[line, middle, { gap: sp.sm, minHeight: size.touch }]}
              >
                <Icon name="add" n={20} color={c.primary} />
                <Text kind="link" color={c.primary}>
                  Add task
                </Text>
              </Tap>
            </View>
          </Card>
        </View>
      </View>
    </Screen>
  );
}

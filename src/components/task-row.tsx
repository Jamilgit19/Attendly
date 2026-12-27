import { Platform, View } from 'react-native';
import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';
import * as Haptics from 'expo-haptics';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  useReducedMotion,
  FadeOut,
} from 'react-native-reanimated';
import { useApp } from '@/state';
import type { Task } from '@/domain/types';
import { studyStatus, studyEnd } from '@/domain/planner';
import { dueGroup } from '@/domain/tasks';
import { localTime } from '@/domain/timetable';
import { art, sp, radius, size, useTheme } from '@/theme';
import {
  Text,
  Tap,
  Icon,
  SubjectDot,
  ListRow,
  line,
  middle,
  flex,
  useWide,
  useNarrow,
  Button,
} from './ui';

export function TaskCheckbox({ task, onToggle }: { task: Task; onToggle: () => void }) {
  const c = useTheme(),
    done = !!task.doneAt;
  return (
    <Tap
      label={(done ? 'Reopen ' : 'Complete ') + task.title}
      checked={done}
      onPress={onToggle}
      style={[
        middle,
        { height: size.touch, width: size.touch, marginLeft: -sp.md, marginRight: -sp.sm },
      ]}
    >
      <View
        style={[
          middle,
          {
            width: sp.side,
            height: sp.side,
            borderWidth: 1.6,
            borderColor: done ? c.primary : c.textMuted,
            borderRadius: sp.xs + 1,
            backgroundColor: done ? c.primary : undefined,
          },
        ]}
      >
        {done && <Icon name="checkmark" n={15} color={art.white} />}
      </View>
    </Tap>
  );
}
export function TaskRow({
  task: t,
  home,
  last,
  onToggle,
}: {
  task: Task;
  home?: boolean;
  last?: boolean;
  onToggle?: () => void;
}) {
  const { data, now, save, notify, confirm } = useApp(),
    c = useTheme(),
    wide = useWide(),
    narrow = useNarrow();
  const s = data.subjects.find((s) => s.id === t.subjectId);
  const due = parseISO(t.dueAt),
    group = dueGroup(t.dueAt, now);
  const edit = () => router.push({ pathname: '/task-editor', params: { id: t.id } });
  const scale = useSharedValue(1),
    reduce = useReducedMotion();
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  async function toggle() {
    if (!reduce)
      scale.set(withSequence(withTiming(0.9, { duration: 80 }), withTiming(1, { duration: 90 })));
    if (onToggle) {
      onToggle();
      return;
    }
    if (Platform.OS !== 'web' && !t.doneAt)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (
      !(await save({
        ...data,
        tasks: data.tasks.map((v) =>
          v.id === t.id ? { ...v, doneAt: v.doneAt ? null : localTime(now) } : v,
        ),
      }))
    )
      return;
    notify(t.doneAt ? 'Task reopened.' : 'Task completed.', () => void save(data));
  }
  const remove = () =>
    confirm({
      title: 'Delete task?',
      body: t.title,
      action: 'Delete task',
      run: () => void save({ ...data, tasks: data.tasks.filter((v) => v.id !== t.id) }),
    });
  const row = (
    <Animated.View style={style} exiting={reduce ? undefined : FadeOut.duration(180)}>
      <ListRow last={last} style={{ minHeight: wide ? size.bar + sp.sm : undefined, gap: sp.sm }}>
        <TaskCheckbox task={t} onToggle={toggle} />
        <Tap
          label={'Edit ' + t.title}
          long={edit}
          onPress={edit}
          style={[!narrow && line, flex, { gap: sp.sm }]}
        >
          <View style={[!narrow && flex, { gap: sp.xs }]}>
            <View style={[line, { gap: sp.sm }]}>
              <Text
                kind="bodyStrong"
                style={{
                  textDecorationLine: t.doneAt ? 'line-through' : 'none',
                  flexShrink: 1,
                  minWidth: 0,
                }}
              >
                {t.title}
              </Text>
              {t.priority === 'high' ? (
                <Icon name="flag" color={c.danger} n={15} />
              ) : t.priority === 'medium' ? (
                <View
                  accessible
                  accessibilityLabel="Medium priority"
                  style={{
                    width: sp.sm,
                    height: sp.sm,
                    backgroundColor: c.warning,
                    borderRadius: radius.pill,
                  }}
                />
              ) : null}
            </View>
            {s && (
              <View style={[line, { gap: sp.sm }]}>
                <SubjectDot color={s.color} />
                <Text kind="label" color={c.textMuted} style={{ flexShrink: 1, minWidth: 0 }}>
                  {s.name}
                </Text>
              </View>
            )}
          </View>
          <View
            style={{
              gap: sp.xs,
              flexDirection: narrow ? 'row' : 'column',
              flexWrap: 'wrap',
              alignItems: narrow ? 'center' : 'flex-end',
            }}
          >
            <Text
              kind="label"
              color={!t.doneAt && (group === 'Overdue' || group === 'Today') ? c.danger : c.muted}
            >
              {home && ['Today', 'Tomorrow'].includes(group) ? group : format(due, 'EEE, d MMM')}
            </Text>
            <Text kind="label" color={c.textMuted}>
              {format(due, 'HH:mm')}
            </Text>
          </View>
        </Tap>
      </ListRow>
      {t.study && !t.doneAt && (
        <Tap
          label={'Manage study block for ' + t.title}
          onPress={() => router.push({ pathname: '/study', params: { task: t.id } })}
          style={[
            line,
            {
              gap: sp.sm,
              minHeight: size.touch,
              backgroundColor: c.primarySoft,
              paddingHorizontal: sp.md,
              borderRadius: radius.input,
              marginVertical: sp.sm,
            },
          ]}
        >
          <Icon name="timer-outline" color={c.primary} n={17} />
          <Text
            kind="label"
            style={flex}
            color={studyStatus(data, t, now) === 'Reschedule' ? c.danger : c.primary}
          >
            {studyStatus(data, t, now)} · {format(parseISO(t.study.start), 'd MMM, HH:mm')}–
            {format(studyEnd(t.study), 'HH:mm')}
          </Text>
          <Icon name="chevron-forward" n={16} color={c.primary} />
        </Tap>
      )}
    </Animated.View>
  );
  if (home || Platform.OS === 'web') return row;
  return (
    <Swipeable
      childrenContainerStyle={{ backgroundColor: c.surface }}
      renderLeftActions={() => <Button variant="secondary" label="Edit" onPress={edit} />}
      renderRightActions={() => <Button variant="danger" label="Delete" onPress={remove} />}
      onSwipeableOpen={(d) => (d === 'left' ? remove() : edit())}
    >
      {row}
    </Swipeable>
  );
}

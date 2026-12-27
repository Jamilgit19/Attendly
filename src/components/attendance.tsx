import { View, Platform } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/state';
import { sp, radius, size, useTheme, subjectColors } from '@/theme';
import type { Slot, Mark, Subject } from '@/domain/types';
import { clock, markFor, setMark } from '@/domain/timetable';
import { summary, type Summary } from '@/domain/attendance';
import {
  Badge,
  Text,
  Tap,
  Icon,
  IconButton,
  SubjectDot,
  Card,
  ProgressBar,
  ProgressRing,
  capitalize,
  flex,
  line,
  middle,
  ListRow,
  useWide,
  useNarrow,
  useStacked,
} from './ui';

export function AttendanceRing({
  result,
  threshold,
  home = false,
}: {
  result: Summary;
  threshold: number;
  home?: boolean;
}) {
  const c = useTheme(),
    wide = useWide(),
    narrow = useNarrow(),
    { percent, status } = result;
  const delta = (percent ?? 0) - threshold;
  const safe = status === 'Safe',
    tone = safe ? c.positive : c.danger;
  return (
    <View
      style={[
        line,
        { gap: wide ? sp.xl : narrow ? sp.md : sp.lg, justifyContent: 'center', flexGrow: 1 },
      ]}
    >
      <ProgressRing
        percent={percent}
        n={wide ? size.ring : narrow ? size.ringMini : size.ringSmall}
        color={status === 'At risk' ? c.danger : c.primary}
      />
      <View style={{ gap: sp.sm, flexShrink: 1, alignItems: 'flex-start' }}>
        <Text kind={wide ? 'section' : 'bodyStrong'}>Overall attendance</Text>
        {!home || percent === null ? (
          <Badge
            label={status}
            tone={percent === null ? 'neutral' : safe ? 'good' : 'bad'}
            icon={percent === null ? undefined : safe ? 'checkmark-circle' : 'alert-circle'}
          />
        ) : (
          <View style={[line, { gap: sp.xs }]}>
            <Icon name={safe ? 'trending-up' : 'trending-down'} color={tone} n={18} />
            <Text color={tone} kind="link" style={{ flexShrink: 1 }}>
              {delta === 0
                ? 'At ' + threshold + '% target'
                : (safe ? '+' : '') + delta + '% ' + (safe ? 'above ' : 'below ') + threshold + '%'}
            </Text>
          </View>
        )}
        {home ? (
          <View style={[line, { gap: sp.xs, marginTop: sp.sm }]}>
            <Text color={c.primary} kind="link" style={{ flexShrink: 1 }}>
              View attendance
            </Text>
            <Icon name="arrow-forward" n={17} color={c.primary} />
          </View>
        ) : (
          <Text kind="label" color={c.muted}>
            {result.present} present · {result.absent} absent
          </Text>
        )}
      </View>
    </View>
  );
}
export function useMark() {
  const { data, now, save, notify } = useApp();
  return async (slot: Slot, date: string, status: Mark) => {
    if (!(await save(setMark(data, slot, date, status, now)))) return false;
    if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (status !== 'unmarked') notify('Marked ' + status + '.', () => void save(data));
    return true;
  };
}
export function MarkBadge({ status }: { status: Mark }) {
  return (
    <Badge
      label={capitalize(status)}
      tone={status === 'present' ? 'good' : status === 'absent' ? 'bad' : 'neutral'}
      icon={
        status === 'present'
          ? 'checkmark'
          : status === 'absent'
            ? 'close'
            : status === 'cancelled'
              ? 'remove'
              : undefined
      }
    />
  );
}
export function ClassRow({
  slot,
  date,
  last,
  edit = false,
}: {
  slot: Slot;
  date: string;
  last?: boolean;
  edit?: boolean;
}) {
  const { data } = useApp(),
    c = useTheme(),
    wide = useWide(),
    tiny = useNarrow(),
    compact = useStacked(),
    mark = useMark();
  const s = data.subjects.find((v) => v.id === slot.subjectId)!;
  const status = markFor(data, slot, date),
    marked = status !== 'unmarked';
  const openEdit = () => router.push({ pathname: '/slot-editor', params: { id: slot.id, date } });
  const openMark = () => router.push({ pathname: '/mark', params: { id: slot.id, date } });
  const range = clock(slot.start) + ' – ' + clock(slot.end);
  const stack = edit ? compact : tiny;
  const buttons = (
    <View style={line}>
      {marked ? (
        <>
          <Tap
            label={'Change ' + s.name + ' status'}
            onPress={openMark}
            style={[middle, { minHeight: size.touch }]}
          >
            <MarkBadge status={status} />
          </Tap>
          <IconButton
            label={'Undo ' + s.name}
            icon="arrow-undo-outline"
            n={18}
            color={c.muted}
            onPress={() => void mark(slot, date, 'unmarked')}
          />
        </>
      ) : (
        (['present', 'absent', 'cancelled'] as const).map((m, i) => (
          <Tap
            key={m}
            label={'Mark ' + s.name + ' ' + m}
            tip={capitalize(m)}
            onPress={() => void mark(slot, date, m)}
            style={[middle, { width: wide ? size.button : size.touch, height: size.touch }]}
          >
            <View
              style={[
                middle,
                {
                  borderRadius: radius.pill,
                  width: size.compact,
                  height: size.compact,
                  backgroundColor: [c.goodSoft, c.badSoft, c.neutral][i],
                },
              ]}
            >
              <Icon
                name={(['checkmark', 'close', 'remove'] as const)[i]}
                color={[c.success, c.danger, c.muted][i]}
                n={21}
              />
            </View>
          </Tap>
        ))
      )}
      {edit && (
        <IconButton
          label={'Edit ' + s.name + ' class'}
          icon="ellipsis-horizontal"
          color={c.muted}
          onPress={openEdit}
        />
      )}
    </View>
  );
  return (
    <ListRow
      last={last}
      style={{
        gap: compact ? sp.sm : sp.md,
        minHeight: wide ? size.bar + sp.sm : undefined,
        flexWrap: stack ? 'wrap' : 'nowrap',
      }}
    >
      <View
        style={{
          width: size.stripe,
          alignSelf: 'stretch',
          borderRadius: radius.pill,
          backgroundColor: subjectColors[s.color],
          opacity: marked ? 0.55 : 1,
        }}
      />
      {edit && wide && (
        <Text kind="bodyStrong" style={{ width: size.ring }}>
          {range}
        </Text>
      )}
      <Tap
        label={s.name + ' ' + range + (slot.room ? ' ' + slot.room : '')}
        onPress={openMark}
        long={openEdit}
        style={[flex, { minWidth: 0, gap: sp.xs, justifyContent: 'center' }]}
      >
        <Text kind={wide ? 'row' : 'bodyStrong'} color={marked ? c.muted : c.text}>
          {s.name}
        </Text>
        <Text kind={wide ? 'detail' : compact ? 'caption' : 'label'} color={c.textMuted}>
          {edit && wide ? slot.room : range + (slot.room ? ' · ' + slot.room : '')}
        </Text>
      </Tap>
      {stack ? (
        <View style={{ width: '100%', alignItems: 'flex-start', paddingLeft: sp.sm }}>{buttons}</View>
      ) : (
        buttons
      )}
    </ListRow>
  );
}
export function SubjectCard({ subject: s }: { subject: Subject }) {
  const { data } = useApp(),
    c = useTheme();
  const narrow = useNarrow();
  const r = summary(data.sessions, s.threshold, s.id);
  return (
    <Tap
      label={s.name + ' attendance details'}
      onPress={() => router.push({ pathname: '/subject/[id]', params: { id: s.id } })}
    >
      <Card style={{ gap: sp.md }}>
        <View style={[line, { gap: sp.md }]}>
          <SubjectDot color={s.color} />
          <View style={flex}>
            <Text kind={narrow ? 'bodyStrong' : 'section'}>{s.name}</Text>
            <Text kind="label" color={c.muted}>
              {[s.code, s.threshold + '% target'].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <Text kind={narrow ? 'section' : 'title'}>{r.percent === null ? '—' : r.percent + '%'}</Text>
          <Icon name="chevron-forward" n={18} color={c.textMuted} />
        </View>
        <ProgressBar value={r.percent ?? 0} color={r.mustAttend ? c.danger : c.success} />
        <Text kind="detail" color={r.mustAttend ? c.danger : c.muted}>
          {r.advice || 'No data yet'}
        </Text>
      </Card>
    </Tap>
  );
}

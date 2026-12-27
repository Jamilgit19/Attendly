import { useState } from 'react';
import { View } from 'react-native';
import { format, parseISO } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useApp } from '@/state';
import { summary } from '@/domain/attendance';
import { forecast } from '@/domain/planner';
import { clock } from '@/domain/timetable';
import { art, radius, size, sp, useTheme } from '@/theme';
import {
  Badge,
  Button,
  Card,
  Chip,
  SubjectDot,
  EmptyState,
  Header,
  Icon,
  ListRow,
  Screen,
  Tap,
  Text,
  flex,
  line,
  middle,
} from '@/components/ui';

const percent = (n: number | null) => (n === null ? '—' : n + '%');

function Trend({ rates, target }: { rates: (number | null)[]; target: number }) {
  const values = rates.filter((n): n is number => n !== null);
  const min = Math.max(0, Math.min(...values, target) - 6),
    max = Math.min(100, Math.max(...values, target) + 6);
  const y = (v: number) => 8 + ((max - v) * 64) / (max - min);
  const x = (i: number) => 6 + (288 * i) / Math.max(1, values.length - 1);
  return (
    <Svg width="100%" height={80} viewBox="0 0 300 80" preserveAspectRatio="none">
      <Line
        x1={0}
        x2={300}
        y1={y(target)}
        y2={y(target)}
        stroke={art.mid}
        strokeWidth={1.5}
        strokeDasharray="5 5"
      />
      <Polyline
        fill="none"
        points={values.map((v, i) => x(i) + ',' + y(v)).join(' ')}
        stroke={art.white}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {values.map((v, i) => (
        <Circle
          key={i}
          cx={x(i)}
          cy={y(v)}
          r={4}
          fill={v < target ? art.sun : art.white}
          stroke={art.ink}
          strokeWidth={1}
        />
      ))}
    </Svg>
  );
}
export default function Forecast() {
  const { data, now } = useApp(),
    c = useTheme();
  const { subject } = useLocalSearchParams<{ subject?: string }>();
  const [id, setId] = useState(subject);
  const [open, setOpen] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);
  const s =
    data.subjects.find((v) => v.id === id) ??
    data.subjects.find((v) => summary(data.sessions, v.threshold, v.id).mustAttend > 0) ??
    data.subjects[0];
  if (!s)
    return (
      <Screen small>
        <Header title="Attendance forecast" back />
        <EmptyState
          title="Add a subject to forecast attendance"
          icon="book-outline"
          action={{ label: 'Add subject', onPress: () => router.push('/subject-editor') }}
        />
      </Screen>
    );
  const { current, projected, steps, best, remaining } = forecast(data, s, now, missed);
  const left = remaining - steps.length;
  const advice = projected.mustAttend
    ? projected.mustAttend > left
      ? 'Your best possible finish with this plan is ' +
        percent(best.percent) +
        '. Check the scheduled classes and your records.'
      : 'After this plan, attend the next ' +
        projected.mustAttend +
        ' ' +
        (projected.mustAttend === 1 ? 'class' : 'classes') +
        ' to reach ' +
        s.threshold +
        '%.'
    : left === 0
      ? 'This plan finishes the semester on target.'
      : projected.canSkip === 0
        ? 'Attend the next class after this plan to stay on target.'
        : 'You could miss ' +
          Math.min(left, projected.canSkip) +
          ' more after this plan and stay on target.';
  return (
    <Screen small>
      <Header title="Attendance forecast" back />
      <Card style={{ gap: sp.md, paddingVertical: sp.sm }}>
        <Tap
          label="Choose subject"
          onPress={() => setOpen(!open)}
          style={[line, { minHeight: size.touch, gap: sp.md }]}
        >
          <SubjectDot color={s.color} />
          <Text kind="row" style={flex}>
            {s.name}
          </Text>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} color={c.primary} />
        </Tap>
        {open && (
          <View style={[line, { flexWrap: 'wrap', gap: sp.sm }]}>
            {data.subjects.map((v) => (
              <Chip
                key={v.id}
                label={v.name}
                color={v.color}
                selected={s.id === v.id}
                onPress={() => {
                  setOpen(false);
                  setId(v.id);
                  setMissed([]);
                }}
              />
            ))}
          </View>
        )}
      </Card>
      {!steps.length ? (
        <Card>
          <EmptyState
            icon="calendar-outline"
            title="No upcoming unmarked classes"
            body="Add a weekly class or check your semester dates."
            action={{
              label: 'Add class',
              onPress: () => router.push({ pathname: '/slot-editor', params: { subject: s.id } }),
            }}
          />
        </Card>
      ) : (
        <>
          <Card style={{ backgroundColor: art.blue, borderColor: art.blue, gap: sp.sm }}>
            <Text color={art.bright} kind="overline">
              IF YOU FOLLOW THIS PLAN
            </Text>
            <View style={[line, { gap: sp.md, flexWrap: 'wrap' }]}>
              <Text kind="title" color={art.bright}>
                {percent(current.percent)}
              </Text>
              <Icon name="arrow-forward" color={art.white} />
              <Text kind="display" color={art.white}>
                {percent(projected.percent)}
              </Text>
              <Badge label={projected.status} tone={projected.mustAttend ? 'bad' : 'good'} />
            </View>
            <Trend
              rates={[current.percent, ...steps.map((t) => t.result.percent)]}
              target={s.threshold}
            />
            <View style={[line, { gap: sp.md, justifyContent: 'space-between', flexWrap: 'wrap' }]}>
              <Text kind="label" color={art.white}>
                {current.percent === null ? 'First class' : 'Now'} → After {steps.length}
              </Text>
              <Text kind="label" color={art.white}>
                - - - {s.threshold}% target
              </Text>
            </View>
          </Card>
          <View accessibilityLiveRegion="polite">
            <Text kind="bodyStrong">{advice}</Text>
          </View>
          <Card style={{ gap: sp.xs }}>
            <View style={[line, { gap: sp.sm, flexWrap: 'wrap' }]}>
              <Text kind="section" style={flex}>
                Next {steps.length} {steps.length === 1 ? 'class' : 'classes'}
              </Text>
              <Button
                label="Reset"
                variant="text"
                compact
                disabled={!missed.length}
                onPress={() => setMissed([])}
              />
            </View>
            <Text kind="label" color={c.muted}>
              Try missing a class. Your attendance records stay unchanged.
            </Text>
            {steps.map(({ key, date, start, skip, result }, i) => (
              <ListRow key={key} last={i === steps.length - 1} style={{ flexWrap: 'wrap', gap: sp.sm }}>
                <View style={{ flexGrow: 1 }}>
                  <Text kind="bodyStrong">{format(parseISO(date), 'EEE, d MMM')}</Text>
                  <Text kind="label" color={c.muted}>
                    {clock(start)} · {percent(result.percent)}
                  </Text>
                </View>
                <View style={[line, { gap: sp.xs }]}>
                  {['Attend', 'Miss'].map((label, k) => {
                    const active = skip === (k === 1);
                    return (
                      <Tap
                        key={label}
                        label={label + ' ' + format(parseISO(date), 'd MMM') + ' at ' + clock(start)}
                        selected={active}
                        onPress={() =>
                          setMissed((old) =>
                            k === 1
                              ? [...old.filter((m) => m !== key), key]
                              : old.filter((m) => m !== key),
                          )
                        }
                        style={[
                          middle,
                          {
                            minHeight: size.touch,
                            paddingHorizontal: sp.md,
                            borderRadius: radius.input,
                            backgroundColor: active ? (skip ? c.badSoft : c.goodSoft) : c.neutral,
                          },
                        ]}
                      >
                        <Text kind="link" color={active ? (skip ? c.danger : c.positive) : c.muted}>
                          {label}
                        </Text>
                      </Tap>
                    );
                  })}
                </View>
              </ListRow>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}

import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { addDays, format, parseISO } from 'date-fns';
import { useApp } from '@/state';
import { summary } from '@/domain/attendance';
import { classes, dayKey, clock, markFor } from '@/domain/timetable';
import { size, sp, useTheme } from '@/theme';
import {
  Badge,
  Header,
  Screen,
  IconButton,
  Button,
  Card,
  Text,
  Tap,
  EmptyState,
  SubjectDot,
  ProgressRing,
  line,
  useNarrow,
  flex,
} from '@/components/ui';
import { MarkBadge } from '@/components/attendance';

export default function SubjectDetail() {
  const { id } = useLocalSearchParams<{ id: string }>(),
    { data, now } = useApp(),
    c = useTheme(),
    narrow = useNarrow();
  const [all, toggle] = useState(false);
  const s = data.subjects.find((s) => s.id === id),
    term = data.semester;
  if (!s || !term)
    return (
      <Screen>
        <Header title="Subject unavailable" back />
      </Screen>
    );
  const result = summary(data.sessions, s.threshold, s.id);
  const today = dayKey(now),
    current = now.getHours() * 60 + now.getMinutes();
  const past: React.ReactElement[] = [],
    future: React.ReactElement[] = [];
  let month = '';
  for (let d = parseISO(term.end); dayKey(d) >= term.start; d = addDays(d, -1)) {
    const date = dayKey(d);
    for (const slot of classes(data, date)
      .filter((v) => v.subjectId === s.id)
      .reverse()) {
      const row = (
        <Tap
          key={date + slot.id}
          label={'Change attendance ' + date + ' ' + clock(slot.start)}
          onPress={() => router.push({ pathname: '/mark', params: { id: slot.id, date } })}
          style={[
            line,
            { gap: sp.sm, paddingVertical: sp.md, borderBottomWidth: 1, borderColor: c.line },
          ]}
        >
          <View style={flex}>
            <Text kind="bodyStrong">{format(d, 'EEE, d MMM')}</Text>
            <Text kind="label" color={c.muted}>
              {clock(slot.start)} – {clock(slot.end)} {slot.room}
            </Text>
          </View>
          <MarkBadge status={markFor(data, slot, date)} />
        </Tap>
      );
      if (date > today || (date === today && slot.start > current)) future.unshift(row);
      else {
        const label = format(d, 'MMMM yyyy');
        if (month !== label) {
          month = label;
          past.push(
            <Text key={label} heading kind="section" style={{ marginTop: sp.lg }}>
              {label}
            </Text>,
          );
        }
        past.push(row);
      }
    }
  }
  return (
    <Screen small>
      <Header title={s.name} back>
        <IconButton
          label="Edit subject"
          icon="pencil-outline"
          bg={c.primarySoft}
          color={c.primary}
          onPress={() => router.push({ pathname: '/subject-editor', params: { id } })}
        />
      </Header>
      <Card style={{ gap: sp.lg }}>
        <View style={[line, { gap: sp.side }]}>
          <ProgressRing
            n={narrow ? size.ringMini : size.ringSmall}
            percent={result.percent}
            color={result.mustAttend ? c.danger : c.primary}
          />
          <View style={[flex, { gap: sp.sm, alignItems: 'flex-start' }]}>
            <View style={[line, { gap: sp.sm }]}>
              <SubjectDot color={s.color} />
              <Text kind="label" style={flex}>
                {[s.code, s.threshold + '% target'].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <Badge
              label={result.status}
              tone={result.percent === null ? 'neutral' : result.mustAttend ? 'bad' : 'good'}
            />
          </View>
        </View>
        <Button
          compact
          variant="secondary"
          icon="trending-up"
          label="Attendance forecast"
          onPress={() => router.push({ pathname: '/forecast', params: { subject: s.id } })}
        />
        {result.advice && <Text kind="section">{result.advice}</Text>}
        <Text color={c.muted}>
          {result.total
            ? 'You attended ' + result.present + ' of ' + result.total + ' marked classes. '
            : ''}
          Only present and absent classes count toward your target.
        </Text>
      </Card>
      {future.length > 0 && (
        <Card>
          <Text heading kind="section">
            Upcoming
          </Text>
          {all ? future : future.slice(0, 3)}
          {future.length > 3 && (
            <Button
              variant="text"
              label={all ? 'Show less' : 'Show all upcoming'}
              onPress={() => toggle(!all)}
            />
          )}
        </Card>
      )}
      {past.length > 0 && (
        <Card>
          <Text heading kind="title">
            Session history
          </Text>
          {past}
        </Card>
      )}
      {!past.length && !future.length && (
        <EmptyState
          icon="calendar-outline"
          title="No classes scheduled"
          action={{
            label: 'Add class',
            onPress: () => router.push({ pathname: '/slot-editor', params: { subject: id } }),
          }}
        />
      )}
    </Screen>
  );
}

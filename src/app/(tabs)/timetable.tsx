import { useState } from 'react';
import { View } from 'react-native';
import { addDays, startOfISOWeek, format, parseISO } from 'date-fns';
import { router } from 'expo-router';
import { useApp } from '@/state';
import { dayKey, within, classes } from '@/domain/timetable';
import { weekdays } from '@/domain/types';
import { art, radius, sp, useTheme } from '@/theme';
import {
  Header,
  Screen,
  IconButton,
  Button,
  Card,
  Tap,
  Text,
  EmptyState,
  flex,
  line,
  middle,
  useWide,
} from '@/components/ui';
import { ClassRow } from '@/components/attendance';

export default function Timetable() {
  const { data, now } = useApp(),
    c = useTheme(),
    wide = useWide();
  const term = data.semester!;
  const today = dayKey(now);
  const [selected, select] = useState<string | null>(null);
  const date = selected ?? (today < term.start ? term.start : today > term.end ? term.end : today);
  const d = parseISO(date),
    week = startOfISOWeek(d);
  const slots = classes(data, date);
  const add = () => router.push({ pathname: '/slot-editor', params: { date } });
  return (
    <View style={flex}>
      <Screen>
        <Header title="Timetable">
          {wide ? (
            <>
              <Button
                label="Add subject"
                icon="add"
                variant="secondary"
                onPress={() => router.push('/subject-editor')}
              />
              <Button label="Add class" icon="add" onPress={add} />
            </>
          ) : (
            <>
              <IconButton
                icon="book-outline"
                label="Add subject"
                onPress={() => router.push('/subject-editor')}
              />
              <IconButton label="Add class" icon="add" bg={c.primary} color={c.surface} onPress={add} />
            </>
          )}
        </Header>
        <Card pad={false} style={{ padding: wide ? sp.xl : sp.sm, gap: sp.md }}>
          <View style={line}>
            <IconButton
              icon="chevron-back"
              label="Previous week"
              onPress={() => select(dayKey(addDays(d, -7)))}
            />
            <Text kind="section" style={[flex, { textAlign: 'center' }]}>
              {format(d, 'MMMM yyyy')}
            </Text>
            <IconButton
              icon="chevron-forward"
              label="Next week"
              onPress={() => select(dayKey(addDays(d, 7)))}
            />
          </View>
          <View style={[line, { gap: sp.xs }]}>
            {weekdays.map((name, i) => {
              const item = addDays(week, i),
                key = dayKey(item),
                active = key === date,
                valid = within(key, term);
              return (
                <Tap
                  key={key}
                  label={format(item, 'EEEE, d MMMM')}
                  selected={active}
                  onPress={() => select(key)}
                  style={[
                    middle,
                    flex,
                    {
                      gap: sp.xs,
                      paddingVertical: sp.md,
                      borderRadius: radius.card,
                      backgroundColor: active ? art.blue : undefined,
                    },
                  ]}
                >
                  <Text color={active ? art.white : c.textMuted} kind="label">
                    {wide ? name : name[0]}
                  </Text>
                  <Text
                    color={active ? art.white : valid ? c.text : c.textMuted}
                    kind="row"
                    style={{ opacity: valid ? 1 : 0.55 }}
                  >
                    {format(item, 'd')}
                  </Text>
                  <View
                    style={{
                      width: sp.xs,
                      height: sp.xs,
                      borderRadius: radius.pill,
                      backgroundColor: key === today ? (active ? art.white : c.primary) : undefined,
                    }}
                  />
                </Tap>
              );
            })}
          </View>
        </Card>
        <View style={[line, { justifyContent: 'space-between' }]}>
          <Text kind="section" style={flex}>
            {format(d, 'EEEE, d MMM')}
          </Text>
          <Button label="Today" variant="text" compact onPress={() => select(today)} />
        </View>
        <Card style={{ paddingVertical: sp.xs }}>
          {slots.length ? (
            slots.map((s, i) => (
              <ClassRow key={s.id} slot={s} date={date} edit last={i === slots.length - 1} />
            ))
          ) : (
            <EmptyState
              icon="calendar-outline"
              title={within(date, term) ? 'No classes on ' + format(d, 'EEEE') : 'Outside your semester'}
              action={
                within(date, term)
                  ? { label: 'Add class', onPress: add }
                  : { label: 'Semester settings', onPress: () => router.push('/settings') }
              }
            />
          )}
        </Card>
      </Screen>
    </View>
  );
}

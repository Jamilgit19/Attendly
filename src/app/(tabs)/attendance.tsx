import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '@/state';
import { summary } from '@/domain/attendance';
import { sp, useTheme } from '@/theme';
import {
  Header,
  Screen,
  IconButton,
  Button,
  Card,
  Chip,
  EmptyState,
  flex,
  line,
  useWide,
} from '@/components/ui';
import { AttendanceRing, SubjectCard } from '@/components/attendance';

export default function Attendance() {
  const { data } = useApp(),
    c = useTheme(),
    wide = useWide();
  const [id, set] = useState('');
  const key = data.subjects.some((s) => s.id === id) ? id : '';
  const overall = summary(data.sessions, data.settings.threshold);
  const add = () => router.push('/subject-editor');
  return (
    <View style={flex}>
      <Screen>
        <Header title="Attendance">
          <IconButton
            icon="bar-chart-outline"
            label="Stats"
            color={c.primary}
            bg={c.primarySoft}
            onPress={() => router.push('/stats')}
          />
          {wide ? (
            <Button icon="add" label="Add subject" onPress={add} />
          ) : (
            <IconButton icon="add" label="Add subject" bg={c.primary} color={c.surface} onPress={add} />
          )}
        </Header>
        <Card style={{ gap: sp.lg }}>
          <AttendanceRing result={overall} threshold={data.settings.threshold} />
          {!!data.subjects.length && (
            <Button
              label="Attendance forecast"
              icon="trending-up"
              compact
              variant="secondary"
              onPress={() => router.push({ pathname: '/forecast', params: key ? { subject: key } : {} })}
            />
          )}
        </Card>
        {data.subjects.length ? (
          <>
            <View style={[line, { gap: sp.sm, flexWrap: 'wrap' }]}>
              <Chip label="All subjects" selected={!key} onPress={() => set('')} />
              {data.subjects.map((s) => (
                <Chip
                  label={s.name}
                  color={s.color}
                  key={s.id}
                  selected={key === s.id}
                  onPress={() => set(s.id)}
                />
              ))}
            </View>
            <View
              style={{
                flexDirection: wide ? 'row' : 'column',
                flexWrap: 'wrap',
                rowGap: sp.lg,
                justifyContent: 'space-between',
              }}
            >
              {data.subjects
                .filter((s) => !key || s.id === key)
                .map((s) => (
                  <View style={{ width: wide ? '49%' : '100%' }} key={s.id}>
                    <SubjectCard subject={s} />
                  </View>
                ))}
            </View>
          </>
        ) : (
          <Card>
            <EmptyState
              icon="book-outline"
              title="No subjects yet"
              body="Add a subject to track its attendance."
              action={{ label: 'Add subject', onPress: add }}
            />
          </Card>
        )}
      </Screen>
    </View>
  );
}

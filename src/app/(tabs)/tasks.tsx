import { useState } from 'react';
import { View, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useApp } from '@/state';
import { groupTasks } from '@/domain/tasks';
import type { Task } from '@/domain/types';
import { size, sp, useTheme, radius } from '@/theme';
import {
  Header,
  Button,
  Text,
  SegmentedControl,
  EmptyState,
  IconButton,
  usePadding,
  flex,
  useWide,
} from '@/components/ui';
import { TaskRow } from '@/components/task-row';

export default function Tasks() {
  const { data, save, now, confirm } = useApp(),
    c = useTheme(),
    wide = useWide();
  const [filter, choose] = useState<'Open' | 'Done'>('Open');
  const done = filter === 'Done';
  const groups = groupTasks(data.tasks, done, now);
  const rows: (string | Task)[] = groups.flatMap(([group, tasks]) => [group, ...tasks]);
  const add = () => router.push('/task-editor');
  const clear = () =>
    confirm({
      title: 'Clear completed tasks?',
      body: 'All completed tasks will be deleted.',
      action: 'Clear done',
      run: () => void save({ ...data, tasks: data.tasks.filter((t) => !t.doneAt) }),
    });
  const pad = usePadding();
  return (
    <View style={{ backgroundColor: c.bg, flex: 1 }}>
      <View
        style={{
          maxWidth: size.max + 2 * pad,
          paddingHorizontal: pad,
          width: '100%',
          flex: 1,
          alignSelf: 'center',
          paddingTop: pad,
          gap: sp.lg,
        }}
      >
        <Header title="Tasks">
          {done && rows.length > 0 && (
            <Button compact variant="text" label="Clear done" onPress={clear} />
          )}
          {wide ? (
            <Button icon="add" label="Add task" onPress={add} />
          ) : (
            <IconButton icon="add" label="Add task" bg={c.primary} color={c.surface} onPress={add} />
          )}
        </Header>
        <View style={{ maxWidth: size.editor }}>
          <SegmentedControl options={['Open', 'Done'] as const} value={filter} onChange={choose} />
        </View>
        {!rows.length ? (
          <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
            <EmptyState
              icon="checkbox-outline"
              title={done ? 'Nothing completed yet.' : 'No tasks yet.'}
              body={done ? undefined : 'Add your first deadline.'}
              action={done ? undefined : { label: 'Add task', onPress: add }}
            />
          </ScrollView>
        ) : (
          <View style={flex}>
            <FlashList
              ListHeaderComponent={
                done ? null : (
                  <Button
                    label="Plan study time"
                    icon="time-outline"
                    variant="secondary"
                    compact
                    onPress={() => router.push('/study')}
                  />
                )
              }
              data={rows}
              contentContainerStyle={{ paddingBottom: size.ring }}
              stickyHeaderIndices={rows
                .map((v, i) => (typeof v === 'string' ? i : -1))
                .filter((i) => i >= 0)}
              keyExtractor={(v) => (typeof v === 'string' ? v : v.id)}
              getItemType={(v) => typeof v}
              renderItem={({ item, index }) => {
                if (typeof item === 'string')
                  return (
                    <View style={{ paddingVertical: sp.md, backgroundColor: c.bg }}>
                      <Text kind="section" heading color={item === 'Overdue' ? c.danger : c.text}>
                        {item}
                      </Text>
                    </View>
                  );
                const first = typeof rows[index - 1] === 'string',
                  last = typeof rows[index + 1] !== 'object';
                return (
                  <View
                    style={{
                      backgroundColor: c.surface,
                      paddingHorizontal: sp.lg,
                      borderColor: c.border,
                      borderWidth: 1,
                      borderTopWidth: first ? 1 : 0,
                      borderBottomWidth: last ? 1 : 0,
                      borderTopLeftRadius: first ? radius.card : 0,
                      borderTopRightRadius: first ? radius.card : 0,
                      borderBottomLeftRadius: last ? radius.card : 0,
                      borderBottomRightRadius: last ? radius.card : 0,
                    }}
                  >
                    <TaskRow task={item} last={last} />
                  </View>
                );
              }}
            />
          </View>
        )}
      </View>
    </View>
  );
}

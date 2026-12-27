import { useState } from 'react';
import { Platform, View, Switch, Linking } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { z } from 'zod';
import { useApp } from '@/state';
import { priorities, type Task } from '@/domain/types';
import { minutes, dayKey } from '@/domain/timetable';
import { newRow, upsert } from '@/data/repositories';
import { taskSchema } from '@/domain/backup';
import { sp } from '@/theme';
import {
  Sheet,
  TextInput,
  TimePickerField,
  DatePickerField,
  Button,
  Text,
  SegmentedControl,
  line,
  goBack,
  flex,
} from '@/components/ui';
import { Subjects } from '@/components/fields';

export default function TaskEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>(),
    { data, save, now, confirm, ask, permissions, notify } = useApp();
  const old = data.tasks.find((t) => t.id === id);
  const [subjectId, setSubject] = useState<string | null>(old?.subjectId ?? null),
    [title, setTitle] = useState(old?.title ?? ''),
    [notes, setNotes] = useState(old?.notes ?? '');
  const [date, setDate] = useState(old?.dueAt.slice(0, 10) ?? dayKey(now)),
    [time, setTime] = useState(old?.dueAt.slice(11, 16) ?? '23:59');
  const [priority, setPriority] = useState<Task['priority']>(old?.priority ?? 'medium'),
    [remind, setRemind] = useState(old?.remind ?? true),
    [show, setShow] = useState(false);
  const denied = permissions === 'denied';
  async function submit() {
    setShow(true);
    const task = taskSchema.safeParse({
      ...(old ?? newRow()),
      subjectId,
      title,
      notes,
      priority,
      dueAt: date + 'T' + time + ':00',
      doneAt: old?.doneAt ?? null,
      remind,
    });
    if (!task.success) return;
    if (Platform.OS !== 'web' && data.settings.remind && remind && permissions !== 'granted') {
      if (denied || !(await ask())) {
        task.data.remind = false;
        notify('Reminder off. Allow notifications in Settings.');
      }
    }
    if (await save({ ...data, tasks: upsert(data.tasks, task.data) })) goBack();
  }
  return (
    <Sheet title={old ? 'Edit task' : 'Add task'}>
      <TextInput
        label="Task title"
        value={title}
        onChange={setTitle}
        placeholder="Submit lab report"
        error={show && !title.trim() ? 'Enter a task title.' : undefined}
      />
      <Subjects value={subjectId} optional onChange={setSubject} />
      <DatePickerField
        label="Due date"
        value={date}
        onChange={setDate}
        error={
          show && !z.iso.date().safeParse(date).success ? 'Use a valid date (YYYY-MM-DD).' : undefined
        }
      />
      <TimePickerField
        label="Due time"
        value={time}
        onChange={setTime}
        error={show && minutes(time) < 0 ? 'Use HH:MM' : undefined}
      />
      <View style={{ gap: sp.sm }}>
        <Text kind="link">Priority</Text>
        <SegmentedControl options={priorities} value={priority} onChange={setPriority} />
      </View>
      {Platform.OS !== 'web' &&
        (denied ? (
          <Button
            label="Allow notifications in settings"
            variant="secondary"
            onPress={() => void Linking.openSettings()}
          />
        ) : (
          <View style={line}>
            <Text style={flex}>
              {data.settings.remind
                ? 'Remind me at the due time'
                : 'Task reminders disabled in Settings'}
            </Text>
            <Switch
              accessibilityLabel="Remind me"
              disabled={!data.settings.remind}
              value={remind && data.settings.remind}
              onValueChange={setRemind}
            />
          </View>
        ))}
      <TextInput multi label="Notes (optional)" value={notes} onChange={setNotes} max={5000} />
      <Button label="Save task" onPress={submit} />
      {old && (
        <Button
          label="Delete task"
          variant="danger"
          onPress={() =>
            confirm({
              title: 'Delete task?',
              body: old.title,
              action: 'Delete task',
              run: async () => {
                if (await save({ ...data, tasks: data.tasks.filter((t) => t.id !== id) })) goBack();
              },
            })
          }
        />
      )}
    </Sheet>
  );
}

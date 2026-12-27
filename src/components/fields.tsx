import { useState } from 'react';
import { View } from 'react-native';
import { addMonths } from 'date-fns';
import { router } from 'expo-router';
import { useApp } from '@/state';
import { termSchema } from '@/domain/backup';
import { dayKey } from '@/domain/timetable';
import { newRow } from '@/data/repositories';
import type { Snapshot } from '@/domain/types';
import { sp, useTheme } from '@/theme';
import { Button, Chip, Text, TextInput, DatePickerField, Stepper, line } from './ui';

export function Subjects({
  value,
  onChange,
  optional = false,
}: {
  value: string | null;
  onChange: (s: string | null) => void;
  optional?: boolean;
}) {
  const { data } = useApp(),
    c = useTheme();
  return (
    <View style={{ gap: sp.sm }}>
      <Text kind="link">{optional ? 'Subject (optional)' : 'Subject'}</Text>
      <View style={[line, { flexWrap: 'wrap', gap: sp.sm }]}>
        {optional && <Chip label="None" onPress={() => onChange(null)} selected={!value} />}
        {data.subjects.map((s) => (
          <Chip
            key={s.id}
            label={s.name}
            selected={value === s.id}
            color={s.color}
            onPress={() => onChange(s.id)}
          />
        ))}
        <Button
          label="Add subject"
          variant="text"
          icon="add"
          compact
          onPress={() => router.push('/subject-editor')}
        />
      </View>
      {!optional && !data.subjects.length && (
        <Text kind="label" color={c.muted}>
          Add a subject before scheduling a class.
        </Text>
      )}
    </View>
  );
}

export function SemesterForm() {
  const { data, save, now, notify, confirm } = useApp();
  const sem = data.semester,
    settings = data.settings;
  const [name, setName] = useState(sem?.name ?? ''),
    [student, setStudent] = useState(settings.student);
  const [start, setStart] = useState(sem?.start ?? dayKey(now)),
    [end, setEnd] = useState(sem?.end ?? dayKey(addMonths(now, 4)));
  const [threshold, setThreshold] = useState(settings.threshold),
    [errors, setErrors] = useState<Record<string, string>>({});
  async function submit() {
    const result = termSchema.safeParse({ ...(sem ?? newRow()), name, start, end });
    if (!result.success) {
      const fields: Record<string, string> = {};
      for (const issue of result.error.issues) fields[String(issue.path[0])] = issue.message;
      setErrors(fields);
      return;
    }
    setErrors({});
    const sessions = data.sessions.filter((m) => m.date >= start && m.date <= end);
    const updated: Snapshot = {
      ...data,
      semester: result.data,
      settings: { ...settings, student: student.trim(), threshold },
      sessions,
    };
    async function commit() {
      if ((await save(updated)) && sem) notify('Semester saved.');
    }
    if (sessions.length !== data.sessions.length)
      confirm({
        title: 'Change semester dates?',
        body:
          'This removes ' +
          (data.sessions.length - sessions.length) +
          ' attendance records outside the new dates.',
        action: 'Change dates',
        run: commit,
      });
    else await commit();
  }
  return (
    <View style={{ gap: sp.lg }}>
      <TextInput
        label="Semester name"
        value={name}
        onChange={setName}
        error={errors.name}
        placeholder="Fall 2026"
      />
      <TextInput
        label="Your name (optional)"
        value={student}
        onChange={setStudent}
        max={60}
        placeholder="First name"
      />
      <DatePickerField label="Start date" value={start} onChange={setStart} error={errors.start} />
      <DatePickerField label="End date" value={end} onChange={setEnd} error={errors.end} />
      <Stepper label="Default threshold" value={threshold} onChange={setThreshold} />
      <Button label={sem ? 'Save semester' : 'Create semester'} onPress={submit} />
    </View>
  );
}

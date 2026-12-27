import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useApp } from '@/state';
import { colors, type Subject } from '@/domain/types';
import { newRow, upsert, withoutSubject } from '@/data/repositories';
import { subjectSchema } from '@/domain/backup';
import { subjectColors, art, size, radius } from '@/theme';
import {
  Sheet,
  TextInput,
  Button,
  Stepper,
  Text,
  Icon,
  Tap,
  line,
  middle,
  goBack,
  capitalize,
} from '@/components/ui';

export default function SubjectEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>(),
    { data, save, confirm } = useApp();
  const old = data.subjects.find((s) => s.id === id);
  const [name, setName] = useState(old?.name ?? ''),
    [code, setCode] = useState(old?.code ?? ''),
    [error, setError] = useState('');
  const [color, setColor] = useState<Subject['color']>(old?.color ?? colors[data.subjects.length % 6]),
    [threshold, setThreshold] = useState(old?.threshold ?? data.settings.threshold);
  async function submit() {
    const result = subjectSchema.safeParse({
      ...(old ?? newRow()),
      name,
      code: code.trim(),
      color,
      threshold,
    });
    if (!result.success) {
      setError('Enter a subject name.');
      return;
    }
    if (await save({ ...data, subjects: upsert(data.subjects, result.data) })) goBack();
  }
  return (
    <Sheet title={old ? 'Edit subject' : 'Add subject'}>
      <TextInput
        label="Subject name"
        value={name}
        placeholder="Data Structures"
        onChange={setName}
        error={error}
      />
      <TextInput label="Code (optional)" max={30} value={code} placeholder="CS 201" onChange={setCode} />
      <Text kind="link">Subject color</Text>
      <View style={[line, { flexWrap: 'wrap', justifyContent: 'space-between' }]}>
        {colors.map((k) => (
          <Tap
            key={k}
            selected={k === color}
            label={capitalize(k)}
            onPress={() => setColor(k)}
            style={[middle, { height: size.touch, width: size.touch }]}
          >
            <View
              style={[
                middle,
                {
                  width: size.compact,
                  height: size.compact,
                  borderRadius: radius.pill,
                  backgroundColor: subjectColors[k],
                },
              ]}
            >
              {k === color && <Icon name="checkmark" color={art.white} />}
            </View>
          </Tap>
        ))}
      </View>
      <Stepper value={threshold} onChange={setThreshold} />
      <Button label="Save subject" onPress={submit} />
      {old && (
        <Button
          label="Delete subject"
          variant="danger"
          onPress={() =>
            confirm({
              title: 'Delete ' + old.name + '?',
              body: 'All classes, attendance records and tasks linked to this subject will be deleted.',
              action: 'Delete subject',
              run: async () => {
                if (await save(withoutSubject(data, old.id))) router.dismissTo('/attendance');
              },
            })
          }
        />
      )}
    </Sheet>
  );
}

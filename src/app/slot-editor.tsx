import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { getISODay, parseISO } from 'date-fns';
import { useApp } from '@/state';
import { weekdays } from '@/domain/types';
import { clock, minutes, overlaps } from '@/domain/timetable';
import { newRow, upsert } from '@/data/repositories';
import { slotSchema } from '@/domain/backup';
import { sp, radius, size, useTheme } from '@/theme';
import {
  Sheet,
  TextInput,
  TimePickerField,
  Button,
  Text,
  Tap,
  line,
  middle,
  goBack,
  useNarrow,
  ErrorText,
  flex,
} from '@/components/ui';
import { Subjects } from '@/components/fields';

export default function SlotEditor() {
  const { id, date, subject } = useLocalSearchParams<{ id?: string; date?: string; subject?: string }>(),
    { data, save, now, confirm } = useApp(),
    c = useTheme(),
    narrow = useNarrow();
  const old = data.slots.find((s) => s.id === id);
  const [picked, setPicked] = useState<string | null>(old?.subjectId ?? subject ?? null);
  const subjectId = picked ?? data.subjects[0]?.id ?? '';
  const [weekday, setDay] = useState(old?.weekday ?? getISODay(date ? parseISO(date) : now));
  const [start, setStart] = useState(clock(old?.start ?? 540)),
    [end, setEnd] = useState(clock(old?.end ?? 630)),
    [room, setRoom] = useState(old?.room ?? '');
  const [show, setShow] = useState(false);
  const slot = {
    ...(old ?? newRow()),
    subjectId,
    weekday,
    start: minutes(start),
    end: minutes(end),
    room: room.trim(),
  };
  const parsed = slotSchema.safeParse(slot);
  const collision = parsed.success
    ? data.slots.find((s) => s.id !== id && overlaps(s, slot))
    : undefined;
  const warning = collision
    ? 'Overlaps with ' +
      data.subjects.find((s) => s.id === collision.subjectId)?.name +
      ' (' +
      clock(collision.start) +
      ' – ' +
      clock(collision.end) +
      '). Choose another time.'
    : undefined;
  const sessions = data.sessions.filter((m) => m.slotId !== id);
  async function submit() {
    setShow(true);
    if (!parsed.success || collision) return;
    const changed = old && (old.weekday !== weekday || old.subjectId !== subjectId);
    async function commit() {
      if (
        await save({
          ...data,
          slots: upsert(data.slots, slot),
          sessions: changed ? sessions : data.sessions,
        })
      )
        goBack();
    }
    if (changed && sessions.length < data.sessions.length)
      confirm({
        title: 'Move this class?',
        body: 'Changing the weekday or subject clears attendance for this weekly class.',
        action: 'Move class',
        run: commit,
      });
    else await commit();
  }
  return (
    <Sheet title={old ? 'Edit class' : 'Add class'}>
      <Subjects value={subjectId} onChange={setPicked} />
      <ErrorText message={show && !subjectId ? 'Choose a subject.' : undefined} />
      <View style={{ gap: sp.sm }}>
        <Text kind="link">Repeats every week</Text>
        <View style={line}>
          {weekdays.map((day, i) => (
            <Tap
              key={day}
              label={day}
              selected={weekday === i + 1}
              onPress={() => setDay(i + 1)}
              style={[
                middle,
                flex,
                {
                  backgroundColor: weekday === i + 1 ? c.primarySoft : undefined,
                  borderRadius: radius.input,
                  minHeight: size.touch,
                },
              ]}
            >
              <Text kind="label" color={weekday === i + 1 ? c.primary : c.muted}>
                {narrow ? day[0] : day}
              </Text>
            </Tap>
          ))}
        </View>
      </View>
      <View style={[!narrow && line, { gap: sp.md, alignItems: narrow ? 'stretch' : 'flex-start' }]}>
        <View style={!narrow && flex}>
          <TimePickerField
            label="Start time"
            value={start}
            onChange={setStart}
            error={show && slot.start < 0 ? 'Use HH:MM' : undefined}
          />
        </View>
        <View style={!narrow && flex}>
          <TimePickerField
            label="End time"
            value={end}
            onChange={setEnd}
            error={
              !show
                ? undefined
                : slot.end < 0
                  ? 'Use HH:MM'
                  : slot.end <= slot.start
                    ? 'Choose a later time.'
                    : undefined
            }
          />
        </View>
      </View>
      <ErrorText message={warning} />
      <TextInput
        label="Room (optional)"
        value={room}
        onChange={setRoom}
        placeholder="Room 204"
        max={80}
      />
      <Button label="Save class" disabled={!!collision} onPress={submit} />
      {old && (
        <Button
          label="Delete class"
          variant="danger"
          onPress={() =>
            confirm({
              title: 'Delete this weekly class?',
              body: 'Its weekly slot and attendance history will be removed.',
              action: 'Delete class',
              run: async () => {
                if (await save({ ...data, slots: data.slots.filter((s) => s.id !== id), sessions }))
                  goBack();
              },
            })
          }
        />
      )}
    </Sheet>
  );
}

import { format, parseISO } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '@/state';
import { marks } from '@/domain/types';
import { clock, markFor } from '@/domain/timetable';
import { Sheet, Button, Text, capitalize, goBack } from '@/components/ui';
import { useMark } from '@/components/attendance';

export default function MarkSheet() {
  const { id, date } = useLocalSearchParams<{ id: string; date: string }>(),
    { data } = useApp(),
    mark = useMark();
  const s = data.slots.find((v) => v.id === id);
  if (!s || !date) return <Sheet title="Class unavailable" />;
  const status = markFor(data, s, date);
  return (
    <Sheet title={data.subjects.find((v) => v.id === s.subjectId)!.name}>
      <Text>
        {format(parseISO(date), 'EEE, d MMM')} · {clock(s.start)} – {clock(s.end)} {s.room}
      </Text>
      {marks.map(
        (m) =>
          (m !== 'unmarked' || status !== m) && (
            <Button
              key={m}
              label={m === 'unmarked' ? 'Undo mark' : capitalize(m)}
              variant={status === m ? 'primary' : 'secondary'}
              onPress={async () => {
                if (await mark(s, date, m)) goBack();
              }}
            />
          ),
      )}
      <Button
        variant="text"
        label="Edit weekly class"
        onPress={() => router.replace({ pathname: '/slot-editor', params: { id, date } })}
      />
    </Sheet>
  );
}

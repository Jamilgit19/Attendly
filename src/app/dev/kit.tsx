import { useState } from 'react';
import { View } from 'react-native';
import { useApp } from '@/state';
import { dark, light, Palette, sp } from '@/theme';
import {
  Header,
  Screen,
  Card,
  Chip,
  Text,
  Button,
  IconButton,
  ProgressBar,
  ProgressRing,
  EmptyState,
  SubjectDot,
  Badge,
  SegmentedControl,
  TextInput,
  DatePickerField,
  TimePickerField,
  Sheet,
  FAB,
  Skeleton,
  ListRow,
  line,
} from '@/components/ui';

export default function Kit() {
  const { confirm, notify } = useApp(),
    [sheet, show] = useState(false),
    [text, change] = useState('');
  const [choice, set] = useState('One');
  const tap = () => notify('Example saved.', () => notify('Undone.'));
  return (
    <View style={{ flex: 1 }}>
      <Screen small>
        <Header title="Component kit" back />
        {[light, dark].map((c) => (
          <Palette.Provider key={c.bg} value={c}>
            <Card style={{ gap: sp.md }}>
              <Text kind="display">85%</Text>
              {(['primary', 'secondary', 'text', 'danger'] as const).map((v) => (
                <Button key={v} variant={v} label={v} onPress={tap} />
              ))}
              <Button loading label="Loading" onPress={tap} />
              <Button disabled label="Disabled" onPress={tap} />
              <ListRow>
                <SubjectDot color="violet" />
                <Text kind="row">Linear Algebra</Text>
                <IconButton label="Edit" icon="pencil" onPress={tap} />
              </ListRow>
              <View style={line}>
                <Chip label="Chosen" selected onPress={tap} />
                <Chip label="Filter" onPress={tap} />
                <Badge label="Safe" tone="good" />
              </View>
              <SegmentedControl value={choice} options={['One', 'Two']} onChange={set} />
              <TextInput label="Name" error="Enter a name." value={text} onChange={change} />
              <TimePickerField label="Time" value="09:00" onChange={change} />
              <DatePickerField label="Date" value="2026-05-01" onChange={change} />
              <ProgressRing percent={85} />
              <ProgressBar value={85} color={c.success} />
              <Skeleton />
              <EmptyState icon="book-outline" title="No subjects" body="Start with your first class." />
              <Button
                label="Confirm dialog"
                onPress={() =>
                  confirm({ title: 'Continue?', body: 'Sample dialog', action: 'Continue', run: tap })
                }
              />
            </Card>
          </Palette.Provider>
        ))}
      </Screen>
      <FAB label="Open sheet" onPress={() => show(true)} />
      {sheet && (
        <View style={{ position: 'absolute', inset: 0 }}>
          <Sheet title="Sample" close={() => show(false)} />
        </View>
      )}
    </View>
  );
}

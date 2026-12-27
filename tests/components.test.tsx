import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { Button, Chip } from '@/components/ui';
import { AttendanceRing } from '@/components/attendance';
import { TaskRow } from '@/components/task-row';
import { attendance } from '@/domain/attendance';
import { demo } from '@/data/demo';
import SlotEditor from '@/app/slot-editor';
import TaskEditor from '@/app/task-editor';
import { useApp } from '@/state';

jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ date: '2026-12-28' }), router: {} }));
jest.mock('react-native/Libraries/Components/Switch/Switch', () => ({
  __esModule: true,
  default: 'Switch',
}));
jest.mock('@/state', () => ({ useApp: jest.fn() }));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => require('react-native').View);
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {
    View: require('react-native').View,
    createAnimatedComponent: (component: unknown) => component,
  },
  useReducedMotion: () => true,
  useAnimatedStyle: () => ({}),
  useAnimatedProps: () => ({}),
  useSharedValue: (value: number) => ({ value, set: jest.fn() }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, top: 0, left: 0, right: 0 }),
}));
const now = new Date(2026, 11, 28, 7);
const data = demo(now);
const save = jest.fn();
beforeEach(() => {
  jest.resetAllMocks();
  jest
    .mocked(useApp)
    .mockReturnValue({
      data,
      now,
      save,
      confirm: jest.fn(),
      notify: jest.fn(),
      dialog: null,
      toast: null,
      dismiss: jest.fn(),
      permissions: 'granted',
      ask: jest.fn(),
    });
});
test('button and chip expose state and respond to taps', async () => {
  const tap = jest.fn();
  await render(
    <>
      <Button label="Save" onPress={tap} />
      <Chip selected label="Physics" onPress={tap} />
    </>,
  );
  await fireEvent.press(screen.getByLabelText('Save'));
  const chip = screen.getByLabelText('Physics');
  expect(chip.props.accessibilityState.selected).toBe(true);
  await fireEvent.press(chip);
  expect(tap).toHaveBeenCalledTimes(2);
});
test.each([
  [0, 0, 'No data yet'],
  [3, 1, 'Safe'],
  [7, 3, 'At risk'],
] as const)('ring %i/%i', async (p, a, status) => {
  await render(<AttendanceRing result={attendance(p, a, 75)} threshold={75} />);
  expect(screen.getByText(status)).toBeTruthy();
});
test('task checkbox toggles', async () => {
  const onToggle = jest.fn();
  await render(<TaskRow task={data.tasks[0]} onToggle={onToggle} />);
  await fireEvent.press(screen.getByLabelText('Complete ' + data.tasks[0].title));
  expect(onToggle).toHaveBeenCalledTimes(1);
});
// The first native form render initializes the Expo input and date picker modules on cold CI runners.
test('overlap warning names conflicting subject and disables Save', async () => {
  await render(<SlotEditor />);
  expect(screen.getByText(/Overlaps with Data Structures/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Save class'));
  expect(save).not.toHaveBeenCalled();
}, 30000);
test('empty title blocks submission', async () => {
  await render(<TaskEditor />);
  await fireEvent.press(screen.getByLabelText('Save task'));
  expect(screen.getByText('Enter a task title.')).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
});

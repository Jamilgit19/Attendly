import React, { useState, useEffect, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
  Text as NativeText,
  TextInput as Input,
  KeyboardAvoidingView,
  useWindowDimensions,
  PanResponder,
  type TextStyle,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { router } from 'expo-router';
import { addDays, addMonths, parseISO, startOfMonth, startOfISOWeek, format, isValid } from 'date-fns';
import { clock, dayKey, minutes } from '@/domain/timetable';
import { weekdays } from '@/domain/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
  useAnimatedStyle,
  Easing,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { art, subjectColors, radius, sp, type, size, useTheme } from '@/theme';
import type { Subject } from '@/domain/types';
import { useApp } from '@/state';

export type SymbolName = React.ComponentProps<typeof Ionicons>['name'];
type Box = { children?: ReactNode; style?: StyleProp<ViewStyle> };
type Action = { onPress: () => void; label: string; disabled?: boolean };
export const line: ViewStyle = { flexDirection: 'row', alignItems: 'center' };
export const middle: ViewStyle = { alignItems: 'center', justifyContent: 'center' };
export const flex: ViewStyle = { flex: 1 };
function useLayoutWidth() {
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (width - insets.left - insets.right) / Math.max(1, fontScale);
}
export const useWide = () => useLayoutWidth() >= size.desktop;
export const useNarrow = () => useLayoutWidth() < size.narrow;
export const useStacked = () => useLayoutWidth() < size.stacked;
export function usePadding() {
  const width = useLayoutWidth();
  return width >= size.desktop ? sp.xxl : width < size.narrow ? sp.md : sp.side;
}
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
export function Text({
  children,
  kind = 'body',
  color,
  style,
  lines,
  heading,
}: {
  children: ReactNode;
  kind?: keyof typeof type;
  color?: string;
  style?: StyleProp<TextStyle>;
  lines?: number;
  heading?: boolean;
}) {
  const c = useTheme();
  return (
    <NativeText
      accessibilityRole={heading ? 'header' : undefined}
      numberOfLines={lines}
      style={[type[kind], { color: color ?? c.text, minWidth: 0, maxWidth: '100%' }, style]}
    >
      {children}
    </NativeText>
  );
}
export function Icon({ name, n = size.icon, color }: { name: SymbolName; n?: number; color?: string }) {
  const c = useTheme();
  return <Ionicons name={name} size={n} color={color ?? c.text} accessible={false} />;
}
export function Tap({
  label,
  onPress,
  children,
  style,
  selected,
  disabled,
  long,
  checked,
  tip,
}: { selected?: boolean; long?: () => void; checked?: boolean; tip?: string } & Box & Action) {
  const reduce = useReducedMotion();
  const webProps = Platform.OS === 'web' ? { title: tip } : {};
  return (
    <Pressable
      {...webProps}
      accessibilityRole={checked === undefined ? 'button' : 'checkbox'}
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled, checked }}
      disabled={disabled}
      onPress={onPress}
      onLongPress={long}
      style={({ pressed }) => [
        style,
        {
          opacity: disabled ? 0.45 : pressed ? 0.76 : 1,
          transform: [{ scale: pressed && !reduce ? 0.97 : 1 }],
        },
      ]}
    >
      {children}
    </Pressable>
  );
}
export function IconButton({
  icon,
  label,
  onPress,
  color,
  bg,
  disabled,
  style,
  n,
  tip,
  selected,
}: Action & {
  icon: SymbolName;
  color?: string;
  bg?: string;
  style?: ViewStyle;
  n?: number;
  tip?: string;
  selected?: boolean;
}) {
  return (
    <Tap
      label={label}
      disabled={disabled}
      onPress={onPress}
      tip={tip ?? label}
      selected={selected}
      style={[
        middle,
        { minWidth: size.touch, minHeight: size.touch, backgroundColor: bg, borderRadius: radius.pill },
        style,
      ]}
    >
      <Icon name={icon} color={color} n={n} />
    </Tap>
  );
}
export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  compact = false,
  style,
}: Action & {
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
  loading?: boolean;
  icon?: SymbolName;
  compact?: boolean;
  style?: ViewStyle;
}) {
  const c = useTheme();
  const ink = variant === 'primary' ? art.white : variant === 'danger' ? c.danger : c.primary;
  const bg = { primary: art.blue, secondary: c.primarySoft, text: art.clear, danger: c.badSoft }[
    variant
  ];
  return (
    <Tap
      label={label}
      onPress={onPress}
      disabled={loading || disabled}
      style={[
        line,
        middle,
        {
          maxWidth: '100%',
          paddingVertical: sp.xs,
          minHeight: compact ? size.touch : size.button,
          gap: sp.sm,
          borderRadius: radius.pill,
          paddingHorizontal: compact ? sp.lg : sp.side,
          backgroundColor: bg,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={ink} /> : icon && <Icon name={icon} n={19} color={ink} />}
      <Text
        kind={compact ? 'link' : 'bodyStrong'}
        color={ink}
        style={{ flexShrink: 1, textAlign: 'center' }}
      >
        {label}
      </Text>
    </Tap>
  );
}
export function Arrow({ label, onPress }: Action) {
  const c = useTheme();
  return (
    <Tap label={label} onPress={onPress} style={[line, { gap: sp.xs, minHeight: size.touch }]}>
      <Text kind="link" color={c.primary}>
        {label}
      </Text>
      <Icon name="arrow-forward" color={c.primary} n={17} />
    </Tap>
  );
}
export function Card({ children, style, pad = true }: Box & { pad?: boolean }) {
  const c = useTheme(),
    narrow = useNarrow();
  return (
    <View
      style={[
        {
          padding: pad ? (narrow ? sp.md : sp.side) : 0,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          borderRadius: radius.card,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function ListRow({ children, style, last }: Box & { last?: boolean }) {
  const c = useTheme();
  return (
    <View
      style={[
        line,
        { gap: sp.md, borderColor: c.line, borderBottomWidth: last ? 0 : 1, paddingVertical: sp.lg },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function SubjectDot({ color }: { color: Subject['color'] }) {
  return (
    <View
      style={{
        height: size.dot,
        width: size.dot,
        borderRadius: radius.pill,
        backgroundColor: subjectColors[color],
      }}
    />
  );
}
export function Chip({
  label,
  onPress,
  selected = false,
  color,
}: Action & { selected?: boolean; color?: Subject['color'] }) {
  const c = useTheme();
  return (
    <Tap
      onPress={onPress}
      label={label}
      selected={selected}
      style={[
        line,
        middle,
        {
          paddingHorizontal: sp.md,
          maxWidth: '100%',
          minHeight: size.touch,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: selected ? c.primary : c.border,
          backgroundColor: selected ? c.primarySoft : c.surface,
          gap: sp.sm,
        },
      ]}
    >
      {color && <SubjectDot color={color} />}
      <Text kind="label" style={{ flexShrink: 1 }} color={selected ? c.primary : c.text}>
        {label}
      </Text>
    </Tap>
  );
}
export function Badge({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: 'good' | 'bad' | 'neutral' | 'blue';
  icon?: SymbolName;
}) {
  const c = useTheme();
  const [fg, bg] = {
    good: [c.positive, c.goodSoft],
    bad: [c.danger, c.badSoft],
    neutral: [c.muted, c.neutral],
    blue: [c.primary, c.primarySoft],
  }[tone];
  return (
    <View
      style={[
        line,
        {
          backgroundColor: bg,
          maxWidth: '100%',
          borderRadius: radius.pill,
          paddingHorizontal: sp.md,
          paddingVertical: sp.xs,
          gap: sp.xs,
        },
      ]}
    >
      {icon && <Icon name={icon} color={fg} n={16} />}
      <Text kind="label" color={fg} style={{ flexShrink: 1 }}>
        {label}
      </Text>
    </View>
  );
}
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  labels,
}: {
  options: readonly T[];
  value: T;
  onChange: (x: T) => void;
  labels?: string[];
}) {
  const c = useTheme();
  return (
    <View style={[line, { borderRadius: radius.input, backgroundColor: c.neutral, padding: sp.xs }]}>
      {options.map((o, i) => {
        const label = labels?.[i] ?? capitalize(o);
        return (
          <Tap
            key={o}
            label={label}
            selected={value === o}
            onPress={() => onChange(o)}
            style={[
              flex,
              middle,
              {
                backgroundColor: o === value ? c.surface : undefined,
                minHeight: size.touch,
                borderRadius: radius.input,
              },
            ]}
          >
            <Text kind="link" color={o === value ? c.primary : c.muted} style={{ textAlign: 'center' }}>
              {label}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}
export function ErrorText({ message }: { message?: string }) {
  const c = useTheme();
  return message ? (
    <Text color={c.danger} kind="label">
      {message}
    </Text>
  ) : null;
}
export type FieldProps = {
  label: string;
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
  error?: string;
  multi?: boolean;
  max?: number;
  format?: 'date' | 'time';
};
export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  error,
  multi,
  max,
  format,
}: FieldProps) {
  const c = useTheme();
  const [focused, focus] = useState(false);
  const color = error ? c.danger : focused ? c.primary : c.input;
  const props = { value, placeholder, onFocus: () => focus(true), onBlur: () => focus(false) };
  const style: TextStyle = {
    ...type.body,
    backgroundColor: c.surface,
    color: c.text,
    paddingHorizontal: sp.md,
    paddingVertical: sp.md,
    borderRadius: radius.input,
    borderColor: color,
    borderWidth: 1,
    minHeight: multi ? size.button * 2 : size.button,
  };
  return (
    <View style={{ gap: sp.sm, flexShrink: 1 }}>
      <Text kind="link">{label}</Text>
      {format && Platform.OS === 'web' ? (
        <input
          {...props}
          aria-label={label}
          type={format}
          onChange={(e) => onChange(e.target.value)}
          style={{
            fontFamily: type.body.fontFamily,
            fontSize: type.body.fontSize,
            background: c.surface,
            border: '1px solid ' + color,
            borderRadius: radius.input,
            minHeight: size.button,
            padding: sp.md,
            boxSizing: 'border-box',
            minWidth: 0,
            width: '100%',
            color: c.text,
            colorScheme: c.surface === art.white ? 'light' : 'dark',
          }}
        />
      ) : (
        <Input
          {...props}
          accessibilityLabel={label}
          onChangeText={onChange}
          multiline={multi}
          maxLength={max ?? 100}
          placeholderTextColor={c.textMuted}
          style={style}
        />
      )}
      <ErrorText message={error} />
    </View>
  );
}
export function DatePickerField(props: FieldProps) {
  const c = useTheme();
  const [open, show] = useState(false);
  const [month, setMonth] = useState(() =>
    startOfMonth(isValid(parseISO(props.value)) ? parseISO(props.value) : new Date()),
  );
  const first = startOfISOWeek(month);
  const field = <TextInput {...props} format="date" placeholder="YYYY-MM-DD" max={10} />;
  if (Platform.OS === 'web') return field;
  return (
    <View>
      <View style={[line, { alignItems: 'flex-end', gap: sp.sm }]}>
        <View style={flex}>{field}</View>
        <IconButton
          label={'Choose ' + props.label}
          icon="calendar-outline"
          bg={c.primarySoft}
          color={c.primary}
          onPress={() => show(!open)}
        />
      </View>
      {open && (
        <View>
          <View style={line}>
            <IconButton
              label="Previous month"
              icon="chevron-back"
              onPress={() => setMonth(addMonths(month, -1))}
            />
            <Text kind="bodyStrong" style={[flex, { textAlign: 'center' }]}>
              {format(month, 'MMMM yyyy')}
            </Text>
            <IconButton
              label="Next month"
              icon="chevron-forward"
              onPress={() => setMonth(addMonths(month, 1))}
            />
          </View>
          <View style={line}>
            {weekdays.map((day) => (
              <Text key={day} style={[flex, { textAlign: 'center' }]} kind="caption" color={c.muted}>
                {day}
              </Text>
            ))}
          </View>
          {Array.from({ length: 6 }, (_, week) => (
            <View key={week} style={line}>
              {weekdays.map((_, i) => {
                const d = addDays(first, i + week * 7),
                  value = dayKey(d),
                  selected = value === props.value;
                return (
                  <Tap
                    key={value}
                    label={value}
                    selected={selected}
                    onPress={() => {
                      props.onChange(value);
                      show(false);
                    }}
                    style={[
                      flex,
                      middle,
                      {
                        minHeight: size.touch,
                        borderRadius: radius.input,
                        backgroundColor: selected ? c.primarySoft : undefined,
                      },
                    ]}
                  >
                    <Text
                      kind="label"
                      color={
                        selected ? c.primary : d.getMonth() === month.getMonth() ? c.text : c.textMuted
                      }
                    >
                      {format(d, 'd')}
                    </Text>
                  </Tap>
                );
              })}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
export function TimePickerField(props: FieldProps) {
  const c = useTheme();
  const field = <TextInput {...props} format="time" placeholder="HH:MM" max={5} />;
  const [open, show] = useState(false);
  if (Platform.OS === 'web') return field;
  const shift = (m: number) =>
    props.onChange(clock((Math.max(0, minutes(props.value)) + m + 1440) % 1440));
  return (
    <View style={{ gap: sp.xs }}>
      {field}
      <Button
        label={open ? 'Done' : 'Pick time'}
        compact
        variant="text"
        icon="time-outline"
        onPress={() => show(!open)}
      />
      {open &&
        [60, 5, 1].map((n) => (
          <View key={n} style={line}>
            <IconButton
              label={'Subtract ' + n + ' minutes'}
              icon="remove"
              color={c.primary}
              onPress={() => shift(-n)}
            />
            <Text style={[flex, { textAlign: 'center' }]} kind="caption">
              {n === 60 ? 'Hour' : n + ' min'}
            </Text>
            <IconButton
              label={'Add ' + n + ' minutes'}
              icon="add"
              color={c.primary}
              onPress={() => shift(n)}
            />
          </View>
        ))}
    </View>
  );
}
export function Stepper({
  value,
  onChange,
  label = 'Attendance threshold',
}: {
  value: number;
  onChange: (n: number) => void;
  label?: string;
}) {
  const c = useTheme();
  return (
    <View style={[line, { gap: sp.sm, flexWrap: 'wrap' }]}>
      <Text kind="link" style={{ flexGrow: 1 }}>
        {label}
      </Text>
      <View style={[line, { gap: sp.sm }]}>
        <IconButton
          label="Lower threshold"
          icon="remove"
          bg={c.primarySoft}
          color={c.primary}
          disabled={value <= 50}
          onPress={() => onChange(Math.max(value - 5, 50))}
        />
        <Text kind="row">{value}%</Text>
        <IconButton
          label="Raise threshold"
          icon="add"
          bg={c.primarySoft}
          color={c.primary}
          disabled={value >= 90}
          onPress={() => onChange(Math.min(value + 5, 90))}
        />
      </View>
    </View>
  );
}
export function ProgressBar({ value, color }: { value: number; color: string }) {
  const c = useTheme();
  return (
    <View style={{ height: sp.sm, backgroundColor: c.track, borderRadius: radius.pill }}>
      <View
        style={{ width: `${value}%`, height: sp.sm, borderRadius: radius.pill, backgroundColor: color }}
      />
    </View>
  );
}
const Meter = Animated.createAnimatedComponent(Circle);
export function ProgressRing({
  percent,
  n = size.ring,
  color,
}: {
  percent: number | null;
  n?: number;
  color?: string;
}) {
  const c = useTheme(),
    reduce = useReducedMotion(),
    target = (percent ?? 0) / 100;
  const progress = useSharedValue(reduce ? target : 0);
  const w = n * 0.085,
    r = (n - w) / 2,
    len = 2 * Math.PI * r;
  useEffect(() => {
    progress.value = reduce
      ? target
      : withTiming(target, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [target, progress, reduce]);
  const animated = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - progress.value) }));
  return (
    <View style={[middle, { width: n, height: n }]}>
      <Svg width={n} height={n} style={{ position: 'absolute' }}>
        <Circle cx={n / 2} cy={n / 2} r={r} fill="none" stroke={c.track} strokeWidth={w} />
        {!!target && (
          <Meter
            cx={n / 2}
            cy={n / 2}
            r={r}
            fill="none"
            stroke={color ?? c.primary}
            strokeWidth={w}
            strokeDasharray={[len, len]}
            animatedProps={animated}
            strokeLinecap="round"
            transform={`rotate(-90 ${n / 2} ${n / 2})`}
          />
        )}
      </Svg>
      <NativeText
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[
          n < size.ring ? type.title : type.display,
          { color: c.text, maxWidth: '81%', fontVariant: ['tabular-nums'] },
        ]}
      >
        {percent === null ? '—' : percent + '%'}
      </NativeText>
    </View>
  );
}
export function Header({
  title,
  children,
  back = false,
}: {
  title: string;
  children?: ReactNode;
  back?: boolean;
}) {
  const wide = useWide();
  return (
    <View style={[line, { gap: sp.sm, minHeight: size.touch }]}>
      {back && <IconButton label="Back" icon="arrow-back" onPress={goBack} />}
      <Text kind={wide ? 'headline' : 'title'} heading style={flex}>
        {title}
      </Text>
      {children}
    </View>
  );
}
export function Screen({ children, style, small = false }: { small?: boolean } & Box) {
  const wide = useWide(),
    pad = usePadding(),
    c = useTheme(),
    reduce = useReducedMotion();
  const entered = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    entered.set(withTiming(1, { duration: reduce ? 0 : 220 }));
  }, [entered, reduce]);
  const animation = useAnimatedStyle(() => ({
    opacity: entered.value,
    transform: [{ translateY: (1 - entered.value) * sp.sm }],
  }));
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <Animated.View
        style={[
          animation,
          {
            alignSelf: 'center',
            width: '100%',
            maxWidth: (small ? size.form : size.max) + 2 * pad,
            padding: pad,
            gap: wide ? sp.xl : sp.lg,
            paddingBottom: sp.big * 2,
          },
          style,
        ]}
      >
        {children}
      </Animated.View>
    </ScrollView>
  );
}
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: SymbolName;
  title: string;
  body?: string;
  action?: Action;
}) {
  const c = useTheme();
  const narrow = useNarrow();
  return (
    <View style={[middle, { gap: sp.md, padding: narrow ? sp.sm : sp.xl, flexGrow: 1 }]}>
      <Icon color={c.textMuted} name={icon} n={30} />
      <Text kind="row" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      {body && (
        <Text color={c.muted} style={{ textAlign: 'center' }}>
          {body}
        </Text>
      )}
      {action && <Button {...action} compact variant="secondary" />}
    </View>
  );
}
export function FAB({ label, onPress }: Action) {
  return (
    <View style={{ position: 'absolute', bottom: sp.xl, right: sp.side }}>
      <IconButton
        label={label}
        onPress={onPress}
        icon="add"
        n={28}
        bg={art.blue}
        color={art.white}
        style={{ width: size.button + sp.xs, height: size.button + sp.xs }}
      />
    </View>
  );
}
export function Sheet({ title, children, close = goBack }: Box & { title: string; close?: () => void }) {
  const c = useTheme(),
    wide = useWide(),
    pad = useNarrow() ? sp.lg : sp.xl,
    insets = useSafeAreaInsets();
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 8,
    onPanResponderRelease: (_, g) => {
      if (g.dy > 40) close();
    },
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [close]);
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{
        flex: 1,
        justifyContent: wide ? 'center' : 'flex-end',
        alignItems: 'center',
        backgroundColor: c.overlay,
      }}
    >
      <Pressable
        accessibilityLabel="Dismiss editor"
        accessibilityRole="button"
        onPress={close}
        style={{ position: 'absolute', inset: 0 }}
      />
      <View
        style={{
          width: '100%',
          maxWidth: size.editor,
          maxHeight: '88%',
          backgroundColor: c.surface,
          borderTopLeftRadius: radius.sheet,
          borderTopRightRadius: radius.sheet,
          borderRadius: wide ? radius.sheet : 0,
          paddingBottom: insets.bottom,
        }}
      >
        <View {...pan.panHandlers} style={{ paddingTop: sp.md, paddingHorizontal: pad }}>
          {!wide && (
            <View
              style={{
                backgroundColor: c.input,
                borderRadius: radius.pill,
                width: sp.big,
                height: sp.xs,
                alignSelf: 'center',
                marginBottom: sp.sm,
              }}
            />
          )}
          <View style={line}>
            <Text kind="title" heading style={flex}>
              {title}
            </Text>
            <IconButton label="Close" icon="close" onPress={close} />
          </View>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: pad, gap: sp.side }}
        >
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
export function ConfirmDialog() {
  const { dialog, confirm } = useApp();
  const c = useTheme();
  const [word, setWord] = useState('');
  if (!dialog) return null;
  function close() {
    setWord('');
    confirm(null);
  }
  return (
    <Modal transparent visible onRequestClose={close}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: c.overlay }}
        contentContainerStyle={[middle, { flexGrow: 1, padding: sp.lg }]}
      >
        <Card style={{ width: '100%', maxWidth: size.editor, gap: sp.lg }}>
          <Text kind="title">{dialog.title}</Text>
          <Text color={c.muted}>{dialog.body}</Text>
          {dialog.typed && <TextInput label="Type RESET to continue" value={word} onChange={setWord} />}
          <Button
            label={dialog.action}
            variant="danger"
            disabled={dialog.typed && word !== 'RESET'}
            onPress={() => {
              close();
              if (Platform.OS !== 'web')
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              dialog.run();
            }}
          />
          <Button label="Cancel" variant="secondary" onPress={close} />
        </Card>
      </ScrollView>
    </Modal>
  );
}
export function Snackbar() {
  const { toast, dismiss } = useApp(),
    c = useTheme(),
    wide = useWide();
  if (!toast) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        line,
        {
          position: 'absolute',
          alignSelf: 'center',
          bottom: wide ? sp.big : size.tab + sp.xl,
          borderRadius: radius.card,
          gap: sp.lg,
          maxWidth: '94%',
          paddingHorizontal: sp.lg,
          paddingVertical: sp.sm,
          backgroundColor: c.text,
        },
      ]}
    >
      <Text color={c.surface} style={{ flexShrink: 1 }}>
        {toast.message}
      </Text>
      {toast.undo && (
        <Tap
          label="Undo"
          onPress={() => {
            dismiss();
            toast.undo?.();
          }}
          style={[middle, { minHeight: size.touch }]}
        >
          <Text color={c.surface} kind="bodyStrong">
            Undo
          </Text>
        </Tap>
      )}
      <IconButton label="Dismiss" icon="close" color={c.surface} onPress={dismiss} />
    </View>
  );
}
export function Skeleton() {
  const c = useTheme();
  return (
    <View style={{ height: size.button, backgroundColor: c.surfaceAlt, borderRadius: radius.input }} />
  );
}

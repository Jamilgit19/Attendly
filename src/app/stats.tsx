import { useState } from 'react';
import { View, ScrollView } from 'react-native';
import Svg, { Rect, Line, Text as Label } from 'react-native-svg';
import { useApp } from '@/state';
import { stats, ranges } from '@/domain/stats';
import { size, sp, useTheme, subjectColors, type } from '@/theme';
import {
  Card,
  Screen,
  SegmentedControl,
  Header,
  EmptyState,
  ProgressRing,
  ProgressBar,
  SubjectDot,
  Text,
  line,
  flex,
  useNarrow,
} from '@/components/ui';

export default function Stats() {
  const { data, now } = useApp(),
    c = useTheme();
  const [range, select] = useState<(typeof ranges)[number]>(ranges[0]);
  const { bars, subjects, completion, done, open } = stats(data, range, now);
  const max = Math.max(...bars.map((b) => b.total), 0);
  const unit = Math.ceil(max / 4) || 1;
  const count = Math.ceil(max / unit);
  const narrow = useNarrow();
  const [available, setAvailable] = useState(0);
  const weekly = range === 'This week';
  const pitch = weekly && available ? Math.min(size.chartDay, (available - sp.xxl) / 7) : size.chartWeek;
  const width = bars.length * pitch + sp.xxl,
    height = size.chart;
  const scale = height / (unit * (count || 1));
  return (
    <Screen small>
      <Header title="Stats" back />
      <SegmentedControl
        labels={narrow ? ['Week', 'Month', 'Term'] : undefined}
        options={ranges}
        value={range}
        onChange={select}
      />
      <Card style={{ gap: sp.lg }}>
        <Text kind="section" heading>
          Attendance
        </Text>
        {max ? (
          <>
            <View style={[line, { gap: sp.lg }]}>
              <Text kind="link" color={c.positive}>
                ● Present
              </Text>
              <Text kind="link" color={c.danger}>
                ● Absent
              </Text>
            </View>
            <ScrollView
              onLayout={(e) => setAvailable(e.nativeEvent.layout.width)}
              horizontal
              contentContainerStyle={{ flexGrow: 1 }}
            >
              <Svg
                width={width}
                height={height + sp.big}
                accessibilityLabel={bars
                  .map((b) => b.label + ' ' + b.present + ' present, ' + b.absent + ' absent')
                  .join('. ')}
              >
                {Array.from({ length: count + 1 }, (_, i) => {
                  const y = sp.md + height - i * unit * scale;
                  return <ViewlessTick key={i} width={width} y={y} number={i * unit} />;
                })}
                {bars.map((b, i) => {
                  const x = i * pitch + sp.xxl + pitch / 2,
                    y = height + sp.md - b.present * scale;
                  return (
                    <Bar
                      key={b.key}
                      x={x}
                      y={y}
                      h={scale}
                      width={Math.min(sp.xxl, pitch * 0.55)}
                      bar={weekly && pitch < 38 ? { ...b, label: b.label[0] } : b}
                    />
                  );
                })}
              </Svg>
            </ScrollView>
          </>
        ) : (
          <EmptyState icon="bar-chart-outline" title="Mark a few classes to see your stats." />
        )}
      </Card>
      {!!subjects.length && (
        <Card style={{ gap: sp.side }}>
          <Text kind="section" heading>
            By subject
          </Text>
          {subjects.map(({ subject: s, percent }) => (
            <View key={s.id} style={{ gap: sp.sm }}>
              <View style={[line, { gap: sp.sm }]}>
                <SubjectDot color={s.color} />
                <Text kind="bodyStrong" style={flex}>
                  {s.name}
                </Text>
                <Text kind="bodyStrong">{percent === null ? '—' : percent + '%'}</Text>
              </View>
              <ProgressBar color={subjectColors[s.color]} value={percent ?? 0} />
            </View>
          ))}
        </Card>
      )}
      <Card style={[line, { gap: sp.lg }]}>
        <ProgressRing n={size.ringSmall} percent={completion} />
        <View style={flex}>
          <Text kind="section">Task completion</Text>
          <Text color={c.muted}>
            {done} done · {open} open
          </Text>
          <Text kind="caption" color={c.muted}>
            Based on tasks due in this range
          </Text>
        </View>
      </Card>
    </Screen>
  );
}
function ViewlessTick({ width, y, number }: { width: number; y: number; number: number }) {
  const c = useTheme();
  return (
    <>
      <Line x1={sp.xxl} y1={y} x2={width} y2={y} stroke={c.border} />
      <Label x={sp.xs} y={y + sp.xs} fontSize={type.caption.fontSize as number} fill={c.muted}>
        {number}
      </Label>
    </>
  );
}
function Bar({
  x,
  y,
  h,
  bar: b,
  width,
}: {
  width: number;
  x: number;
  y: number;
  h: number;
  bar: { label: string; present: number; absent: number };
}) {
  const c = useTheme();
  return (
    <>
      <Rect x={x - width / 2} y={y} width={width} height={b.present * h} fill={c.success} />
      <Rect x={x - width / 2} y={y - b.absent * h} width={width} height={b.absent * h} fill={c.danger} />
      <Label
        x={x}
        y={size.chart + sp.xxl}
        textAnchor="middle"
        fill={c.muted}
        fontSize={type.caption.fontSize as number}
      >
        {b.label}
      </Label>
    </>
  );
}

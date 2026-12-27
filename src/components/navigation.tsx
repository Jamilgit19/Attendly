import React from 'react';
import { View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconButton, Tap, Text, line, middle, useWide, useNarrow, type SymbolName } from './ui';
import { useApp } from '@/state';
import { useTheme, radius, size, sp } from '@/theme';
import { Logo } from './campus';

const tabs = [
  ['Today', '/', 'grid-outline', 'grid'],
  ['Timetable', '/timetable', 'calendar-outline', 'calendar'],
  ['Attendance', '/attendance', 'checkmark-circle-outline', 'checkmark-circle'],
  ['Tasks', '/tasks', 'checkbox-outline', 'checkbox'],
] as const;
export function Navigation() {
  const wide = useWide(),
    narrow = useNarrow(),
    c = useTheme(),
    path = usePathname(),
    insets = useSafeAreaInsets();
  const { data } = useApp();
  const initials = data.settings.student
    .trim()
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  if (!data.semester || path === '/onboarding') return null;
  const settings = () => router.push('/settings');
  return (
    <View
      style={{
        paddingTop: wide ? insets.top : 0,
        paddingBottom: wide ? 0 : insets.bottom,
        backgroundColor: c.surface,
        borderColor: c.border,
        borderTopWidth: wide ? 0 : 1,
        borderBottomWidth: wide ? 1 : 0,
      }}
    >
      <View
        style={[
          line,
          {
            width: '100%',
            maxWidth: size.max + sp.xxl * 2,
            alignSelf: 'center',
            paddingHorizontal: wide ? sp.xxl : sp.xs,
            minHeight: wide ? size.bar : size.tab,
            justifyContent: 'space-between',
          },
        ]}
      >
        {wide && (
          <Tap label="Attendly home" onPress={() => router.navigate('/')} style={[line, { gap: sp.md }]}>
            <Logo />
            <Text kind="title">Attendly</Text>
          </Tap>
        )}
        <View style={[line, { gap: wide ? sp.sm : 0, flex: wide ? undefined : 1 }]}>
          {tabs.map(([title, href, icon, filled]) => {
            const selected =
              path === href ||
              (href === '/tasks' && path === '/study') ||
              (href === '/attendance' && path === '/forecast') ||
              (href === '/attendance' && (path.startsWith('/subject/') || path === '/stats'));
            const color = selected ? c.primary : c.muted;
            return (
              <Tap
                key={title}
                label={title}
                selected={selected}
                onPress={() => router.navigate(href)}
                style={[
                  middle,
                  {
                    flex: wide ? undefined : 1,
                    minHeight: size.touch,
                    gap: wide ? sp.sm : sp.xs,
                    paddingHorizontal: wide ? sp.lg : 0,
                    flexDirection: wide ? 'row' : 'column',
                    backgroundColor: selected && wide ? c.primarySoft : undefined,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <View
                  style={[
                    middle,
                    !wide && {
                      backgroundColor: selected ? c.primarySoft : undefined,
                      borderRadius: radius.pill,
                      paddingVertical: sp.xs,
                      width: size.button,
                    },
                  ]}
                >
                  <Icon
                    name={(selected ? filled : icon) as SymbolName}
                    n={wide ? 18 : 21}
                    color={color}
                  />
                </View>
                <Text
                  kind={wide ? 'bodyStrong' : 'caption'}
                  color={color}
                  lines={1}
                  style={{ textAlign: 'center' }}
                >
                  {narrow && title === 'Attendance'
                    ? 'Records'
                    : narrow && title === 'Timetable'
                      ? 'Week'
                      : title}
                </Text>
              </Tap>
            );
          })}
        </View>
        {wide && (
          <View style={[line, { gap: sp.lg }]}>
            <IconButton label="Settings" icon="settings-outline" n={23} onPress={settings} />
            {initials && (
              <Tap
                label="Semester profile"
                onPress={settings}
                style={[
                  middle,
                  {
                    width: size.touch,
                    height: size.touch,
                    borderRadius: radius.pill,
                    backgroundColor: c.primarySoft,
                  },
                ]}
              >
                <Text kind="bodyStrong" color={c.primary}>
                  {initials}
                </Text>
              </Tap>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

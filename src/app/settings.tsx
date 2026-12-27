import { useState } from 'react';
import { View, Platform, Switch, Linking } from 'react-native';
import { useApp } from '@/state';
import { demo, demoEnabled } from '@/data/demo';
import { empty } from '@/data/repositories';
import { exportJSON, importJSON } from '@/data';
import { backupSchema } from '@/domain/backup';
import type { Settings as Prefs } from '@/domain/types';
import { sp, useTheme } from '@/theme';
import {
  Card,
  Screen,
  SegmentedControl,
  Header,
  Button,
  Text,
  line,
  flex,
  ErrorText,
} from '@/components/ui';
import { SemesterForm } from '@/components/fields';

export default function Settings() {
  const { data, now, save, confirm, permissions, ask, notify } = useApp(),
    c = useTheme();
  const [error, show] = useState(''),
    [privacy, toggle] = useState(false);
  const settings = data.settings;
  const update = (values: Partial<Prefs>) => save({ ...data, settings: { ...settings, ...values } });
  async function load() {
    show('');
    try {
      const raw = await importJSON();
      if (!raw) return;
      const parsed = backupSchema.parse(JSON.parse(raw));
      confirm({
        title: 'Replace local data?',
        body:
          'Import ' +
          parsed.subjects.length +
          ' subjects and ' +
          parsed.tasks.length +
          ' tasks. Your current semester will be replaced.',
        action: 'Import backup',
        run: async () => {
          if (await save(parsed)) notify('Backup imported.');
        },
      });
    } catch {
      show('This file is not a valid Attendly v1 backup. Your data is unchanged.');
    }
  }
  const denied = permissions === 'denied';
  async function reminders(changes: Partial<Prefs>) {
    if ((changes.lead || changes.remind) && permissions !== 'granted' && !(await ask())) return;
    await update(changes);
  }
  return (
    <Screen small>
      <Header title="Settings" back />
      <Card style={{ gap: sp.lg }}>
        <Text kind="section" heading>
          Appearance
        </Text>
        <SegmentedControl
          options={['system', 'light', 'dark'] as const}
          value={settings.theme}
          onChange={(theme) => void update({ theme })}
        />
      </Card>
      <Card style={{ gap: sp.lg }}>
        <Text kind="section" heading>
          Semester
        </Text>
        <SemesterForm key={data.semester?.id} />
      </Card>
      <Card style={{ gap: sp.lg }}>
        <Text kind="section" heading>
          Reminders
        </Text>
        {Platform.OS === 'web' ? (
          <Text color={c.muted}>Local reminders are available in the Android and iOS app.</Text>
        ) : (
          <>
            <Text kind="link">Class reminders</Text>
            <SegmentedControl
              options={['0', '10', '30', '60'] as const}
              labels={['Off', '10 min', '30 min', '60 min']}
              value={denied ? '0' : String(settings.lead)}
              onChange={(lead) => void reminders({ lead: Number(lead) as Prefs['lead'] })}
            />
            <View style={line}>
              <Text style={flex}>Task reminders</Text>
              <Switch
                accessibilityLabel="Task reminders"
                value={!denied && settings.remind}
                onValueChange={(remind) => void reminders({ remind })}
              />
            </View>
            <Text kind="detail" color={c.muted}>
              Notification permission · {permissions}
            </Text>
            {denied && (
              <Button label="Open system settings" onPress={() => void Linking.openSettings()} />
            )}
          </>
        )}
      </Card>
      <Card style={{ gap: sp.md }}>
        <Text kind="section" heading>
          Data
        </Text>
        <Button
          label="Export data"
          icon="download-outline"
          variant="secondary"
          onPress={() => {
            show('');
            exportJSON(JSON.stringify(data, null, 2)).catch(() =>
              show('Could not export this backup. Check file access.'),
            );
          }}
        />
        <Button label="Import data" icon="cloud-upload-outline" variant="secondary" onPress={load} />
        <ErrorText message={error} />
        {demoEnabled && (
          <Button
            label="Load demo data"
            variant="text"
            onPress={() =>
              confirm({
                title: 'Load demo data?',
                body: 'Sample classes, tasks and attendance will replace your current semester.',
                action: 'Load demo',
                run: () => void save(demo(now)),
              })
            }
          />
        )}
        <Button
          label="Reset all data"
          variant="danger"
          onPress={() =>
            confirm({
              title: 'Reset all data?',
              body: 'All local classes, attendance, tasks and settings will be removed. Export a backup first if you want to keep them.',
              action: 'Reset data',
              typed: true,
              run: () => void save(empty()),
            })
          }
        />
      </Card>
      <Card style={{ gap: sp.sm }}>
        <Text kind="section" heading>
          Attendly · 1.0.0
        </Text>
        <Text color={c.muted}>All data stays on your device.</Text>
        <Button label="Privacy note" variant="text" compact onPress={() => toggle(!privacy)} />
        {privacy && (
          <Text>
            Attendly has no account, analytics or cloud sync. This device stores your semester. A JSON
            export contains your personal schedule and notes. Only share it with people you trust.
          </Text>
        )}
      </Card>
    </Screen>
  );
}

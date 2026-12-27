import { useState } from 'react';
import { View } from 'react-native';
import { art, sp, size, radius, useTheme } from '@/theme';
import { Card, Screen, Text, Button, line } from '@/components/ui';
import { Campus, Logo } from '@/components/campus';
import { SemesterForm } from '@/components/fields';
import { demo, demoEnabled } from '@/data/demo';
import { useApp } from '@/state';

export default function Onboarding() {
  const [setup, setSetup] = useState(false),
    c = useTheme(),
    { save, now } = useApp();
  return (
    <Screen small style={{ flexGrow: 1, justifyContent: 'center', maxWidth: size.editor }}>
      <View style={[line, { gap: sp.md }]}>
        <Logo />
        <Text kind="title">Attendly</Text>
      </View>
      {setup ? (
        <Card style={{ gap: sp.side }}>
          <Text kind="title" heading>
            Set up your semester
          </Text>
          <SemesterForm />
          <Button label="Back" variant="text" onPress={() => setSetup(false)} />
        </Card>
      ) : (
        <>
          <View
            style={{
              height: size.hero,
              borderRadius: radius.card,
              overflow: 'hidden',
              backgroundColor: art.blue,
            }}
          >
            <Campus />
          </View>
          <Text kind="hero" heading>
            Your semester, in one place.
          </Text>
          <Text color={c.muted}>See your next class, track attendance and stay ahead of deadlines.</Text>
          <Button label="Set up my semester" onPress={() => setSetup(true)} />
          {demoEnabled && (
            <Button label="Load demo data" variant="secondary" onPress={() => void save(demo(now))} />
          )}
        </>
      )}
    </Screen>
  );
}

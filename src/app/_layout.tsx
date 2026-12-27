import { Stack, usePathname, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import Ionicons from '@expo/vector-icons/Ionicons';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { DataProvider, useApp } from '@/state';
import { useTheme, dark, sp } from '@/theme';
import { ConfirmDialog, Snackbar, Button, Text, flex, middle, Skeleton, useWide } from '@/components/ui';
import { Navigation } from '@/components/navigation';

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={[flex, middle, { padding: sp.xl, gap: sp.lg }]}>
      <Text kind="title">This screen couldn’t load</Text>
      <Button label="Try again" onPress={retry} />
    </View>
  );
}
function Shell() {
  const c = useTheme(),
    wide = useWide(),
    insets = useSafeAreaInsets(),
    reduce = useReducedMotion();
  const { data } = useApp();
  const path = usePathname();
  const editing = ['/slot-editor', '/subject-editor', '/task-editor', '/mark'].includes(path);
  const editor = {
    presentation: 'transparentModal' as const,
    animation: reduce ? ('none' as const) : ('slide_from_bottom' as const),
    contentStyle: { backgroundColor: 'transparent' },
  };
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.bg,
        paddingLeft: insets.left,
        paddingRight: insets.right,
        paddingBottom: !data.semester || wide ? insets.bottom : 0,
        paddingTop: wide && data.semester && !editing ? 0 : insets.top,
      }}
    >
      <StatusBar style={c === dark ? 'light' : 'dark'} />
      {wide && !editing && <Navigation />}
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'none',
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Protected guard={!!data.semester}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="stats" />
          <Stack.Screen name="study" />
          <Stack.Screen name="forecast" />
          <Stack.Screen name="subject/[id]" />
          <Stack.Screen name="subject-editor" options={editor} />
          <Stack.Screen name="slot-editor" options={editor} />
          <Stack.Screen name="task-editor" options={editor} />
          <Stack.Screen name="mark" options={editor} />
        </Stack.Protected>
        <Stack.Protected guard={!data.semester}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="dev/kit" />
        </Stack.Protected>
      </Stack>
      {!wide && !editing && <Navigation />}
      <Snackbar />
      <ConfirmDialog />
    </View>
  );
}
export default function Root() {
  const [ready, error] = useFonts({
    SpaceGrotesk_700Bold,
    SpaceGrotesk_500Medium,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    ...Ionicons.font,
  });
  return (
    <GestureHandlerRootView style={flex}>
      {ready || error ? (
        <DataProvider>
          <Shell />
        </DataProvider>
      ) : (
        <View style={[flex, { padding: sp.xl, gap: sp.xl, justifyContent: 'center' }]}>
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </View>
      )}
    </GestureHandlerRootView>
  );
}

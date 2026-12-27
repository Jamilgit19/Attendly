import { Platform } from 'react-native';
import { Slot, Tabs } from 'expo-router';
export default function TabsLayout() {
  if (Platform.OS === 'web') return <Slot />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={() => null} backBehavior="initialRoute">
      <Tabs.Screen name="index" />
      <Tabs.Screen name="timetable" />
      <Tabs.Screen name="attendance" />
      <Tabs.Screen name="tasks" />
    </Tabs>
  );
}

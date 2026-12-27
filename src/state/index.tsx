import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { AppState, Platform, useColorScheme, View, Text, Pressable } from 'react-native';
import { openRepository } from '@/data';
import { empty } from '@/data/repositories';
import type { Repository } from '@/data/repositories';
import { demo } from '@/data/demo';
import type { Snapshot } from '@/domain/types';
import { Palette, dark, light, sp, type, radius } from '@/theme';
import { dayKey } from '@/domain/timetable';
import { permission, syncNotifications } from '@/notifications';

export type Confirm = { title: string; body: string; action: string; run: () => void; typed?: boolean };
type Toast = { message: string; undo?: () => void };
interface State {
  data: Snapshot;
  now: Date;
  save: (s: Snapshot) => Promise<boolean>;
  notify: (message: string, undo?: () => void) => void;
  confirm: (q: Confirm | null) => void;
  dialog: Confirm | null;
  toast: Toast | null;
  dismiss: () => void;
  permissions: string;
  ask: () => Promise<boolean>;
}
const Context = createContext<State | null>(null);
export function useApp() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing Attendly provider');
  return value;
}
export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Snapshot | null>(null),
    [now, setNow] = useState(() => new Date());
  const [toast, setToast] = useState<Toast | null>(null),
    [dialog, confirm] = useState<Confirm | null>(null);
  const [permissions, setPermissions] = useState('undetermined');
  const [failed, setFailed] = useState(false),
    [attempt, retry] = useState(0);
  const repo = useRef<Repository | null>(null),
    saving = useRef(false);
  const system = useColorScheme();
  const theme = data?.settings.theme ?? 'system';
  const c = (theme === 'system' ? system : theme) === 'dark' ? dark : light;
  const notify = useCallback((message: string, undo?: () => void) => setToast({ message, undo }), []);
  const ask = async () => {
    if (Platform.OS === 'web') return false;
    try {
      const status = await permission(true);
      setPermissions(status);
      return status === 'granted';
    } catch {
      notify('Check notification permissions in system settings.');
      return false;
    }
  };
  useEffect(() => {
    let alive = true;
    async function load() {
      const r = await openRepository();
      const stored = await r.load();
      const current = stored ?? (process.env.EXPO_PUBLIC_DEMO === '1' ? demo(new Date()) : empty());
      if (!stored) await r.save(current);
      if (alive) {
        repo.current = r;
        setData(current);
      }
    }
    load().catch(() => {
      if (alive) setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [attempt]);
  useEffect(() => {
    function refresh() {
      setNow(new Date());
      permission()
        .then(setPermissions)
        .catch(() => setPermissions('unavailable'));
    }
    refresh();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    const timer = setInterval(() => setNow(new Date()), 10000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  const today = dayKey(now);
  useEffect(() => {
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timeout = setTimeout(() => setNow(new Date()), midnight.getTime() - Date.now() + 20);
    return () => clearTimeout(timeout);
  }, [today]);
  useEffect(() => {
    if (data)
      syncNotifications(data).catch(() =>
        notify('Could not schedule reminders. Check notification settings.'),
      );
  }, [data, today, permissions, notify]);
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => setToast(null), 5500);
      return () => clearTimeout(id);
    }
  }, [toast]);
  async function save(next: Snapshot) {
    if (!repo.current || saving.current) return false;
    saving.current = true;
    try {
      await repo.current.save(next);
      setToast(null);
      setData(next);
      return true;
    } catch {
      notify('Could not save changes. Check your data and device storage.');
      return false;
    } finally {
      saving.current = false;
    }
  }
  if (!data)
    return (
      <View
        style={{ flex: 1, backgroundColor: c.bg, padding: sp.xl, justifyContent: 'center', gap: sp.lg }}
      >
        {failed ? (
          <>
            <Text style={{ ...type.title, color: c.text }}>Couldn’t open your semester</Text>
            <Text style={{ ...type.body, color: c.text }}>
              Allow local storage and try again. Your saved data hasn’t been replaced.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setFailed(false);
                retry((x) => x + 1);
              }}
            >
              <Text style={{ ...type.link, color: c.primary }}>Try again</Text>
            </Pressable>
          </>
        ) : (
          [1, 2, 3].map((i) => (
            <View
              key={i}
              style={{ backgroundColor: c.surfaceAlt, height: sp.big * 2, borderRadius: radius.card }}
            />
          ))
        )}
      </View>
    );
  return (
    <Palette.Provider value={c}>
      <Context.Provider
        value={{
          data,
          now,
          save,
          toast,
          confirm,
          dialog,
          dismiss: () => setToast(null),
          notify,
          permissions,
          ask,
        }}
      >
        {children}
      </Context.Provider>
    </Palette.Provider>
  );
}

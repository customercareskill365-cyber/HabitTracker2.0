import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Habit, HabitLogs } from '../types/habit.ts';
import { DEFAULT_REMINDER_MINS, parseReminderTime, toDateKey } from '../utils/dates.ts';
import { isHabitCompleted } from '../utils/habits.ts';
import { NOTIFIED_KEY_PREFIX } from '../utils/storage.ts';

export { DEFAULT_REMINDER_MINS, parseReminderTime };

export interface UseRemindersOptions {
  reminderEnabled: boolean;
  reminderTime: string;
  activeHabits: Habit[];
  logs: HabitLogs;
  onDayRollover?: (prevTodayKey: string, nextTodayKey: string) => void;
}

export interface UseRemindersResult {
  todayKey: string;
  currentMins: number;
  remainingToday: number;
  showReminderBanner: boolean;
  reminderBannerDismissed: boolean;
  dismissReminderBanner: () => void;
  notificationPermission: NotificationPermission | 'unsupported';
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
}

interface ClockSnapshot {
  todayKey: string;
  currentMins: number;
}

function readClock(): ClockSnapshot {
  const now = new Date();
  return {
    todayKey: toDateKey(now),
    currentMins: now.getHours() * 60 + now.getMinutes(),
  };
}

function readNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export function useReminders({
  reminderEnabled,
  reminderTime,
  activeHabits,
  logs,
  onDayRollover,
}: UseRemindersOptions): UseRemindersResult {
  const [clock, setClock] = useState<ClockSnapshot>(readClock);
  const [dismissedDateKey, setDismissedDateKey] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(readNotificationPermission);

  const todayKeyRef = useRef<string>(clock.todayKey);
  const onDayRolloverRef = useRef(onDayRollover);

  useEffect(() => {
    onDayRolloverRef.current = onDayRollover;
  }, [onDayRollover]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const tick = () => {
      const next = readClock();
      setClock(next);
      if (todayKeyRef.current !== next.todayKey) {
        const prevKey = todayKeyRef.current;
        todayKeyRef.current = next.todayKey;
        onDayRolloverRef.current?.(prevKey, next.todayKey);
      }
    };

    const intervalId = window.setInterval(tick, 60_000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        tick();
        setNotificationPermission(readNotificationPermission());
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const remainingToday = useMemo(
    () => activeHabits.filter((h) => !isHabitCompleted(logs, clock.todayKey, h.id)).length,
    [activeHabits, logs, clock.todayKey],
  );

  // Auto-resets to false on midnight rollover without calling setState in useEffect
  const reminderBannerDismissed = dismissedDateKey === clock.todayKey;

  const showReminderBanner = useMemo(() => {
    if (!reminderEnabled || reminderBannerDismissed || remainingToday === 0) {
      return false;
    }
    return clock.currentMins >= parseReminderTime(reminderTime);
  }, [reminderEnabled, reminderBannerDismissed, remainingToday, clock.currentMins, reminderTime]);

  useEffect(() => {
    if (!showReminderBanner) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      return;
    }

    const notifiedKey = `${NOTIFIED_KEY_PREFIX}${clock.todayKey}`;
    try {
      if (typeof localStorage !== 'undefined' && localStorage.getItem(notifiedKey)) {
        return;
      }
    } catch {
      // Proceed cautiously if storage read is blocked
    }

    try {
      new Notification('GOGIGI Habit Reminder', {
        body: `You have ${remainingToday} target habit${remainingToday > 1 ? 's' : ''} left to check in today!`,
        icon: '/pwa-192x192.png',
      });
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(notifiedKey, '1');
      }
    } catch {
      // Ignore if notification constructor or storage write is blocked in this context
    }
  }, [showReminderBanner, remainingToday, clock.todayKey]);

  const dismissReminderBanner = useCallback(() => {
    setDismissedDateKey(clock.todayKey);
  }, [clock.todayKey]);

  const requestNotificationPermission = useCallback(async (): Promise<
    NotificationPermission | 'unsupported'
  > => {
    if (typeof Notification === 'undefined') {
      setNotificationPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      return result;
    } catch {
      const current = readNotificationPermission();
      setNotificationPermission(current);
      return current;
    }
  }, []);

  return {
    todayKey: clock.todayKey,
    currentMins: clock.currentMins,
    remainingToday,
    showReminderBanner,
    reminderBannerDismissed,
    dismissReminderBanner,
    notificationPermission,
    requestNotificationPermission,
  };
}

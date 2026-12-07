import { createContext, useContext } from 'react';

export interface AppPlatformContextValue {
  notificationPermission: NotificationPermission | 'unsupported';
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
  storageError: string | null;
  todayKey: string;
  isPwaInstalled: boolean;
  habitsCount: number;
  archivedCount: number;
}

export const AppPlatformContext = createContext<AppPlatformContextValue | null>(null);

export function useAppPlatform(): AppPlatformContextValue {
  const ctx = useContext(AppPlatformContext);
  if (!ctx) {
    throw new Error('useAppPlatform must be used within an AppPlatformProvider');
  }
  return ctx;
}

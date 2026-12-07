import { useCallback, useMemo, useState } from 'react';
import type { ActiveTab, Habit, HabitTimeOfDay, ThemeMode } from './types/habit';
import { getTodayKey } from './utils/dates';
import { calculateDailyMomentumStreak } from './utils/habits';
import { exportGogigiJson } from './utils/storage';
import { useHabitStore, type SaveHabitInput } from './hooks/useHabitStore';
import { useTheme } from './hooks/useTheme';
import { useReminders } from './hooks/useReminders';
import { usePwaInstall } from './hooks/usePwaInstall';
import { AppPlatformProvider, type AppPlatformContextValue } from './hooks/AppPlatformContext';
import { AppShell } from './components/AppShell';
import { TodayView } from './components/TodayView';
import { StatsView } from './components/StatsView';
import { RoutinesView } from './components/RoutinesView';
import { SettingsView } from './components/SettingsView';
import { HabitModal } from './components/HabitModal';

export function App() {
  const {
    data,
    activeHabits,
    archivedHabits,
    storageError,
    toggleHabit,
    saveHabit,
    archiveHabit,
    restoreHabit,
    deleteHabit,
    reorderHabit,
    loadStarters,
    updateSettings,
    importData,
    resetAll,
  } = useHabitStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getTodayKey());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [defaultModalTime, setDefaultModalTime] = useState<HabitTimeOfDay>('morning');

  const handleThemeChange = useCallback(
    (theme: ThemeMode) => {
      updateSettings({ theme });
    },
    [updateSettings],
  );

  useTheme(data.settings.theme, handleThemeChange);

  const handleDayRollover = useCallback((prevTodayKey: string, nextTodayKey: string) => {
    setSelectedDateKey((cur) => (cur === prevTodayKey ? nextTodayKey : cur));
  }, []);

  const {
    todayKey,
    remainingToday,
    showReminderBanner,
    dismissReminderBanner,
    notificationPermission,
    requestNotificationPermission,
  } = useReminders({
    reminderEnabled: data.settings.reminderEnabled,
    reminderTime: data.settings.reminderTime,
    activeHabits,
    logs: data.logs,
    onDayRollover: handleDayRollover,
  });

  const { canInstallPwa, isPwaInstalled, installPwa } = usePwaInstall();

  const activeStreak = useMemo(
    () => calculateDailyMomentumStreak(activeHabits, data.logs, todayKey),
    [activeHabits, data.logs, todayKey],
  );

  const headerDateKey = activeTab === 'today' ? selectedDateKey : todayKey;

  const handleOpenNewHabit = useCallback((timeOfDay: HabitTimeOfDay = 'morning') => {
    setEditingHabit(null);
    setDefaultModalTime(timeOfDay);
    setModalOpen(true);
  }, []);

  const handleEditHabit = useCallback((habit: Habit) => {
    setEditingHabit(habit);
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setEditingHabit(null);
  }, []);

  const handleSaveHabit = useCallback(
    (payload: SaveHabitInput) => {
      saveHabit(payload, editingHabit?.id ?? null);
      setEditingHabit(null);
    },
    [saveHabit, editingHabit],
  );

  const handleExportJson = useCallback(() => {
    exportGogigiJson(data);
  }, [data]);

  const handleResetAll = useCallback(() => {
    resetAll();
    setSelectedDateKey(todayKey);
  }, [resetAll, todayKey]);

  const platformValue = useMemo<AppPlatformContextValue>(
    () => ({
      notificationPermission,
      requestNotificationPermission,
      storageError,
      todayKey,
      isPwaInstalled,
      habitsCount: activeHabits.length,
      archivedCount: archivedHabits.length,
    }),
    [
      notificationPermission,
      requestNotificationPermission,
      storageError,
      todayKey,
      isPwaInstalled,
      activeHabits.length,
      archivedHabits.length,
    ],
  );

  return (
    <AppPlatformProvider value={platformValue}>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        headerDateKey={headerDateKey}
        activeStreak={activeStreak}
        profileName={data.settings.profileName ?? 'Gogigi'}
        onOpenNewHabit={() => handleOpenNewHabit('morning')}
        showReminderBanner={showReminderBanner}
        remainingToday={remainingToday}
        onDismissReminder={dismissReminderBanner}
        storageError={storageError}
      >
        {activeTab === 'today' && (
          <TodayView
            habits={activeHabits}
            logs={data.logs}
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
            weekStartsOn={data.settings.weekStartsOn}
            onSelectDate={setSelectedDateKey}
            onToggleHabit={toggleHabit}
            onOpenNewHabit={() => handleOpenNewHabit('morning')}
            onEditHabit={handleEditHabit}
            onReorderHabit={reorderHabit}
            onLoadStarters={loadStarters}
          />
        )}

        {activeTab === 'streaks' && (
          <StatsView
            habits={activeHabits}
            archivedHabits={archivedHabits}
            logs={data.logs}
            todayKey={todayKey}
            weekStartsOn={data.settings.weekStartsOn}
            onToggleHabit={toggleHabit}
            onUnarchiveHabit={restoreHabit}
            onDeleteHabit={deleteHabit}
          />
        )}

        {activeTab === 'routines' && (
          <RoutinesView
            habits={activeHabits}
            logs={data.logs}
            todayKey={todayKey}
            weekStartsOn={data.settings.weekStartsOn}
            onToggleHabit={toggleHabit}
            onEditHabit={handleEditHabit}
            onReorderHabit={reorderHabit}
            onAddInWindow={handleOpenNewHabit}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={data.settings}
            canInstallPwa={Boolean(installPromptReady(canInstallPwa))}
            onInstallPwa={installPwa}
            onUpdateSettings={updateSettings}
            onExportJson={handleExportJson}
            onImportJson={importData}
            onResetAll={handleResetAll}
          />
        )}
      </AppShell>

      <HabitModal
        key={editingHabit?.id ?? (modalOpen ? `new-${defaultModalTime}` : 'new-closed')}
        isOpen={modalOpen}
        editingHabit={editingHabit}
        defaultTimeOfDay={defaultModalTime}
        onClose={handleCloseModal}
        onSave={handleSaveHabit}
        onArchive={archiveHabit}
        onDelete={deleteHabit}
      />
    </AppPlatformProvider>
  );
}

function installPromptReady(canInstallPwa: boolean): boolean {
  return canInstallPwa;
}

export default App;

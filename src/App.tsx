import { useCallback, useMemo, useState } from 'react';
import type { ActiveTab, Habit, HabitTimeOfDay, ThemeMode } from './types/habit';
import { getTodayKey } from './utils/dates';
import { calculateDailyMomentumStreak, isHabitCompleted } from './utils/habits';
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
import { MascotCelebration } from './components/MascotCelebration';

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
    swapHabitOrder,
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
  const [celebrationId, setCelebrationId] = useState(0);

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

  const handleToggleHabit = useCallback(
    (habitId: string, dateKey: string) => {
      const wasCompleted = isHabitCompleted(data.logs, dateKey, habitId);
      toggleHabit(habitId, dateKey);
      if (!wasCompleted) {
        setCelebrationId((n) => n + 1);
      }
    },
    [data.logs, toggleHabit],
  );

  const handleClearCelebration = useCallback(() => {
    setCelebrationId(0);
  }, []);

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
            onToggleHabit={handleToggleHabit}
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
            onToggleHabit={handleToggleHabit}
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
            onToggleHabit={handleToggleHabit}
            onEditHabit={handleEditHabit}
            onSwapHabits={swapHabitOrder}
            onAddInWindow={handleOpenNewHabit}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={data.settings}
            canInstallPwa={canInstallPwa}
            onInstallPwa={installPwa}
            onUpdateSettings={updateSettings}
            onExportJson={handleExportJson}
            onImportJson={importData}
            onResetAll={handleResetAll}
          />
        )}
      </AppShell>

      <MascotCelebration triggerId={celebrationId} onComplete={handleClearCelebration} />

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

export default App;

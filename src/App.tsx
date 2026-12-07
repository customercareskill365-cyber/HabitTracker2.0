import { useCallback, useMemo, useState } from 'react';
import type { ActiveTab, Habit, ThemeMode } from './types/habit';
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
import { CalendarView } from './components/CalendarView';
import { StatsView } from './components/StatsView';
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

  const handleThemeChange = useCallback(
    (theme: ThemeMode) => {
      updateSettings({ theme });
    },
    [updateSettings],
  );

  const { resolvedTheme, toggleQuickTheme } = useTheme(data.settings.theme, handleThemeChange);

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

  const handleOpenNewHabit = useCallback(() => {
    setEditingHabit(null);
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
        resolvedTheme={resolvedTheme}
        onQuickThemeToggle={toggleQuickTheme}
        onOpenNewHabit={handleOpenNewHabit}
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
            onOpenNewHabit={handleOpenNewHabit}
            onEditHabit={handleEditHabit}
            onReorderHabit={reorderHabit}
            onLoadStarters={loadStarters}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            habits={activeHabits}
            logs={data.logs}
            todayKey={todayKey}
            weekStartsOn={data.settings.weekStartsOn}
            onToggleHabit={toggleHabit}
          />
        )}

        {activeTab === 'stats' && (
          <StatsView
            habits={activeHabits}
            archivedHabits={archivedHabits}
            logs={data.logs}
            todayKey={todayKey}
            weekStartsOn={data.settings.weekStartsOn}
            onUnarchiveHabit={restoreHabit}
            onDeleteHabit={deleteHabit}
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

      <HabitModal
        key={editingHabit?.id ?? (modalOpen ? 'new-open' : 'new-closed')}
        isOpen={modalOpen}
        editingHabit={editingHabit}
        onClose={handleCloseModal}
        onSave={handleSaveHabit}
        onArchive={archiveHabit}
        onDelete={deleteHabit}
      />
    </AppPlatformProvider>
  );
}

export default App;

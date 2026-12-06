import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, Bell, CalendarDays, CheckSquare, Moon, Plus, Settings, Sun } from 'lucide-react';
import type { ActiveTab, AppSettings, GogigiData, Habit, HabitColorId, HabitIconId } from './types/habit';
import { getTodayKey } from './utils/dates';
import { isHabitCompleted } from './utils/habits';
import {
  DEFAULT_DATA,
  exportGogigiJson,
  generateId,
  loadGogigiData,
  parseGogigiImport,
  saveGogigiData,
  STARTER_HABITS,
} from './utils/storage';
import { TodayView } from './components/TodayView';
import { CalendarView } from './components/CalendarView';
import { StatsView } from './components/StatsView';
import { SettingsView } from './components/SettingsView';
import { HabitModal } from './components/HabitModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [data, setData] = useState<GogigiData>(() => loadGogigiData());
  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getTodayKey());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [reminderBannerDismissed, setReminderBannerDismissed] = useState(false);

  // Persist data changes
  useEffect(() => {
    saveGogigiData(data);
  }, [data]);

  // Apply theme (light / dark / system)
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const useDark =
        data.settings.theme === 'dark' ||
        (data.settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', useDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [data.settings.theme]);

  // Capture PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const activeHabits = useMemo(
    () =>
      data.habits
        .filter((h) => !h.archived)
        .sort((a, b) => a.order - b.order),
    [data.habits],
  );

  const archivedHabits = useMemo(
    () => data.habits.filter((h) => h.archived),
    [data.habits],
  );

  const [currentMins, setCurrentMins] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      setCurrentMins(now.getHours() * 60 + now.getMinutes());
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Check if reminder banner should show (when enabled, time has passed today, and habits remain unchecked)
  const todayKey = getTodayKey();
  const remainingToday = activeHabits.filter((h) => !isHabitCompleted(data.logs, todayKey, h.id)).length;
  const showReminderBanner = useMemo(() => {
    if (!data.settings.reminderEnabled || reminderBannerDismissed || remainingToday === 0) {
      return false;
    }
    const [hh, mm] = data.settings.reminderTime.split(':').map(Number);
    const targetMins = (hh || 9) * 60 + (mm || 0);
    return currentMins >= targetMins;
  }, [data.settings.reminderEnabled, data.settings.reminderTime, reminderBannerDismissed, remainingToday, currentMins]);

  // Fire browser notification once per day when reminder time is reached while open
  useEffect(() => {
    if (!showReminderBanner) return;
    const notifiedKey = `gogigi_notified_${todayKey}`;
    if (localStorage.getItem(notifiedKey)) return;

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('GOGIGI Habit Reminder', {
          body: `You have ${remainingToday} target habit${remainingToday > 1 ? 's' : ''} left to check off today!`,
          icon: '/pwa-192x192.png',
        });
        localStorage.setItem(notifiedKey, '1');
      } catch {
        // Ignore if notification constructor is blocked in this context
      }
    }
  }, [showReminderBanner, remainingToday, todayKey]);

  const handleToggleHabit = (habitId: string, dateKey: string) => {
    setData((prev) => {
      const dayMap = { ...(prev.logs[dateKey] ?? {}) };
      if (dayMap[habitId]) {
        delete dayMap[habitId];
      } else {
        dayMap[habitId] = true;
      }
      const nextLogs = { ...prev.logs };
      if (Object.keys(dayMap).length === 0) {
        delete nextLogs[dateKey];
      } else {
        nextLogs[dateKey] = dayMap;
      }
      return { ...prev, logs: nextLogs };
    });
  };

  const handleSaveHabit = (payload: {
    name: string;
    description: string;
    icon: HabitIconId;
    color: HabitColorId;
    targetDaysPerWeek: number;
  }) => {
    setData((prev) => {
      if (editingHabit) {
        return {
          ...prev,
          habits: prev.habits.map((h) =>
            h.id === editingHabit.id
              ? {
                  ...h,
                  name: payload.name,
                  description: payload.description || undefined,
                  icon: payload.icon,
                  color: payload.color,
                  targetDaysPerWeek: payload.targetDaysPerWeek,
                }
              : h,
          ),
        };
      }

      const maxOrder = prev.habits.reduce((m, h) => Math.max(m, h.order), -1);
      const newHabit: Habit = {
        id: generateId(),
        name: payload.name,
        description: payload.description || undefined,
        icon: payload.icon,
        color: payload.color,
        targetDaysPerWeek: payload.targetDaysPerWeek,
        order: maxOrder + 1,
        archived: false,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        habits: [...prev.habits, newHabit],
      };
    });
    setEditingHabit(null);
  };

  const handleArchiveHabit = (habitId: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === habitId ? { ...h, archived: true } : h)),
    }));
  };

  const handleUnarchiveHabit = (habitId: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === habitId ? { ...h, archived: false } : h)),
    }));
  };

  const handleDeleteHabit = (habitId: string) => {
    setData((prev) => {
      const nextLogs: GogigiData['logs'] = {};
      for (const [dKey, dayMap] of Object.entries(prev.logs)) {
        const copy = { ...dayMap };
        delete copy[habitId];
        if (Object.keys(copy).length > 0) {
          nextLogs[dKey] = copy;
        }
      }
      return {
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        logs: nextLogs,
      };
    });
  };

  const handleMoveHabit = (habitId: string, direction: 'up' | 'down') => {
    const idx = activeHabits.findIndex((h) => h.id === habitId);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= activeHabits.length) return;

    const reordered = [...activeHabits];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    const orderMap = new Map<string, number>();
    reordered.forEach((h, i) => orderMap.set(h.id, i));

    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        orderMap.has(h.id) ? { ...h, order: orderMap.get(h.id)! } : h,
      ),
    }));
  };

  const handleLoadStarters = () => {
    setData((prev) => {
      const baseOrder = prev.habits.length;
      const created: Habit[] = STARTER_HABITS.map((s, i) => ({
        ...s,
        id: generateId(),
        order: baseOrder + i,
        archived: false,
        createdAt: new Date().toISOString(),
      }));
      return {
        ...prev,
        habits: [...prev.habits, ...created],
      };
    });
  };

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleQuickThemeToggle = () => {
    const isDark = document.documentElement.classList.contains('dark');
    handleUpdateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleImportJson = (jsonText: string) => {
    const imported = parseGogigiImport(jsonText);
    setData(imported);
  };

  const handleResetAll = () => {
    setData(DEFAULT_DATA);
    setSelectedDateKey(getTodayKey());
  };

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'today', label: 'Today', icon: <CheckSquare className="w-5 h-5" /> },
    { id: 'calendar', label: 'Calendar', icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'stats', label: 'Stats', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-slate-50/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/80">
        <div className="max-w-lg mx-auto px-4 h-15 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/pwa-192x192.png"
              alt="GOGIGI"
              className="w-8 h-8 rounded-xl shadow-xs"
            />
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                GOGIGI
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Daily Target Habits
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickThemeToggle}
              aria-label="Toggle theme"
              className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Sun className="w-4 h-4 hidden dark:block" />
              <Moon className="w-4 h-4 block dark:hidden" />
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingHabit(null);
                setModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-emerald-500/25 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 pt-4 pb-24">
        {showReminderBanner && (
          <div className="mb-4 p-3 rounded-2xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-200">
              <Bell className="w-4 h-4 shrink-0" />
              <p className="text-xs font-semibold">
                {remainingToday} habit{remainingToday > 1 ? 's' : ''} left to check off today!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReminderBannerDismissed(true)}
              className="text-xs font-bold text-amber-700 dark:text-amber-300 hover:underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'today' && (
          <TodayView
            habits={activeHabits}
            logs={data.logs}
            selectedDateKey={selectedDateKey}
            weekStartsOn={data.settings.weekStartsOn}
            onSelectDate={setSelectedDateKey}
            onToggleHabit={handleToggleHabit}
            onOpenNewHabit={() => {
              setEditingHabit(null);
              setModalOpen(true);
            }}
            onEditHabit={(habit) => {
              setEditingHabit(habit);
              setModalOpen(true);
            }}
            onMoveHabit={handleMoveHabit}
            onLoadStarters={handleLoadStarters}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            habits={activeHabits}
            logs={data.logs}
            weekStartsOn={data.settings.weekStartsOn}
            onToggleHabit={handleToggleHabit}
          />
        )}

        {activeTab === 'stats' && (
          <StatsView
            habits={activeHabits}
            archivedHabits={archivedHabits}
            logs={data.logs}
            weekStartsOn={data.settings.weekStartsOn}
            onUnarchiveHabit={handleUnarchiveHabit}
            onDeleteHabit={handleDeleteHabit}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={data.settings}
            canInstallPwa={Boolean(installPrompt)}
            onInstallPwa={handleInstallPwa}
            onUpdateSettings={handleUpdateSettings}
            onExportJson={() => exportGogigiJson(data)}
            onImportJson={handleImportJson}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 inset-x-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-lg border-t border-slate-200/80 dark:border-slate-800 pb-safe"
      >
        <div className="max-w-lg mx-auto px-2 pt-1.5 grid grid-cols-4 gap-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-semibold mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Create / Edit Habit Modal */}
      <HabitModal
        key={editingHabit?.id ?? (modalOpen ? 'new-open' : 'new-closed')}
        isOpen={modalOpen}
        editingHabit={editingHabit}
        onClose={() => {
          setModalOpen(false);
          setEditingHabit(null);
        }}
        onSave={handleSaveHabit}
        onArchive={handleArchiveHabit}
        onDelete={handleDeleteHabit}
      />
    </div>
  );
}

export default App;

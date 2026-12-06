import React, { useRef, useState } from 'react';
import { Bell, Download, Monitor, Moon, Smartphone, Sun, Trash2, Upload } from 'lucide-react';
import type { AppSettings, ThemeMode } from '../types/habit';

interface SettingsViewProps {
  settings: AppSettings;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
  onResetAll: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  canInstallPwa,
  onInstallPwa,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onResetAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleToggleReminder = async () => {
    if (!settings.reminderEnabled) {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
      onUpdateSettings({ reminderEnabled: true });
    } else {
      onUpdateSettings({ reminderEnabled: false });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportJson(String(reader.result ?? ''));
        setImportMessage('Backup restored successfully.');
      } catch {
        setImportMessage('Could not read backup file. Please select a valid GOGIGI JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const themes: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { id: 'light', label: 'Light', icon: <Sun className="w-4 h-4" /> },
    { id: 'dark', label: 'Dark', icon: <Moon className="w-4 h-4" /> },
    { id: 'system', label: 'System', icon: <Monitor className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-4">
      {/* PWA Install Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Install GOGIGI App
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {canInstallPwa
                  ? 'Add GOGIGI to your home screen for instant offline access.'
                  : 'Works offline! Use your browser menu ("Add to Home Screen" or "Install App") to install.'}
              </p>
            </div>
          </div>
          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              Install
            </button>
          )}
        </div>
      </div>

      {/* Appearance & Calendar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
            Appearance
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {themes.map((t) => {
              const active = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: t.id })}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Week Starts On
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Used for weekly targets and calendar
            </p>
          </div>
          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => onUpdateSettings({ weekStartsOn: 1 })}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                settings.weekStartsOn === 1
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Mon
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ weekStartsOn: 0 })}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                settings.weekStartsOn === 0
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Sun
            </button>
          </div>
        </div>
      </div>

      {/* Daily Reminder */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Daily Reminder
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Browser notification & in-app nudge
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.reminderEnabled}
            onClick={handleToggleReminder}
            className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer ${
              settings.reminderEnabled ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                settings.reminderEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {settings.reminderEnabled && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <label htmlFor="reminder-time" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Reminder Time
            </label>
            <input
              id="reminder-time"
              type="time"
              value={settings.reminderTime}
              onChange={(e) => onUpdateSettings({ reminderTime: e.target.value })}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-mono-num text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
            />
          </div>
        )}
      </div>

      {/* Backup & Data */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Backup & Data (Local-First)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Your habits and history are stored locally on this device. Export a JSON backup anytime.
        </p>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onExportJson}
            className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {importMessage && (
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {importMessage}
          </p>
        )}

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Reset All Data
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

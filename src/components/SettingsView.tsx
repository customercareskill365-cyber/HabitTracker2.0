import { useRef, useState } from 'react';
import {
  Bell,
  Download,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppSettings, ThemeMode } from '../types/habit';
import { useAppPlatform } from '../hooks/AppPlatformContext';
import { parseGogigiImport } from '../utils/storage';

export interface SettingsViewProps {
  settings: AppSettings;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
  onResetAll: () => void;
}

export function SettingsView({
  settings,
  canInstallPwa,
  onInstallPwa,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onResetAll,
}: SettingsViewProps) {
  const {
    notificationPermission,
    requestNotificationPermission,
    isPwaInstalled,
    habitsCount,
    archivedCount,
  } = useAppPlatform();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImportJson, setPendingImportJson] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleToggleReminder = async () => {
    if (!settings.reminderEnabled) {
      if (notificationPermission === 'default') {
        await requestNotificationPermission();
      }
      onUpdateSettings({ reminderEnabled: true });
    } else {
      onUpdateSettings({ reminderEnabled: false });
    }
  };

  const applyImport = (jsonText: string) => {
    try {
      onImportJson(jsonText);
      setImportStatus({ type: 'success', text: 'Backup restored successfully.' });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not read backup file. Please select a valid GOGIGI JSON.';
      setImportStatus({ type: 'error', text: msg });
    } finally {
      setPendingImportJson(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result ?? '');
      try {
        parseGogigiImport(raw);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not read backup file. Please select a valid GOGIGI JSON.';
        setPendingImportJson(null);
        setImportStatus({ type: 'error', text: msg });
        return;
      }

      if (habitsCount + archivedCount > 0) {
        setPendingImportJson(raw);
        setImportStatus(null);
      } else {
        applyImport(raw);
      }
    };
    reader.readAsText(file);
  };

  const themes: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { id: 'dark', label: 'Dark', icon: <Moon className="w-4 h-4" aria-hidden="true" /> },
    { id: 'light', label: 'Light', icon: <Sun className="w-4 h-4" aria-hidden="true" /> },
    { id: 'system', label: 'System', icon: <Monitor className="w-4 h-4" aria-hidden="true" /> },
  ];

  const card = 'rounded-md bg-surface-container border border-outline-variant p-gutter-md md:p-gutter-lg';

  return (
    <div data-testid="settings-view" className="flex flex-col gap-gutter-md md:gap-gutter-lg">
      {/* PWA Install Card */}
      <section className={card}>
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-sm">
            <div className="w-10 h-10 rounded bg-surface-container-high border border-primary-container text-primary flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-title text-title-md text-on-surface">Install GOGIGI App</h2>
              <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                {isPwaInstalled
                  ? 'GOGIGI is installed and running in standalone offline mode.'
                  : canInstallPwa
                    ? 'Add GOGIGI to your home screen for instant offline access.'
                    : 'Offline-ready! Use your browser menu ("Add to Home Screen" or "Install App") to install.'}
              </p>
            </div>
          </div>

          {canInstallPwa && !isPwaInstalled && (
            <button
              type="button"
              data-testid="pwa-install-btn"
              onClick={onInstallPwa}
              className="shrink-0 px-gutter-md py-gutter-xs rounded bg-primary-container text-on-primary-container border border-primary hover:bg-primary hover:text-on-primary font-label text-label-md transition-colors duration-state-change cursor-pointer"
            >
              Install
            </button>
          )}
        </div>
      </section>

      {/* Profile, Appearance & Week Start */}
      <section className={`${card} flex flex-col gap-gutter-md`}>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="profile-name-input" className="font-title text-title-md text-on-surface">
            Display Name
          </label>
          <input
            id="profile-name-input"
            data-testid="profile-name-input"
            type="text"
            maxLength={40}
            value={settings.profileName ?? ''}
            placeholder="Gogigi"
            onChange={(e) => onUpdateSettings({ profileName: e.target.value })}
            onBlur={(e) => {
              const trimmed = e.target.value.trim();
              if (trimmed !== (settings.profileName ?? '')) {
                onUpdateSettings({ profileName: trimmed });
              }
            }}
            className="w-full rounded bg-surface-container-lowest border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
          />
          <p className="font-label text-label-sm text-outline">
            Shown in the desktop sidebar. Leave blank to display Gogigi.
          </p>
        </div>

        <div className="pt-gutter-md border-t border-outline-variant flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-on-surface">Appearance</h2>
          <div className="grid grid-cols-3 gap-gutter-sm">
            {themes.map((t) => {
              const active = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`theme-option-${t.id}`}
                  aria-pressed={active}
                  onClick={() => onUpdateSettings({ theme: t.id })}
                  className={`py-gutter-sm px-gutter-md rounded border font-label text-label-md flex items-center justify-center gap-gutter-xs transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
                    active
                      ? 'bg-primary-container text-on-primary-container border-primary'
                      : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-md">
          <div>
            <p className="font-title text-title-md text-on-surface">Week Starts On</p>
            <p className="font-body text-body-md text-on-surface-variant">
              Used for weekly targets and calendar
            </p>
          </div>
          <div className="flex rounded bg-surface-container-lowest border border-outline-variant p-1 gap-1">
            <button
              type="button"
              data-testid="week-start-mon"
              aria-pressed={settings.weekStartsOn === 1}
              onClick={() => onUpdateSettings({ weekStartsOn: 1 })}
              className={`px-gutter-md py-1 rounded-sm font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                settings.weekStartsOn === 1
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Mon
            </button>
            <button
              type="button"
              data-testid="week-start-sun"
              aria-pressed={settings.weekStartsOn === 0}
              onClick={() => onUpdateSettings({ weekStartsOn: 0 })}
              className={`px-gutter-md py-1 rounded-sm font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                settings.weekStartsOn === 0
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Sun
            </button>
          </div>
        </div>
      </section>

      {/* Daily Reminder */}
      <section className={`${card} flex flex-col gap-gutter-sm`}>
        <div className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded bg-surface-container-high border border-neon-cobalt text-secondary flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="font-title text-title-md text-on-surface">Daily Reminder</p>
              <p className="font-body text-body-md text-on-surface-variant">
                Browser notification &amp; in-app nudge
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            data-testid="reminder-toggle"
            aria-label="Toggle daily reminder"
            aria-checked={settings.reminderEnabled}
            onClick={handleToggleReminder}
            className={`w-12 h-7 rounded-full border transition-colors duration-state-change p-1 cursor-pointer ${
              settings.reminderEnabled
                ? 'bg-primary-container border-primary'
                : 'bg-surface-container-lowest border-outline-variant'
            }`}
          >
            <span
              className={`block w-4.5 h-4.5 rounded-full transition-transform duration-state-change ${
                settings.reminderEnabled
                  ? 'translate-x-5 bg-on-primary'
                  : 'translate-x-0 bg-outline'
              }`}
            />
          </button>
        </div>

        {settings.reminderEnabled && (
          <div className="flex items-center justify-between pt-gutter-sm border-t border-outline-variant">
            <label htmlFor="reminder-time" className="font-label text-label-md text-on-surface">
              Reminder Time
            </label>
            <input
              id="reminder-time"
              data-testid="reminder-time-input"
              type="time"
              value={settings.reminderTime}
              onChange={(e) => onUpdateSettings({ reminderTime: e.target.value })}
              className="px-gutter-md py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            />
          </div>
        )}

        {settings.reminderEnabled &&
          (notificationPermission === 'denied' || notificationPermission === 'unsupported') && (
            <p
              data-testid="reminder-permission-warning"
              className="rounded bg-error-container border border-error px-gutter-sm py-gutter-xs font-body text-body-md text-on-error-container"
            >
              {notificationPermission === 'denied'
                ? 'Browser notifications are blocked for this site. In-app reminder banners will still appear.'
                : 'Browser notifications are unsupported here. In-app reminder banners will still appear.'}
            </p>
          )}
      </section>

      {/* Backup & Data */}
      <section className={`${card} flex flex-col gap-gutter-sm`}>
        <h2 className="font-title text-title-md text-on-surface">Backup &amp; Data (Local-First)</h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Your habits and history are stored locally on this device. Export a JSON backup anytime.
        </p>

        <div className="flex gap-gutter-sm">
          <button
            type="button"
            data-testid="export-json-btn"
            onClick={onExportJson}
            className="flex-1 py-gutter-sm px-gutter-md rounded bg-surface-container-high border border-outline-variant hover:border-primary hover:text-primary text-on-surface font-label text-label-md flex items-center justify-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 py-gutter-sm px-gutter-md rounded bg-surface-container-high border border-outline-variant hover:border-primary hover:text-primary text-on-surface font-label text-label-md flex items-center justify-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            data-testid="import-json-input"
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {pendingImportJson && (
          <div className="rounded bg-surface-container-high border border-primary-container p-gutter-sm flex flex-col gap-gutter-xs">
            <p className="font-body text-body-md text-on-surface">
              Importing will replace your current {habitsCount + archivedCount} habit(s) and logs.
              Continue?
            </p>
            <div className="flex gap-gutter-sm">
              <button
                type="button"
                data-testid="import-cancel-btn"
                onClick={() => setPendingImportJson(null)}
                className="flex-1 py-1.5 rounded bg-surface-container border border-outline-variant text-on-surface-variant font-label text-label-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="import-confirm-btn"
                onClick={() => applyImport(pendingImportJson)}
                className="flex-1 py-1.5 rounded bg-primary-container border border-primary text-on-primary-container font-label text-label-md cursor-pointer"
              >
                Replace &amp; Restore
              </button>
            </div>
          </div>
        )}

        {importStatus && (
          <p
            data-testid="import-status-message"
            data-status={importStatus.type}
            className={`rounded border px-gutter-sm py-gutter-xs font-body text-body-md ${
              importStatus.type === 'error'
                ? 'bg-error-container border-error text-on-error-container'
                : 'bg-surface-container-high border-secondary text-secondary'
            }`}
          >
            {importStatus.text}
          </p>
        )}

        <div className="pt-gutter-sm border-t border-outline-variant">
          {!confirmReset ? (
            <button
              type="button"
              data-testid="reset-all-btn"
              onClick={() => setConfirmReset(true)}
              className="w-full py-gutter-sm rounded bg-error-container border border-error text-on-error-container font-label text-label-md flex items-center justify-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Reset All Data
            </button>
          ) : (
            <div className="flex gap-gutter-sm">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-gutter-sm rounded bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="reset-all-confirm-btn"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="flex-1 py-gutter-sm rounded bg-error border border-error text-on-error font-label text-label-md cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

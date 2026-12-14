import React, {useState} from 'react';
import {
  Check,
  Globe,
  Info,
  Lock,
  Moon,
  Palette,
  PenTool,
  ShieldAlert,
  Sun,
  Trash2,
} from 'lucide-react';
import type {TranslationStrings} from '../i18n/translations';
import type {AppSettings, ColorTheme, LanguageCode} from '../types/pdf';
import {hashPinSync} from '../utils/pdfGeometry';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsViewProps {
  t: TranslationStrings;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onClearSignatures: () => Promise<void>;
  onClearAllRecentPdfs: () => Promise<void>;
  onAddSamplePdf: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  t,
  settings,
  onUpdateSettings,
  onClearSignatures,
  onClearAllRecentPdfs,
  onAddSamplePdf,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [pinStatus, setPinStatus] = useState<string | null>(null);
  const [storageFeedback, setStorageFeedback] = useState<string | null>(null);
  const [confirmClearPdfs, setConfirmClearPdfs] = useState(false);

  const themes: Array<{id: ColorTheme; label: string; swatch: string}> = [
    {id: 'indigo', label: t.themeIndigo, swatch: '#3b5bdb'},
    {id: 'emerald', label: t.themeEmerald, swatch: '#0f766e'},
    {id: 'crimson', label: t.themeCrimson, swatch: '#b91c1c'},
    {id: 'amber', label: t.themeAmber, swatch: '#b45309'},
    {id: 'plum', label: t.themePlum, swatch: '#6d28d9'},
  ];

  const languages: Array<{id: LanguageCode; label: string}> = [
    {id: 'en', label: t.languageEnglish},
    {id: 'ku', label: t.languageKurdish},
  ];

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput.trim())) {
      setPinStatus(t.pinMismatch);
      return;
    }
    onUpdateSettings({
      requirePinToSign: true,
      signingPinHash: hashPinSync(pinInput.trim()),
    });
    setPinInput('');
    setPinStatus(t.pinSaved);
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4 pb-24 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/Gemini_Generated_Image_26m46o26m46o26m4_0bee538e.jpeg"
            alt={t.appName}
            className="h-11 w-11 rounded-xl object-cover shadow-sm shrink-0"
          />
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {t.settingsTitle}
            </h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.appName} · {t.versionLabel}
            </p>
          </div>
        </div>
        <PWAInstallButton t={t} />
      </div>

      {/* Appearance: Dark Mode + Color Theme */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
        <div className="flex items-center justify-between gap-4 p-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl accent-soft-bg accent-text">
              {settings.darkMode ? (
                <Moon className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Sun className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.darkMode}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.darkModeDesc}</p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.darkMode}
            aria-label={t.darkMode}
            onClick={() => onUpdateSettings({darkMode: !settings.darkMode})}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              settings.darkMode ? 'accent-bg' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                settings.darkMode
                  ? 'translate-x-6 rtl:-translate-x-6'
                  : 'translate-x-1 rtl:-translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="p-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl accent-soft-bg accent-text">
              <Palette className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.colorTheme}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.colorThemeDesc}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {themes.map((theme) => {
              const selected = settings.colorTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onUpdateSettings({colorTheme: theme.id})}
                  aria-pressed={selected}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? 'accent-border accent-soft-bg text-slate-900 dark:text-slate-100'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                    style={{backgroundColor: theme.swatch}}
                  >
                    {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                  </span>
                  <span className="truncate">{theme.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Language Option: English & Kurdish */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl accent-soft-bg accent-text">
            <Globe className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.languageSection}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.languageLabel}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {languages.map((lang) => {
            const active = settings.language === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => onUpdateSettings({language: lang.id})}
                aria-pressed={active}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'accent-bg border-transparent text-white'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {active && <Check className="h-4 w-4" aria-hidden="true" />}
                <span>{lang.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Signature Security & Default Signer */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div>
          <label
            htmlFor="default-signer-name"
            className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5"
          >
            <PenTool className="h-4 w-4 accent-text" aria-hidden="true" />
            <span>{t.defaultSignerName}</span>
          </label>
          <input
            id="default-signer-name"
            type="text"
            value={settings.defaultSignerName ?? ''}
            onChange={(e) => onUpdateSettings({defaultSignerName: e.target.value})}
            placeholder={t.defaultSignerNamePlaceholder}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 pt-4 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl accent-soft-bg accent-text">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.requirePinToSign}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.requirePinDesc}</p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.requirePinToSign}
            aria-label={t.requirePinToSign}
            onClick={() => {
              if (settings.requirePinToSign) {
                onUpdateSettings({requirePinToSign: false});
              } else if (settings.signingPinHash) {
                onUpdateSettings({requirePinToSign: true});
              } else {
                setPinStatus(t.enterPinPrompt);
              }
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              settings.requirePinToSign ? 'accent-bg' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                settings.requirePinToSign
                  ? 'translate-x-6 rtl:-translate-x-6'
                  : 'translate-x-1 rtl:-translate-x-1'
              }`}
            />
          </button>
        </div>

        <form onSubmit={handleSavePin} className="flex flex-wrap items-center gap-2">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder={t.enterPinPrompt}
            aria-label={t.enterPinPrompt}
            className="min-h-[44px] flex-1 min-w-[160px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="min-h-[44px] rounded-xl accent-bg px-4 py-2 text-sm font-semibold text-white whitespace-nowrap"
          >
            {settings.signingPinHash ? t.changePin : t.setPin}
          </button>
        </form>
        {pinStatus && (
          <p className="text-xs font-medium accent-text" role="status">
            {pinStatus}
          </p>
        )}
      </section>

      {/* Local Library Tools */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.storageSection}
          </h3>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            {t.versionLabel}
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={async () => {
              await onAddSamplePdf();
              setStorageFeedback(t.loadSamplePdf);
            }}
            className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {t.restoreSampleDoc}
          </button>
          <button
            type="button"
            onClick={async () => {
              await onClearSignatures();
              setStorageFeedback(t.clearSavedSignatures);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/50 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>{t.clearSavedSignatures}</span>
          </button>

          {!confirmClearPdfs ? (
            <button
              type="button"
              onClick={() => setConfirmClearPdfs(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/50 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.clearAllRecentPdfs}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onClearAllRecentPdfs();
                  setConfirmClearPdfs(false);
                  setStorageFeedback(t.clearedRecentPdfs);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <Check className="h-4 w-4" />
                <span>{t.confirmClearAll}</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearPdfs(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-sm font-medium text-slate-600 dark:text-slate-300"
              >
                {t.close}
              </button>
            </div>
          )}
        </div>
        {storageFeedback && (
          <p className="text-xs text-slate-500 dark:text-slate-400" role="status">
            {storageFeedback}
          </p>
        )}
      </section>

      {/* About & Credit Section */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl accent-soft-bg accent-text">
              <Info className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.appName} · {t.versionLabel}
              </p>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.createdByText}
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
            0.2.5
          </span>
        </div>
      </section>
    </div>
  );
};

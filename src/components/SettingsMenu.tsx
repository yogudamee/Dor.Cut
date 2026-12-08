import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Settings, X } from 'lucide-react';
import { ExportFormat } from '../types/editor';
import { EXPORT_FORMATS } from '../utils/filterPresets';
import { StudioPreferences } from '../utils/preferences';
import { LOCALE_OPTIONS } from '../i18n/translations';
import { useI18n } from '../i18n/I18nContext';

interface SettingsMenuProps {
  preferences: StudioPreferences;
  onUpdatePreferences: (patch: Partial<StudioPreferences>) => void;
  onResetPreferences: () => void;
}

export const SettingsMenu: React.FC<SettingsMenuProps> = ({
  preferences,
  onUpdatePreferences,
  onResetPreferences,
}) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        data-testid="settings-gear-btn"
        aria-label={t.settingsAria}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
          open
            ? 'bg-zinc-800 border-amber-400/60 text-amber-300'
            : 'bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800'
        }`}
      >
        <Settings className="w-4 h-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t.settingsTitle}
          data-testid="settings-popover"
          className="absolute right-0 mt-2 w-72 sm:w-80 rounded-xl bg-[#151922] border border-zinc-800 shadow-2xl p-4 z-50 text-xs text-zinc-200"
        >
          <div className="flex items-center justify-between pb-3 border-b border-zinc-800/90">
            <h2 className="text-sm font-semibold text-zinc-100">{t.settingsTitle}</h2>
            <button
              type="button"
              aria-label={t.close}
              onClick={() => setOpen(false)}
              className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-4 pt-3.5">
            {/* Language selector */}
            <div>
              <span className="block text-[11px] font-medium text-zinc-400 mb-2">
                {t.settingsLanguage}
              </span>
              <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={t.settingsLanguage}>
                {LOCALE_OPTIONS.map((opt) => {
                  const active = preferences.locale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdatePreferences({ locale: opt.id })}
                      className={`py-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-zinc-950 font-semibold'
                          : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-zinc-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Default Export Format */}
            <div className="pt-3 border-t border-zinc-800/80">
              <span className="block text-[11px] font-medium text-zinc-400 mb-2">
                {t.settingsDefaultFormat}
              </span>
              <div
                className="grid grid-cols-5 gap-1"
                role="group"
                aria-label={t.settingsDefaultFormat}
              >
                {EXPORT_FORMATS.map((fmt) => {
                  const active = preferences.defaultFormat === fmt.format;
                  return (
                    <button
                      key={fmt.format}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onUpdatePreferences({ defaultFormat: fmt.format as ExportFormat })
                      }
                      className={`py-1.5 px-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-zinc-800'
                      }`}
                    >
                      {fmt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Default Export Quality */}
            <div className="pt-3 border-t border-zinc-800/80">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="settings-default-quality" className="text-[11px] font-medium text-zinc-400">
                  {t.settingsDefaultQuality}
                </label>
                <span className="font-mono-num text-amber-300 font-semibold">
                  {preferences.defaultQuality}%
                </span>
              </div>
              <input
                id="settings-default-quality"
                type="range"
                min={50}
                max={100}
                step={5}
                value={preferences.defaultQuality}
                onChange={(e) =>
                  onUpdatePreferences({ defaultQuality: Number(e.target.value) })
                }
                className="studio-slider w-full"
              />
            </div>

            {/* Workspace & Export Toggles */}
            <div className="pt-3 border-t border-zinc-800/80 flex flex-col gap-2.5">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-zinc-200">{t.settingsCropGrid}</span>
                <input
                  type="checkbox"
                  checked={preferences.showCropGrid}
                  onChange={(e) =>
                    onUpdatePreferences({ showCropGrid: e.target.checked })
                  }
                  className="w-4 h-4 rounded accent-amber-400 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-zinc-200">{t.settingsFilenameSuffix}</span>
                <input
                  type="checkbox"
                  checked={preferences.appendEditedSuffix}
                  onChange={(e) =>
                    onUpdatePreferences({ appendEditedSuffix: e.target.checked })
                  }
                  className="w-4 h-4 rounded accent-amber-400 cursor-pointer"
                />
              </label>
            </div>

            {/* Reset Defaults */}
            <div className="pt-3 border-t border-zinc-800/80 flex justify-end">
              <button
                type="button"
                onClick={onResetPreferences}
                className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-amber-300 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{t.settingsResetDefaults}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

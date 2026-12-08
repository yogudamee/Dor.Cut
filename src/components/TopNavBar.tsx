import React from 'react';
import { Upload } from 'lucide-react';
import { WorkspaceTab } from '../types/editor';
import { StudioPreferences } from '../utils/preferences';
import { useI18n } from '../i18n/I18nContext';
import { SettingsMenu } from './SettingsMenu';

interface TopNavBarProps {
  activeTab: WorkspaceTab;
  preferences: StudioPreferences;
  onSelectTab: (tab: WorkspaceTab) => void;
  onTriggerUpload: () => void;
  onUpdatePreferences: (patch: Partial<StudioPreferences>) => void;
  onResetPreferences: () => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({
  activeTab,
  preferences,
  onSelectTab,
  onTriggerUpload,
  onUpdatePreferences,
  onResetPreferences,
}) => {
  const { t } = useI18n();

  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: WorkspaceTab.Crop, label: t.tabCrop },
    { id: WorkspaceTab.Filters, label: t.tabFilters },
    { id: WorkspaceTab.Compress, label: t.tabExport },
  ];

  return (
    <header className="flex items-center justify-between gap-3 lg:gap-8 px-3.5 sm:px-5 h-14 bg-[#111318] border-b border-zinc-800/90 shrink-0">
      {/* Zone 1: Single text element wordmark */}
      <a
        href="#studio"
        onClick={(e) => {
          e.preventDefault();
          onSelectTab(WorkspaceTab.Crop);
        }}
        className="text-sm sm:text-base font-semibold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
      >
        {t.brand}
      </a>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav
        aria-label={t.navAria}
        className="flex items-center gap-3.5 sm:gap-7 overflow-x-auto no-scrollbar text-xs sm:text-sm font-medium min-w-0"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:text-amber-400 ${
                isActive
                  ? 'text-amber-400 font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-0.5 after:bg-amber-400'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Import CTA + Settings Gear */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onTriggerUpload}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 text-xs font-semibold text-zinc-950 bg-amber-400 hover:bg-amber-300 active:translate-y-px rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.importBtn}</span>
        </button>

        <SettingsMenu
          preferences={preferences}
          onUpdatePreferences={onUpdatePreferences}
          onResetPreferences={onResetPreferences}
        />
      </div>
    </header>
  );
};

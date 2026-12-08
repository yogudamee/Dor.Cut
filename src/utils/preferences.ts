import { ExportFormat } from '../types/editor';
import { Locale, isValidLocale } from '../i18n/translations';
import { clamp } from './imageMath';

export interface StudioPreferences {
  locale: Locale;
  defaultFormat: ExportFormat;
  defaultQuality: number; // 50 to 100
  showCropGrid: boolean;
  appendEditedSuffix: boolean;
}

export const PREFERENCES_STORAGE_KEY = 'dorcut_studio_preferences_v1';
export const LEGACY_PREFERENCES_STORAGE_KEY = 'lumacraft_studio_preferences_v1';

export const DEFAULT_PREFERENCES: StudioPreferences = {
  locale: 'en',
  defaultFormat: ExportFormat.JPEG,
  defaultQuality: 80,
  showCropGrid: true,
  appendEditedSuffix: true,
};

const VALID_FORMATS = new Set<string>(Object.values(ExportFormat));

export function detectBrowserLocale(lang?: string): Locale {
  if (!lang || typeof lang !== 'string') return 'en';
  const normalized = lang.trim().toLowerCase();
  if (
    normalized.startsWith('zh-tw') ||
    normalized.startsWith('zh-hk') ||
    normalized.startsWith('zh-mo') ||
    normalized.startsWith('zh-hant')
  ) {
    return 'zh-TW';
  }
  if (normalized.startsWith('zh')) {
    return 'zh-CN';
  }
  if (normalized.startsWith('ja')) {
    return 'ja';
  }
  return 'en';
}

export function parseStoredPreferences(raw: string | null): StudioPreferences {
  if (!raw) return { ...DEFAULT_PREFERENCES };
  try {
    const parsed = JSON.parse(raw) as Partial<StudioPreferences>;
    return {
      locale: isValidLocale(parsed.locale) ? parsed.locale : DEFAULT_PREFERENCES.locale,
      defaultFormat:
        typeof parsed.defaultFormat === 'string' && VALID_FORMATS.has(parsed.defaultFormat)
          ? (parsed.defaultFormat as ExportFormat)
          : DEFAULT_PREFERENCES.defaultFormat,
      defaultQuality:
        typeof parsed.defaultQuality === 'number' && Number.isFinite(parsed.defaultQuality)
          ? Math.round(clamp(parsed.defaultQuality, 50, 100))
          : DEFAULT_PREFERENCES.defaultQuality,
      showCropGrid:
        typeof parsed.showCropGrid === 'boolean'
          ? parsed.showCropGrid
          : DEFAULT_PREFERENCES.showCropGrid,
      appendEditedSuffix:
        typeof parsed.appendEditedSuffix === 'boolean'
          ? parsed.appendEditedSuffix
          : DEFAULT_PREFERENCES.appendEditedSuffix,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function loadPreferences(): StudioPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFERENCES };
  try {
    const currentRaw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (currentRaw !== null) {
      return parseStoredPreferences(currentRaw);
    }
    const legacyRaw = window.localStorage.getItem(LEGACY_PREFERENCES_STORAGE_KEY);
    if (legacyRaw !== null) {
      const migrated = parseStoredPreferences(legacyRaw);
      window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(migrated));
      window.localStorage.removeItem(LEGACY_PREFERENCES_STORAGE_KEY);
      return migrated;
    }
    return {
      ...DEFAULT_PREFERENCES,
      locale: detectBrowserLocale(window.navigator?.language),
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: StudioPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function formatExportFileName(
  sourceFileName: string,
  extension: string,
  appendEditedSuffix: boolean
): string {
  const baseName = sourceFileName.replace(/\.[^/.]+$/, '').trim() || 'dorcut-image';
  return appendEditedSuffix ? `${baseName}-edited.${extension}` : `${baseName}.${extension}`;
}

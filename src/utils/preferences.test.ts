import test from 'node:test';
import assert from 'node:assert/strict';
import { ExportFormat } from '../types/editor';
import { EXPORT_FORMATS, FILTER_PRESETS } from './filterPresets';
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  detectBrowserLocale,
  formatExportFileName,
  parseStoredPreferences,
} from './preferences';
import { LOCALE_OPTIONS, TRANSLATIONS } from '../i18n/translations';

test('default preferences use English locale and JPEG export format', () => {
  assert.equal(DEFAULT_PREFERENCES.locale, 'en');
  assert.equal(DEFAULT_PREFERENCES.defaultFormat, ExportFormat.JPEG);
  assert.equal(DEFAULT_PREFERENCES.defaultQuality, 80);
  assert.equal(DEFAULT_PREFERENCES.showCropGrid, true);
  assert.equal(DEFAULT_PREFERENCES.appendEditedSuffix, true);
});

test('EXPORT_FORMATS places JPEG first, PNG second, WebP in middle, then AVIF and BMP', () => {
  assert.deepEqual(
    EXPORT_FORMATS.map((f) => f.format),
    [
      ExportFormat.JPEG,
      ExportFormat.PNG,
      ExportFormat.WebP,
      ExportFormat.AVIF,
      ExportFormat.BMP,
    ]
  );
});

test('parseStoredPreferences falls back safely on malformed or out-of-range input', () => {
  assert.deepEqual(parseStoredPreferences(null), DEFAULT_PREFERENCES);
  assert.deepEqual(parseStoredPreferences('{bad json'), DEFAULT_PREFERENCES);

  const clamped = parseStoredPreferences(
    JSON.stringify({
      locale: 'zh-CN',
      defaultFormat: ExportFormat.PNG,
      defaultQuality: 120,
      showCropGrid: false,
      appendEditedSuffix: false,
    })
  );
  assert.equal(clamped.locale, 'zh-CN');
  assert.equal(clamped.defaultFormat, ExportFormat.PNG);
  assert.equal(clamped.defaultQuality, 100);
  assert.equal(clamped.showCropGrid, false);
  assert.equal(clamped.appendEditedSuffix, false);
});

test('formatExportFileName toggles -edited suffix cleanly', () => {
  assert.equal(formatExportFileName('sunset.png', 'jpg', true), 'sunset-edited.jpg');
  assert.equal(formatExportFileName('sunset.png', 'jpg', false), 'sunset.jpg');
  assert.equal(formatExportFileName('', 'webp', true), 'dorcut-image-edited.webp');
});

test('PREFERENCES_STORAGE_KEY uses Dor.Cut namespace and detectBrowserLocale maps locales', () => {
  assert.equal(PREFERENCES_STORAGE_KEY, 'dorcut_studio_preferences_v1');
  assert.equal(detectBrowserLocale('zh-CN'), 'zh-CN');
  assert.equal(detectBrowserLocale('zh-TW'), 'zh-TW');
  assert.equal(detectBrowserLocale('zh-HK'), 'zh-TW');
  assert.equal(detectBrowserLocale('ja-JP'), 'ja');
  assert.equal(detectBrowserLocale('en-US'), 'en');
  assert.equal(detectBrowserLocale(undefined), 'en');
});

test('all supported locales provide complete format descriptions, presets, and action labels', () => {
  for (const loc of LOCALE_OPTIONS) {
    const dict = TRANSLATIONS[loc.id];
    assert.ok(dict.brand.length > 0);
    assert.ok(dict.undo.length > 0);
    assert.ok(dict.redo.length > 0);
    assert.ok(dict.lockAspectAria.length > 0);
    assert.ok(dict.unlockAspectAria.length > 0);
    assert.ok(dict.presetsTitle.length > 0);
    for (const fmt of EXPORT_FORMATS) {
      assert.ok(dict.formatDescriptions[fmt.format].length > 0);
    }
    for (const preset of FILTER_PRESETS) {
      assert.ok(dict.presets[preset.id].length > 0);
    }
  }
});

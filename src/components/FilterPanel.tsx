import React from 'react';
import { RotateCcw } from 'lucide-react';
import { FilterAdjustments } from '../types/editor';
import {
  FILTER_PRESETS,
  buildPresetAdjustments,
  findMatchingPresetId,
} from '../utils/filterPresets';
import { isDefaultAdjustments } from '../utils/imageMath';
import { useI18n } from '../i18n/I18nContext';

interface FilterPanelProps {
  disabled?: boolean;
  adjustments: FilterAdjustments;
  onAdjustmentsChange: (next: FilterAdjustments, coalesceKey?: string) => void;
  onResetFilters: () => void;
}

interface SliderConfig {
  key: keyof FilterAdjustments;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
}

const TONE_SLIDERS: SliderConfig[] = [
  { key: 'brightness', min: 50, max: 150, step: 1, defaultValue: 100, unit: '%' },
  { key: 'contrast', min: 50, max: 150, step: 1, defaultValue: 100, unit: '%' },
  { key: 'exposure', min: -35, max: 35, step: 1, defaultValue: 0, unit: '' },
  { key: 'sharpen', min: 0, max: 100, step: 2, defaultValue: 0, unit: '' },
  { key: 'vignette', min: 0, max: 100, step: 2, defaultValue: 0, unit: '' },
];

const COLOR_SLIDERS: SliderConfig[] = [
  { key: 'saturation', min: 0, max: 200, step: 1, defaultValue: 100, unit: '%' },
  { key: 'temperature', min: -50, max: 50, step: 1, defaultValue: 0, unit: '' },
  { key: 'tint', min: -50, max: 50, step: 1, defaultValue: 0, unit: '' },
  { key: 'hueRotate', min: -180, max: 180, step: 2, defaultValue: 0, unit: '°' },
  { key: 'sepia', min: 0, max: 100, step: 2, defaultValue: 0, unit: '%' },
  { key: 'blur', min: 0, max: 10, step: 0.5, defaultValue: 0, unit: 'px' },
];

export const FilterPanel: React.FC<FilterPanelProps> = ({
  disabled = false,
  adjustments,
  onAdjustmentsChange,
  onResetFilters,
}) => {
  const { t } = useI18n();
  const modified = !isDefaultAdjustments(adjustments);
  const activePresetId = findMatchingPresetId(adjustments);

  const renderSliderGroup = (sliders: SliderConfig[]) => (
    <div className={`flex flex-col gap-4 ${disabled ? 'opacity-45' : ''}`}>
      {sliders.map((ctrl) => {
        const val = adjustments[ctrl.key];
        const isChanged = val !== ctrl.defaultValue;
        const formattedVal =
          ctrl.defaultValue === 0 && val > 0 ? `+${val}${ctrl.unit}` : `${val}${ctrl.unit}`;

        return (
          <div key={ctrl.key}>
            <div className="flex items-center justify-between mb-1.5 text-xs">
              <label
                htmlFor={`filter-${ctrl.key}`}
                className={isChanged ? 'text-amber-300 font-medium' : 'text-zinc-300'}
              >
                {t.sliders[ctrl.key]}
              </label>
              <span className="font-mono-num text-zinc-300">{formattedVal}</span>
            </div>
            <input
              id={`filter-${ctrl.key}`}
              type="range"
              disabled={disabled}
              min={ctrl.min}
              max={ctrl.max}
              step={ctrl.step}
              value={val}
              onDoubleClick={() => {
                if (disabled) return;
                onAdjustmentsChange({
                  ...adjustments,
                  [ctrl.key]: ctrl.defaultValue,
                });
              }}
              onChange={(e) =>
                onAdjustmentsChange(
                  {
                    ...adjustments,
                    [ctrl.key]: Number(e.target.value),
                  },
                  `filter:${ctrl.key}`
                )
              }
              className="studio-slider w-full disabled:cursor-not-allowed"
            />
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex flex-col gap-6 p-5">
      {/* One-Click Filter Presets */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-zinc-100">{t.presetsTitle}</h2>
          {disabled ? (
            <span className="text-xs text-zinc-500">{t.noPhotoShort}</span>
          ) : modified ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>{t.reset}</span>
            </button>
          ) : (
            <span className="text-[11px] text-zinc-500">{t.dblClickReset}</span>
          )}
        </div>

        <div
          role="group"
          aria-label={t.presetsTitle}
          className={`grid grid-cols-4 gap-1.5 ${disabled ? 'opacity-45' : ''}`}
        >
          {FILTER_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => onAdjustmentsChange(buildPresetAdjustments(preset.id))}
                className={`flex flex-col items-center gap-1.5 p-1.5 rounded-lg border text-[11px] transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  active
                    ? 'bg-amber-400/15 border-amber-400/70 text-amber-200 font-semibold'
                    : 'bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100'
                }`}
              >
                <span
                  aria-hidden="true"
                  style={{ background: preset.swatchGradient }}
                  className="w-full h-5 rounded-sm ring-1 ring-white/15"
                />
                <span className="truncate w-full text-center">{t.presets[preset.id]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-5 border-t border-zinc-800/80">
        <h2 className="text-sm font-semibold text-zinc-100 mb-4">{t.toneTitle}</h2>
        {renderSliderGroup(TONE_SLIDERS)}
      </div>

      <div className="pt-5 border-t border-zinc-800/80">
        <h2 className="text-sm font-semibold text-zinc-100 mb-4">{t.colorTitle}</h2>
        {renderSliderGroup(COLOR_SLIDERS)}
      </div>
    </div>
  );
};

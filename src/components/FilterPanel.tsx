import React from 'react';
import { RotateCcw } from 'lucide-react';
import { FilterAdjustments } from '../types/editor';
import { isDefaultAdjustments } from '../utils/imageMath';
import { useI18n } from '../i18n/I18nContext';

interface FilterPanelProps {
  disabled?: boolean;
  adjustments: FilterAdjustments;
  onAdjustmentsChange: (next: FilterAdjustments) => void;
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
                onAdjustmentsChange({
                  ...adjustments,
                  [ctrl.key]: Number(e.target.value),
                })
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
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-zinc-100">{t.toneTitle}</h2>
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
        {renderSliderGroup(TONE_SLIDERS)}
      </div>

      <div className="pt-5 border-t border-zinc-800/80">
        <h2 className="text-sm font-semibold text-zinc-100 mb-4">{t.colorTitle}</h2>
        {renderSliderGroup(COLOR_SLIDERS)}
      </div>
    </div>
  );
};

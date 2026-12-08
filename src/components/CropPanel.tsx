import React, { useEffect, useState } from 'react';
import {
  Check,
  FlipHorizontal2,
  FlipVertical2,
  Lock,
  RotateCcw,
  RotateCw,
  Unlock,
} from 'lucide-react';
import { AspectPresetId, CropRect, TransformState } from '../types/editor';
import { ASPECT_OPTIONS } from '../utils/filterPresets';
import {
  getAspectRatioValue,
  getOrientedDimensions,
  resizeCropRectByPixels,
} from '../utils/imageMath';
import { useI18n } from '../i18n/I18nContext';
import { NumericInput } from './NumericInput';

const MIN_CROP_PX = 8;

interface CropPanelProps {
  naturalWidth: number;
  naturalHeight: number;
  transform: TransformState;
  committedCrop: CropRect;
  draftCrop: CropRect;
  aspectPreset: AspectPresetId;
  onSelectAspect: (preset: AspectPresetId) => void;
  onDraftCropChange: (rect: CropRect, nextAspectPreset?: AspectPresetId) => void;
  onApplyCrop: () => void;
  onResetCrop: () => void;
  onTransformChange: (next: TransformState) => void;
}

export const CropPanel: React.FC<CropPanelProps> = ({
  naturalWidth,
  naturalHeight,
  transform,
  committedCrop,
  draftCrop,
  aspectPreset,
  onSelectAspect,
  onDraftCropChange,
  onApplyCrop,
  onResetCrop,
  onTransformChange,
}) => {
  const { t } = useI18n();
  const [aspectLocked, setAspectLocked] = useState<boolean>(aspectPreset !== 'free');

  useEffect(() => {
    if (aspectPreset !== 'free') {
      setAspectLocked(true);
    } else {
      setAspectLocked(false);
    }
  }, [aspectPreset]);

  const isReady = naturalWidth > 0 && naturalHeight > 0;
  const oriented = isReady
    ? getOrientedDimensions(naturalWidth, naturalHeight, transform.rotationQuadrant)
    : { width: 0, height: 0 };
  const draftPxW = isReady ? Math.max(1, Math.round(oriented.width * draftCrop.width)) : 0;
  const draftPxH = isReady ? Math.max(1, Math.round(oriented.height * draftCrop.height)) : 0;
  const committedPxW = isReady
    ? Math.max(1, Math.round(oriented.width * committedCrop.width))
    : 0;
  const committedPxH = isReady
    ? Math.max(1, Math.round(oriented.height * committedCrop.height))
    : 0;

  const isDraftDifferent =
    Math.abs(draftCrop.x - committedCrop.x) > 0.001 ||
    Math.abs(draftCrop.y - committedCrop.y) > 0.001 ||
    Math.abs(draftCrop.width - committedCrop.width) > 0.001 ||
    Math.abs(draftCrop.height - committedCrop.height) > 0.001;

  const isCropped =
    committedCrop.x > 0.001 ||
    committedCrop.y > 0.001 ||
    committedCrop.width < 0.999 ||
    committedCrop.height < 0.999 ||
    draftCrop.x > 0.001 ||
    draftCrop.y > 0.001 ||
    draftCrop.width < 0.999 ||
    draftCrop.height < 0.999;

  const getLockedRatio = (): number | null => {
    if (!aspectLocked) return null;
    return getAspectRatioValue(aspectPreset) ?? draftPxW / Math.max(1, draftPxH);
  };

  const handlePixelWidthInput = (newWidthPx: number) => {
    if (!isReady || oriented.width <= 0 || oriented.height <= 0) return;
    const lockedRatio = getLockedRatio();
    const nextRect = resizeCropRectByPixels(
      draftCrop,
      oriented.width,
      oriented.height,
      'width',
      newWidthPx,
      lockedRatio,
      MIN_CROP_PX
    );
    onDraftCropChange(nextRect, lockedRatio ? undefined : 'free');
  };

  const handlePixelHeightInput = (newHeightPx: number) => {
    if (!isReady || oriented.width <= 0 || oriented.height <= 0) return;
    const lockedRatio = getLockedRatio();
    const nextRect = resizeCropRectByPixels(
      draftCrop,
      oriented.width,
      oriented.height,
      'height',
      newHeightPx,
      lockedRatio,
      MIN_CROP_PX
    );
    onDraftCropChange(nextRect, lockedRatio ? undefined : 'free');
  };

  const rotateBy90 = (dir: 'ccw' | 'cw') => {
    const order: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270];
    const idx = order.indexOf(transform.rotationQuadrant);
    const nextIdx = dir === 'cw' ? (idx + 1) % 4 : (idx + 3) % 4;
    onTransformChange({
      ...transform,
      rotationQuadrant: order[nextIdx],
    });
  };

  return (
    <div className="flex flex-col gap-6 p-5">
      {/* Aspect Ratio Section */}
      <div>
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-sm font-semibold text-zinc-100">{t.aspectTitle}</h2>
          <span className="text-xs text-zinc-400 font-mono-num">
            {isReady ? `${committedPxW} × ${committedPxH}` : t.noPhotoShort}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={t.aspectGroupAria}>
          {ASPECT_OPTIONS.map((opt) => {
            const active = aspectPreset === opt.id;
            const label = opt.id === 'free' ? t.aspectFree : opt.label;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={!isReady}
                onClick={() => {
                  setAspectLocked(opt.id !== 'free');
                  onSelectAspect(opt.id);
                }}
                aria-pressed={active}
                className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  opt.id === 'free' ? 'col-span-2' : 'col-span-1'
                } ${
                  active
                    ? 'bg-amber-400 text-zinc-950 font-semibold'
                    : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 border border-zinc-800'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Exact Pixel Dimensions */}
      <div className="pt-5 border-t border-zinc-800/80">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-zinc-100">{t.sizeTitle}</h2>
          <button
            type="button"
            disabled={!isReady}
            aria-pressed={aspectLocked}
            aria-label={aspectLocked ? t.unlockAspectAria : t.lockAspectAria}
            title={aspectLocked ? t.unlockAspectAria : t.lockAspectAria}
            onClick={() => setAspectLocked((v) => !v)}
            className={`inline-flex items-center justify-center w-7 h-7 rounded-md border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              aspectLocked
                ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            {aspectLocked ? (
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs text-zinc-400 mb-1.5">{t.widthLabel}</span>
            <NumericInput
              disabled={!isReady}
              min={Math.min(MIN_CROP_PX, oriented.width || MIN_CROP_PX)}
              max={oriented.width || 9999}
              value={draftPxW}
              placeholder="—"
              onChange={handlePixelWidthInput}
              className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm font-mono-num text-zinc-100 disabled:opacity-50 focus:outline-none focus:border-amber-400"
            />
          </label>
          <label className="block">
            <span className="block text-xs text-zinc-400 mb-1.5">{t.heightLabel}</span>
            <NumericInput
              disabled={!isReady}
              min={Math.min(MIN_CROP_PX, oriented.height || MIN_CROP_PX)}
              max={oriented.height || 9999}
              value={draftPxH}
              placeholder="—"
              onChange={handlePixelHeightInput}
              className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm font-mono-num text-zinc-100 disabled:opacity-50 focus:outline-none focus:border-amber-400"
            />
          </label>
        </div>

        <div className="flex items-center gap-2 mt-4">
          <button
            type="button"
            disabled={!isReady}
            onClick={onApplyCrop}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              isDraftDifferent && isReady
                ? 'bg-amber-400 text-zinc-950 hover:bg-amber-300'
                : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
            }`}
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{isDraftDifferent && isReady ? t.applyCrop : t.appliedCrop}</span>
          </button>

          {isReady && isCropped && (
            <button
              type="button"
              onClick={onResetCrop}
              className="py-2.5 px-3 rounded-lg text-xs font-medium text-zinc-300 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.reset}
            </button>
          )}
        </div>
      </div>

      {/* Rotate & Flip */}
      <div className="pt-5 border-t border-zinc-800/80">
        <h2 className="text-sm font-semibold text-zinc-100 mb-3">{t.rotateFlipTitle}</h2>
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            disabled={!isReady}
            onClick={() => rotateBy90('ccw')}
            aria-label={t.rotateCcwAria}
            className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-200 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-4 h-4 text-zinc-300" aria-hidden="true" />
            <span className="whitespace-nowrap">-90°</span>
          </button>
          <button
            type="button"
            disabled={!isReady}
            onClick={() => rotateBy90('cw')}
            aria-label={t.rotateCwAria}
            className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-200 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <RotateCw className="w-4 h-4 text-zinc-300" aria-hidden="true" />
            <span className="whitespace-nowrap">+90°</span>
          </button>
          <button
            type="button"
            disabled={!isReady}
            onClick={() => onTransformChange({ ...transform, flipX: !transform.flipX })}
            aria-pressed={transform.flipX}
            aria-label={t.flipHorizontalAria}
            className={`flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              transform.flipX
                ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-200'
            }`}
          >
            <FlipHorizontal2 className="w-4 h-4" aria-hidden="true" />
            <span className="whitespace-nowrap">{t.flipHorizontal}</span>
          </button>
          <button
            type="button"
            disabled={!isReady}
            onClick={() => onTransformChange({ ...transform, flipY: !transform.flipY })}
            aria-pressed={transform.flipY}
            aria-label={t.flipVerticalAria}
            className={`flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              transform.flipY
                ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-200'
            }`}
          >
            <FlipVertical2 className="w-4 h-4" aria-hidden="true" />
            <span className="whitespace-nowrap">{t.flipVertical}</span>
          </button>
        </div>
      </div>

      {/* Fine Straighten Slider */}
      <div className="pt-5 border-t border-zinc-800/80">
        <div className="flex items-center justify-between mb-2">
          <label htmlFor="straighten-slider" className="text-xs font-medium text-zinc-300">
            {t.straightenLabel}
          </label>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono-num text-zinc-200">
              {transform.straightenDeg > 0 ? `+${transform.straightenDeg}°` : `${transform.straightenDeg}°`}
            </span>
            {transform.straightenDeg !== 0 && (
              <button
                type="button"
                disabled={!isReady}
                onClick={() => onTransformChange({ ...transform, straightenDeg: 0 })}
                className="text-[11px] text-amber-400 hover:underline cursor-pointer"
              >
                {t.zeroAngle}
              </button>
            )}
          </div>
        </div>
        <input
          id="straighten-slider"
          type="range"
          disabled={!isReady}
          min={-30}
          max={30}
          step={0.5}
          value={transform.straightenDeg}
          onChange={(e) =>
            onTransformChange({ ...transform, straightenDeg: Number(e.target.value) })
          }
          className="studio-slider w-full disabled:opacity-45"
        />
      </div>
    </div>
  );
};

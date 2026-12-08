import React from 'react';
import { CheckCircle2, Download, Eye, Loader2 } from 'lucide-react';
import {
  CompressionResult,
  ExportFormat,
  ExportSettings,
} from '../types/editor';
import { EXPORT_FORMATS } from '../utils/filterPresets';
import { computeSavingsPercent, formatBytes } from '../utils/imageMath';
import { isFormatSupportedInBrowser } from '../utils/canvasProcessor';
import { useI18n } from '../i18n/I18nContext';
import { NumericInput } from './NumericInput';

interface CompressExportPanelProps {
  originalBytes: number;
  exportSettings: ExportSettings;
  compressionResult: CompressionResult | null;
  isEncoding: boolean;
  showCompressedPreview: boolean;
  lastExportMessage: string | null;
  onSettingsChange: (next: ExportSettings) => void;
  onToggleCompressedPreview: (show: boolean) => void;
  onDownload: () => void;
}

const TARGET_KB_PRESETS = [80, 200, 500, 1024];
const MAX_WIDTH_PRESETS = [800, 1280, 1920, 2560];

export const CompressExportPanel: React.FC<CompressExportPanelProps> = ({
  originalBytes,
  exportSettings,
  compressionResult,
  isEncoding,
  showCompressedPreview,
  lastExportMessage,
  onSettingsChange,
  onToggleCompressedPreview,
  onDownload,
}) => {
  const { t } = useI18n();
  const currentMeta =
    EXPORT_FORMATS.find((f) => f.format === exportSettings.format) ?? EXPORT_FORMATS[0];

  const compressedBytes = compressionResult?.byteSize ?? 0;
  const savingsPct = computeSavingsPercent(originalBytes, compressedBytes);
  const isSmaller = originalBytes > 0 && compressedBytes > 0 && compressedBytes < originalBytes;

  const avifFallbackNotice =
    exportSettings.format === ExportFormat.AVIF &&
    !isFormatSupportedInBrowser(ExportFormat.AVIF);

  return (
    <div className="flex flex-col gap-6 p-5">
      {/* Live Storage Savings Summary */}
      <div className="p-4 rounded-xl bg-zinc-900/90 border border-zinc-800">
        <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
          <span>{t.sizeCardTitle}</span>
          {isEncoding ? (
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
              <span>{t.calculating}</span>
            </span>
          ) : compressionResult ? (
            <span className="font-mono-num text-zinc-400">
              {compressionResult.elapsedMs} ms
            </span>
          ) : (
            <span className="text-zinc-500">{t.noPhotoShort}</span>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <div>
            <div className="text-[11px] text-zinc-500">{t.outputLabel}</div>
            <div
              data-testid="compressed-size"
              className="text-xl font-semibold font-mono-num text-zinc-100 mt-0.5"
            >
              {compressionResult ? formatBytes(compressionResult.byteSize) : '—'}
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] text-zinc-500">{t.sourceLabel}</div>
            <div className="text-sm font-mono-num text-zinc-300 mt-0.5">
              {originalBytes > 0 ? formatBytes(originalBytes) : '—'}
            </div>
          </div>
        </div>

        {compressionResult && originalBytes > 0 && (
          <div
            data-testid="savings-readout"
            className="mt-3 pt-2.5 border-t border-zinc-800 flex items-center justify-between text-xs"
          >
            <span className="text-zinc-400 font-mono-num">
              {compressionResult.width} × {compressionResult.height} px
            </span>
            {isSmaller ? (
              <span className="font-semibold font-mono-num text-emerald-400">
                {t.savedLabel(savingsPct)}
              </span>
            ) : (
              <span className="font-mono-num text-zinc-400">
                {savingsPct === 0 ? t.sameSize : `+${Math.abs(savingsPct)}%`}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Multi-Format Selector */}
      <div>
        <div className="flex items-baseline justify-between mb-2.5">
          <h2 className="text-sm font-semibold text-zinc-100">{t.formatTitle}</h2>
          <span className="text-xs text-zinc-400">
            {t.formatDescriptions[currentMeta.format]}
          </span>
        </div>
        <div
          role="group"
          aria-label={t.formatGroupAria}
          className="grid grid-cols-5 gap-1.5"
        >
          {EXPORT_FORMATS.map((fmt) => {
            const active = exportSettings.format === fmt.format;
            return (
              <button
                key={fmt.format}
                type="button"
                onClick={() => onSettingsChange({ ...exportSettings, format: fmt.format })}
                aria-pressed={active}
                className={`py-2 px-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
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
        {avifFallbackNotice && (
          <p className="text-xs text-amber-300 mt-2">{t.avifFallbackNotice}</p>
        )}
      </div>

      {/* Compression Quality & Smart Target KB */}
      {currentMeta.supportsQuality && (
        <div className="pt-5 border-t border-zinc-800/80 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={exportSettings.targetSizeEnabled}
                onChange={(e) =>
                  onSettingsChange({
                    ...exportSettings,
                    targetSizeEnabled: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded accent-amber-400 cursor-pointer"
              />
              <span>{t.targetSizeToggle}</span>
            </label>
            {exportSettings.targetSizeEnabled && compressionResult && (
              <span className="text-xs font-mono-num text-amber-300">
                {t.qualityReadout(compressionResult.effectiveQuality)}
              </span>
            )}
          </div>

          {exportSettings.targetSizeEnabled ? (
            <div>
              <div className="flex items-center gap-2 mb-2">
                {TARGET_KB_PRESETS.map((kb) => {
                  const active = exportSettings.targetSizeKb === kb;
                  return (
                    <button
                      key={kb}
                      type="button"
                      onClick={() =>
                        onSettingsChange({ ...exportSettings, targetSizeKb: kb })
                      }
                      className={`flex-1 py-1.5 px-2 rounded-md text-xs font-mono-num transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-zinc-950 font-semibold'
                          : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-zinc-800'
                      }`}
                    >
                      {kb >= 1024 ? '1 MB' : `${kb} KB`}
                    </button>
                  );
                })}
              </div>
              <label className="flex items-center justify-between gap-3 mt-2.5 text-xs text-zinc-300">
                <span>{t.maxLimitKb}</span>
                <NumericInput
                  min={15}
                  max={10240}
                  value={exportSettings.targetSizeKb}
                  onChange={(nextKb) =>
                    onSettingsChange({
                      ...exportSettings,
                      targetSizeKb: nextKb,
                    })
                  }
                  className="w-28 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 font-mono-num text-right text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </label>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1.5 text-xs">
                <label htmlFor="quality-slider" className="text-zinc-200 font-medium">
                  {t.qualityLabel}
                </label>
                <span className="font-mono-num text-amber-300 font-semibold">
                  {exportSettings.quality}%
                </span>
              </div>
              <input
                id="quality-slider"
                type="range"
                min={5}
                max={100}
                step={1}
                value={exportSettings.quality}
                onChange={(e) =>
                  onSettingsChange({
                    ...exportSettings,
                    quality: Number(e.target.value),
                  })
                }
                className="studio-slider w-full"
              />
              <div className="flex justify-between text-[11px] text-zinc-500 mt-1">
                <span>{t.qualityLow}</span>
                <span>{t.qualityBalanced}</span>
                <span>{t.qualityHigh}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Resolution Downscaling */}
      <div className="pt-5 border-t border-zinc-800/80">
        <h2 className="text-sm font-semibold text-zinc-100 mb-2.5">{t.resizeTitle}</h2>
        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {(
            [
              { id: 'original', label: t.scaleOriginal },
              { id: 'scale', label: t.scalePercent },
              { id: 'maxWidth', label: t.scaleMaxWidth },
            ] as const
          ).map((mode) => {
            const active = exportSettings.scaleMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSettingsChange({ ...exportSettings, scaleMode: mode.id })}
                aria-pressed={active}
                className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-zinc-100 text-zinc-950 font-semibold'
                    : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-zinc-800'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        {exportSettings.scaleMode === 'scale' && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="scale-percent-slider" className="text-zinc-300">
                {t.scalePercent}
              </label>
              <span className="font-mono-num text-zinc-100">{exportSettings.scalePercent}%</span>
            </div>
            <input
              id="scale-percent-slider"
              type="range"
              min={15}
              max={200}
              step={5}
              value={exportSettings.scalePercent}
              onChange={(e) =>
                onSettingsChange({
                  ...exportSettings,
                  scalePercent: Number(e.target.value),
                })
              }
              className="studio-slider w-full"
            />
          </div>
        )}

        {exportSettings.scaleMode === 'maxWidth' && (
          <div className="flex items-center gap-1.5 mt-3">
            {MAX_WIDTH_PRESETS.map((w) => {
              const active = exportSettings.maxWidthPx === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => onSettingsChange({ ...exportSettings, maxWidthPx: w })}
                  className={`flex-1 py-1.5 px-2 rounded-md text-xs font-mono-num transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-zinc-950 font-semibold'
                      : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-zinc-800'
                  }`}
                >
                  {w}px
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Transparent Fill & Export */}
      <div className="pt-5 border-t border-zinc-800/80 flex flex-col gap-3">
        {!currentMeta.supportsAlpha && (
          <label className="flex items-center justify-between text-xs text-zinc-300">
            <span>{t.transparentFill}</span>
            <input
              type="color"
              aria-label={t.transparentFill}
              value={exportSettings.backgroundFill}
              onChange={(e) =>
                onSettingsChange({ ...exportSettings, backgroundFill: e.target.value })
              }
              className="w-8 h-6 rounded border border-zinc-700 bg-transparent cursor-pointer"
            />
          </label>
        )}

        <button
          type="button"
          disabled={!compressionResult}
          onClick={() => onToggleCompressedPreview(!showCompressedPreview)}
          aria-pressed={showCompressedPreview}
          className={`w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
            showCompressedPreview
              ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showCompressedPreview ? t.exitPreviewQuality : t.previewQuality}</span>
        </button>

        <button
          type="button"
          onClick={onDownload}
          disabled={!compressionResult || isEncoding}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-sm font-semibold text-zinc-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-px transition-all whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>
            {t.exportBtn(
              currentMeta.shortLabel,
              compressionResult ? formatBytes(compressionResult.byteSize) : undefined
            )}
          </span>
        </button>

        {lastExportMessage && (
          <p
            role="status"
            className="inline-flex items-center gap-1.5 text-xs text-emerald-400 mt-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lastExportMessage}</span>
          </p>
        )}
      </div>
    </div>
  );
};

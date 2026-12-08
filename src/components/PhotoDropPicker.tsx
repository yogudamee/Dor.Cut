import React from 'react';
import { ClipboardPaste, ImagePlus, Upload } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface PhotoDropPickerProps {
  isDraggingOver: boolean;
  clipboardHint: string | null;
  onTriggerUpload: () => void;
  onPasteFromClipboard: () => void;
}

export const PhotoDropPicker: React.FC<PhotoDropPickerProps> = ({
  isDraggingOver,
  clipboardHint,
  onTriggerUpload,
  onPasteFromClipboard,
}) => {
  const { t } = useI18n();

  return (
    <div className="w-full max-w-xl mx-auto px-2 sm:px-4">
      <div
        data-testid="photo-drop-picker"
        className={`relative rounded-2xl bg-[#101318] border transition-colors duration-200 px-6 py-10 sm:px-10 sm:py-14 text-center overflow-hidden ${
          isDraggingOver
            ? 'border-amber-400 bg-amber-400/[0.04]'
            : 'border-zinc-800/90 hover:border-zinc-700'
        }`}
      >
        {/* Subtle 3x3 optical viewfinder composition grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-60"
        >
          <div className="border-r border-b border-white/[0.025]" />
          <div className="border-r border-b border-white/[0.025]" />
          <div className="border-b border-white/[0.025]" />
          <div className="border-r border-b border-white/[0.025]" />
          <div className="border-r border-b border-white/[0.025]" />
          <div className="border-b border-white/[0.025]" />
          <div className="border-r border-white/[0.025]" />
          <div className="border-r border-white/[0.025]" />
          <div />
        </div>

        {/* Precision camera viewfinder corner reticles */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 transition-colors ${
            isDraggingOver ? 'border-amber-400' : 'border-zinc-600'
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 transition-colors ${
            isDraggingOver ? 'border-amber-400' : 'border-zinc-600'
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 transition-colors ${
            isDraggingOver ? 'border-amber-400' : 'border-zinc-600'
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 transition-colors ${
            isDraggingOver ? 'border-amber-400' : 'border-zinc-600'
          }`}
        />

        <div className="relative z-10 flex flex-col items-center">
          <div
            className={`w-14 h-14 rounded-2xl border flex items-center justify-center mb-5 transition-colors ${
              isDraggingOver
                ? 'bg-amber-400/15 border-amber-400/60 text-amber-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-200'
            }`}
          >
            <ImagePlus className="w-6 h-6" aria-hidden="true" />
          </div>

          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-zinc-100 text-balance">
            {isDraggingOver ? t.pickerDropTitle : t.pickerTitle}
          </h1>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={onTriggerUpload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-zinc-950 bg-amber-400 hover:bg-amber-300 active:translate-y-px transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{t.pickerSelectBtn}</span>
            </button>

            <button
              type="button"
              onClick={onPasteFromClipboard}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 active:translate-y-px transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ClipboardPaste className="w-4 h-4 text-zinc-400" aria-hidden="true" />
              <span>{t.pickerPasteBtn}</span>
            </button>
          </div>

          {clipboardHint && (
            <p role="status" className="text-xs text-amber-300 mt-3.5">
              {clipboardHint}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

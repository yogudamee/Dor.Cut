import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AspectPresetId,
  CompressionResult,
  CropRect,
  ExportFormat,
  ExportSettings,
  FilterAdjustments,
  TransformState,
  WorkspaceTab,
} from './types/editor';
import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_TRANSFORM,
  FULL_CROP_RECT,
  createAspectCropRect,
  formatBytes,
  getOrientedDimensions,
} from './utils/imageMath';
import { EXPORT_FORMATS } from './utils/filterPresets';
import { generateCompressedOutput } from './utils/canvasProcessor';
import {
  LoadedPdfSession,
  loadPdfFromFile,
  renderPdfPageToImageFile,
} from './utils/pdfConverter';
import { isPdfFile } from './utils/pdfUtils';
import {
  DEFAULT_PREFERENCES,
  StudioPreferences,
  formatExportFileName,
  loadPreferences,
  savePreferences,
} from './utils/preferences';
import { TRANSLATIONS } from './i18n/translations';
import { I18nProvider } from './i18n/I18nContext';
import { TopNavBar } from './components/TopNavBar';
import { CanvasStage } from './components/CanvasStage';
import { CropPanel } from './components/CropPanel';
import { FilterPanel } from './components/FilterPanel';
import { CompressExportPanel } from './components/CompressExportPanel';

function buildInitialExportSettings(prefs: StudioPreferences): ExportSettings {
  return {
    format: prefs.defaultFormat,
    quality: prefs.defaultQuality,
    scaleMode: 'original',
    scalePercent: 100,
    maxWidthPx: 1920,
    targetSizeEnabled: false,
    targetSizeKb: 200,
    backgroundFill: '#ffffff',
  };
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const pdfSessionRef = useRef<LoadedPdfSession | null>(null);
  const pdfOpTokenRef = useRef<number>(0);

  const [preferences, setPreferences] = useState<StudioPreferences>(() => loadPreferences());
  const t = TRANSLATIONS[preferences.locale];

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(WorkspaceTab.Crop);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [originalBytes, setOriginalBytes] = useState<number>(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [clipboardHint, setClipboardHint] = useState<string | null>(null);
  const [isConvertingFile, setIsConvertingFile] = useState<boolean>(false);
  const [pdfPage, setPdfPage] = useState<number>(1);
  const [pdfTotalPages, setPdfTotalPages] = useState<number>(0);

  const [zoom, setZoom] = useState<number>(1);
  const [transform, setTransform] = useState<TransformState>({ ...DEFAULT_TRANSFORM });
  const [aspectPreset, setAspectPreset] = useState<AspectPresetId>('free');
  const [committedCrop, setCommittedCrop] = useState<CropRect>({ ...FULL_CROP_RECT });
  const [draftCrop, setDraftCrop] = useState<CropRect>({ ...FULL_CROP_RECT });

  const [adjustments, setAdjustments] = useState<FilterAdjustments>({ ...DEFAULT_ADJUSTMENTS });

  const [exportSettings, setExportSettings] = useState<ExportSettings>(() =>
    buildInitialExportSettings(loadPreferences())
  );
  const [compressionResult, setCompressionResult] = useState<CompressionResult | null>(null);
  const [isEncoding, setIsEncoding] = useState<boolean>(false);
  const [showCompressedPreview, setShowCompressedPreview] = useState<boolean>(false);
  const [lastExportMessage, setLastExportMessage] = useState<string | null>(null);

  // Persist preferences and sync document language attribute
  useEffect(() => {
    savePreferences(preferences);
    document.documentElement.lang = preferences.locale;
  }, [preferences]);

  const handleUpdatePreferences = useCallback((patch: Partial<StudioPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      if (patch.defaultFormat !== undefined || patch.defaultQuality !== undefined) {
        setExportSettings((prevExport) => ({
          ...prevExport,
          ...(patch.defaultFormat !== undefined ? { format: patch.defaultFormat } : {}),
          ...(patch.defaultQuality !== undefined ? { quality: patch.defaultQuality } : {}),
        }));
        setLastExportMessage(null);
      }
      return next;
    });
  }, []);

  const handleResetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_PREFERENCES });
    setExportSettings((prev) => ({
      ...prev,
      format: DEFAULT_PREFERENCES.defaultFormat,
      quality: DEFAULT_PREFERENCES.defaultQuality,
    }));
    setLastExportMessage(null);
  }, []);

  const clearPdfSession = useCallback(() => {
    pdfOpTokenRef.current += 1;
    if (pdfSessionRef.current) {
      void pdfSessionRef.current.destroy();
      pdfSessionRef.current = null;
    }
    setPdfPage(1);
    setPdfTotalPages(0);
  }, []);

  const resetEditsForNewImage = useCallback(() => {
    setTransform({ ...DEFAULT_TRANSFORM });
    setAspectPreset('free');
    setCommittedCrop({ ...FULL_CROP_RECT });
    setDraftCrop({ ...FULL_CROP_RECT });
    setAdjustments({ ...DEFAULT_ADJUSTMENTS });
    setShowCompressedPreview(false);
    setLastExportMessage(null);
    setLoadError(null);
    setClipboardHint(null);
  }, []);

  const loadDecodedImageFile = useCallback(
    (file: File) => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(file);
      objectUrlRef.current = nextUrl;

      const img = new Image();
      img.onload = () => {
        resetEditsForNewImage();
        setSourceImg(img);
        setFileName(file.name || 'clipboard-photo.png');
        setOriginalBytes(file.size);
      };
      img.onerror = () => {
        setLoadError(TRANSLATIONS[preferences.locale].errDecodeFailed);
      };
      img.src = nextUrl;
    },
    [preferences.locale, resetEditsForNewImage]
  );

  // Switch active page when a multi-page PDF was auto-converted
  const handleSelectPdfPage = useCallback(
    async (pageNumber: number) => {
      const session = pdfSessionRef.current;
      if (!session || pageNumber < 1 || pageNumber > session.numPages) return;

      const token = pdfOpTokenRef.current + 1;
      pdfOpTokenRef.current = token;
      setIsConvertingFile(true);
      setLoadError(null);

      try {
        const renderedFile = await renderPdfPageToImageFile(session, pageNumber, 2);
        if (pdfOpTokenRef.current !== token) return;
        setPdfPage(pageNumber);
        loadDecodedImageFile(renderedFile);
      } catch {
        if (pdfOpTokenRef.current === token) {
          setLoadError(TRANSLATIONS[preferences.locale].errDecodeFailed);
        }
      } finally {
        if (pdfOpTokenRef.current === token) {
          setIsConvertingFile(false);
        }
      }
    },
    [loadDecodedImageFile, preferences.locale]
  );

  // Automatically convert uploaded/dropped PDF files into images, or load normal images directly
  const loadLocalFile = useCallback(
    async (file: File) => {
      if (isPdfFile(file)) {
        clearPdfSession();
        const token = pdfOpTokenRef.current + 1;
        pdfOpTokenRef.current = token;
        setIsConvertingFile(true);
        setLoadError(null);

        try {
          const session = await loadPdfFromFile(file);
          if (pdfOpTokenRef.current !== token) {
            void session.destroy();
            return;
          }
          pdfSessionRef.current = session;
          setPdfTotalPages(session.numPages);
          setPdfPage(1);

          const pageImage = await renderPdfPageToImageFile(session, 1, 2);
          if (pdfOpTokenRef.current !== token) return;
          loadDecodedImageFile(pageImage);
        } catch {
          if (pdfOpTokenRef.current === token) {
            setLoadError(TRANSLATIONS[preferences.locale].errDecodeFailed);
          }
        } finally {
          if (pdfOpTokenRef.current === token) {
            setIsConvertingFile(false);
          }
        }
        return;
      }

      if (!file.type.startsWith('image/')) {
        setLoadError(TRANSLATIONS[preferences.locale].errInvalidImage);
        return;
      }

      clearPdfSession();
      loadDecodedImageFile(file);
    },
    [clearPdfSession, loadDecodedImageFile, preferences.locale]
  );

  const handleClearImage = useCallback(() => {
    clearPdfSession();
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setSourceImg(null);
    setFileName('');
    setOriginalBytes(0);
    setCompressionResult(null);
    resetEditsForNewImage();
  }, [clearPdfSession, resetEditsForNewImage]);

  const handlePasteFromClipboard = useCallback(async () => {
    setClipboardHint(null);
    const dict = TRANSLATIONS[preferences.locale];
    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
      setClipboardHint(dict.hintPressPaste);
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imageType = item.types.find((type) => type.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          const ext = imageType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
          const file = new File([blob], `clipboard-photo.${ext}`, { type: imageType });
          void loadLocalFile(file);
          return;
        }
      }
      setClipboardHint(dict.hintNoClipboardImage);
    } catch {
      setClipboardHint(dict.hintPressPaste);
    }
  }, [loadLocalFile, preferences.locale]);

  // Clean up allocated object URLs and PDF session on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      if (pdfSessionRef.current) void pdfSessionRef.current.destroy();
    };
  }, []);

  // Support global Ctrl+V / Cmd+V clipboard image paste
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const pastedFile = items[i].getAsFile();
          if (pastedFile) {
            void loadLocalFile(pastedFile);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadLocalFile]);

  // Handle tab switching (auto-commit pending draft crop when leaving Crop tab)
  const handleSelectTab = (nextTab: WorkspaceTab) => {
    if (activeTab === WorkspaceTab.Crop && nextTab !== WorkspaceTab.Crop) {
      setCommittedCrop({ ...draftCrop });
    }
    setActiveTab(nextTab);
  };

  // Aspect preset selection updates draftCrop immediately
  const handleSelectAspect = (preset: AspectPresetId) => {
    setAspectPreset(preset);
    if (!sourceImg) return;
    if (preset === 'free') return;

    const nw = sourceImg.naturalWidth || sourceImg.width;
    const nh = sourceImg.naturalHeight || sourceImg.height;
    const oriented = getOrientedDimensions(nw, nh, transform.rotationQuadrant);
    const nextRect = createAspectCropRect(preset, oriented.width, oriented.height, draftCrop);
    setDraftCrop(nextRect);
  };

  const handleApplyCrop = () => {
    setCommittedCrop({ ...draftCrop });
    setLastExportMessage(null);
  };

  const handleResetCrop = () => {
    setAspectPreset('free');
    setDraftCrop({ ...FULL_CROP_RECT });
    setCommittedCrop({ ...FULL_CROP_RECT });
    setLastExportMessage(null);
  };

  // Debounced background compression & multi-format size calculation
  useEffect(() => {
    if (!sourceImg) {
      setCompressionResult(null);
      setIsEncoding(false);
      return;
    }

    let cancelled = false;
    setIsEncoding(true);

    const activeCropForExport =
      activeTab === WorkspaceTab.Crop ? draftCrop : committedCrop;

    const timer = window.setTimeout(async () => {
      try {
        const result = await generateCompressedOutput(
          sourceImg,
          transform,
          activeCropForExport,
          adjustments,
          exportSettings
        );
        if (cancelled) {
          URL.revokeObjectURL(result.previewUrl);
          return;
        }
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
        }
        previewUrlRef.current = result.previewUrl;
        setCompressionResult(result);
      } catch {
        if (!cancelled) {
          setCompressionResult(null);
        }
      } finally {
        if (!cancelled) {
          setIsEncoding(false);
        }
      }
    }, 160);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    sourceImg,
    transform,
    committedCrop,
    draftCrop,
    activeTab,
    adjustments,
    exportSettings,
  ]);

  const handleDownload = () => {
    if (!compressionResult) return;
    const fmtMeta =
      EXPORT_FORMATS.find((f) => f.format === exportSettings.format) ?? EXPORT_FORMATS[0];
    const actualExt =
      compressionResult.actualMimeType === ExportFormat.WebP &&
      exportSettings.format === ExportFormat.AVIF
        ? 'webp'
        : fmtMeta.extension;

    const outName = formatExportFileName(fileName, actualExt, preferences.appendEditedSuffix);

    const link = document.createElement('a');
    link.href = compressionResult.previewUrl;
    link.download = outName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setLastExportMessage(t.exportedMessage(outName, formatBytes(compressionResult.byteSize)));
  };

  const naturalWidth = sourceImg ? sourceImg.naturalWidth || sourceImg.width : 0;
  const naturalHeight = sourceImg ? sourceImg.naturalHeight || sourceImg.height : 0;

  return (
    <I18nProvider locale={preferences.locale}>
      <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#0B0D10] text-zinc-100">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf,application/pdf"
          aria-label={t.fileInputAria}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void loadLocalFile(f);
            e.target.value = '';
          }}
          className="hidden"
        />

        <TopNavBar
          activeTab={activeTab}
          preferences={preferences}
          onSelectTab={handleSelectTab}
          onTriggerUpload={() => fileInputRef.current?.click()}
          onUpdatePreferences={handleUpdatePreferences}
          onResetPreferences={handleResetPreferences}
        />

        {loadError && (
          <div
            role="alert"
            className="px-5 py-2.5 bg-red-950/70 border-b border-red-800/60 text-xs text-red-200 flex items-center justify-between"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => setLoadError(null)}
              className="text-red-300 hover:text-white underline cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        )}

        <main className="flex-1 flex flex-col lg:flex-row min-h-0">
          <CanvasStage
            sourceImg={sourceImg}
            fileName={fileName}
            activeTab={activeTab}
            transform={transform}
            committedCrop={committedCrop}
            draftCrop={draftCrop}
            aspectPreset={aspectPreset}
            adjustments={adjustments}
            compressedPreviewUrl={compressionResult?.previewUrl ?? null}
            showCompressedPreview={showCompressedPreview}
            showCropGrid={preferences.showCropGrid}
            clipboardHint={clipboardHint}
            isConvertingFile={isConvertingFile}
            currentPage={pdfPage}
            totalPages={pdfTotalPages}
            onSelectPage={(p) => void handleSelectPdfPage(p)}
            zoom={zoom}
            onZoomChange={setZoom}
            onDraftCropChange={setDraftCrop}
            onDropFile={(f) => void loadLocalFile(f)}
            onTriggerUpload={() => fileInputRef.current?.click()}
            onPasteFromClipboard={() => void handlePasteFromClipboard()}
            onClearImage={handleClearImage}
            onResetAll={resetEditsForNewImage}
          />

          {/* Right Studio Inspector Sidebar */}
          <aside
            aria-label={t.inspectorAria}
            className="w-full lg:w-[360px] shrink-0 bg-[#12151B] border-t lg:border-t-0 lg:border-l border-zinc-800/90 lg:overflow-y-auto lg:max-h-[calc(100vh-3.5rem)]"
          >
            {activeTab === WorkspaceTab.Crop && (
              <CropPanel
                naturalWidth={naturalWidth}
                naturalHeight={naturalHeight}
                transform={transform}
                committedCrop={committedCrop}
                draftCrop={draftCrop}
                aspectPreset={aspectPreset}
                onSelectAspect={handleSelectAspect}
                onDraftCropChange={setDraftCrop}
                onApplyCrop={handleApplyCrop}
                onResetCrop={handleResetCrop}
                onTransformChange={(nextTransform) => {
                  // Reset aspect crop safely if 90-deg quadrant flipped dimensions while cropped
                  if (nextTransform.rotationQuadrant !== transform.rotationQuadrant) {
                    setDraftCrop({ ...FULL_CROP_RECT });
                    setCommittedCrop({ ...FULL_CROP_RECT });
                    setAspectPreset('free');
                  }
                  setTransform(nextTransform);
                }}
              />
            )}

            {activeTab === WorkspaceTab.Filters && (
              <FilterPanel
                disabled={!sourceImg}
                adjustments={adjustments}
                onAdjustmentsChange={setAdjustments}
                onResetFilters={() => setAdjustments({ ...DEFAULT_ADJUSTMENTS })}
              />
            )}

            {activeTab === WorkspaceTab.Compress && (
              <CompressExportPanel
                originalBytes={originalBytes}
                exportSettings={exportSettings}
                compressionResult={compressionResult}
                isEncoding={isEncoding}
                showCompressedPreview={showCompressedPreview}
                lastExportMessage={lastExportMessage}
                onSettingsChange={(next) => {
                  setExportSettings(next);
                  setLastExportMessage(null);
                }}
                onToggleCompressedPreview={setShowCompressedPreview}
                onDownload={handleDownload}
              />
            )}
          </aside>
        </main>
      </div>
    </I18nProvider>
  );
}

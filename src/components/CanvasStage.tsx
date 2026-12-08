import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Hand,
  Loader2,
  Maximize2,
  Redo2,
  RotateCcw,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AspectPresetId,
  CropRect,
  FilterAdjustments,
  ResizeHandle,
  TransformState,
  WorkspaceTab,
} from '../types/editor';
import {
  clamp,
  clampZoom,
  computeCursorZoomPan,
  computeFitZoom,
  getOrientedDimensions,
  isDefaultAdjustments,
  moveCropRect,
  resizeCropRectFromHandle,
  stepZoom,
} from '../utils/imageMath';
import { renderProcessedCanvas } from '../utils/canvasProcessor';
import { isPdfFile } from '../utils/pdfUtils';
import { useI18n } from '../i18n/I18nContext';
import { PhotoDropPicker } from './PhotoDropPicker';

interface CanvasStageProps {
  sourceImg: HTMLImageElement | null;
  fileName: string;
  activeTab: WorkspaceTab;
  transform: TransformState;
  committedCrop: CropRect;
  draftCrop: CropRect;
  aspectPreset: AspectPresetId;
  adjustments: FilterAdjustments;
  compressedPreviewUrl: string | null;
  showCompressedPreview: boolean;
  showCropGrid: boolean;
  clipboardHint: string | null;
  isConvertingFile?: boolean;
  currentPage?: number;
  totalPages?: number;
  onSelectPage?: (page: number) => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onDraftCropChange: (rect: CropRect) => void;
  onDropFile: (file: File) => void;
  onTriggerUpload: () => void;
  onPasteFromClipboard: () => void;
  onClearImage: () => void;
  onResetAll: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

const HANDLES: { id: ResizeHandle; cursor: string; posClass: string }[] = [
  { id: 'nw', cursor: 'cursor-nwse-resize', posClass: '-top-1.5 -left-1.5' },
  { id: 'n', cursor: 'cursor-ns-resize', posClass: '-top-1.5 left-1/2 -translate-x-1/2' },
  { id: 'ne', cursor: 'cursor-nesw-resize', posClass: '-top-1.5 -right-1.5' },
  { id: 'e', cursor: 'cursor-ew-resize', posClass: 'top-1/2 -right-1.5 -translate-y-1/2' },
  { id: 'se', cursor: 'cursor-nwse-resize', posClass: '-bottom-1.5 -right-1.5' },
  { id: 's', cursor: 'cursor-ns-resize', posClass: '-bottom-1.5 left-1/2 -translate-x-1/2' },
  { id: 'sw', cursor: 'cursor-nesw-resize', posClass: '-bottom-1.5 -left-1.5' },
  { id: 'w', cursor: 'cursor-ew-resize', posClass: 'top-1/2 -left-1.5 -translate-y-1/2' },
];

function isInputTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  sourceImg,
  fileName,
  activeTab,
  transform,
  committedCrop,
  draftCrop,
  aspectPreset,
  adjustments,
  compressedPreviewUrl,
  showCompressedPreview,
  showCropGrid,
  clipboardHint,
  isConvertingFile = false,
  currentPage = 1,
  totalPages = 0,
  onSelectPage,
  zoom,
  onZoomChange,
  onDraftCropChange,
  onDropFile,
  onTriggerUpload,
  onPasteFromClipboard,
  onClearImage,
  onResetAll,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);
  const [isSpacePanning, setIsSpacePanning] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [compareSplit, setCompareSplit] = useState<number | null>(null);
  const [compressedImgEl, setCompressedImgEl] = useState<HTMLImageElement | null>(null);

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;
  const onZoomChangeRef = useRef(onZoomChange);
  onZoomChangeRef.current = onZoomChange;

  const isCropMode = activeTab === WorkspaceTab.Crop;
  const isComparing = !isCropMode && compareSplit !== null;
  const effectivePanMode = panMode || isSpacePanning;

  // Load compressed preview image element when in Compress tab & toggle active
  useEffect(() => {
    if (!compressedPreviewUrl || !showCompressedPreview) {
      setCompressedImgEl(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setCompressedImgEl(img);
    };
    img.src = compressedPreviewUrl;
    return () => {
      cancelled = true;
    };
  }, [compressedPreviewUrl, showCompressedPreview]);

  // Compute logical canvas dimensions before zoom
  const getStageContentSize = useCallback(() => {
    if (!sourceImg) return { width: 800, height: 500 };
    const nw = sourceImg.naturalWidth || sourceImg.width;
    const nh = sourceImg.naturalHeight || sourceImg.height;
    const oriented = getOrientedDimensions(nw, nh, transform.rotationQuadrant);

    if (isCropMode) {
      return oriented;
    }
    return {
      width: Math.max(1, Math.round(oriented.width * committedCrop.width)),
      height: Math.max(1, Math.round(oriented.height * committedCrop.height)),
    };
  }, [sourceImg, transform.rotationQuadrant, isCropMode, committedCrop]);

  const contentSize = getStageContentSize();

  // Fit canvas nicely into viewport whenever image or mode changes
  const fitToViewport = useCallback(() => {
    const container = containerRef.current;
    if (!container || !sourceImg) return;
    const rect = container.getBoundingClientRect();
    const pad = rect.width < 520 ? 20 : 56;
    const size = getStageContentSize();
    const fitZoom = computeFitZoom(size.width, size.height, rect.width, rect.height, pad);
    onZoomChange(fitZoom);
    setPan({ x: 0, y: 0 });
  }, [sourceImg, getStageContentSize, onZoomChange]);

  useEffect(() => {
    fitToViewport();
  }, [sourceImg, isCropMode, transform.rotationQuadrant, committedCrop.width, committedCrop.height, fitToViewport]);

  // Re-fit cleanly when viewport container dimensions change (e.g. responsive resize)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let prevW = Math.round(el.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      const nextW = Math.round(entries[0]?.contentRect.width ?? prevW);
      if (Math.abs(nextW - prevW) > 24) {
        prevW = nextW;
        fitToViewport();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fitToViewport]);

  // Cursor-centered non-passive wheel zoom
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !sourceImg) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const oldZoom = zoomRef.current;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextZoom = clampZoom(oldZoom * factor);
      if (nextZoom === oldZoom) return;

      const rect = container.getBoundingClientRect();
      const cursorOffsetX = e.clientX - (rect.left + rect.width / 2);
      const cursorOffsetY = e.clientY - (rect.top + rect.height / 2);

      const nextPan = computeCursorZoomPan(
        panRef.current,
        oldZoom,
        nextZoom,
        cursorOffsetX,
        cursorOffsetY
      );
      onZoomChangeRef.current(nextZoom);
      setPan(nextPan);
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [sourceImg]);

  // Space-to-pan and zoom keyboard shortcuts
  useEffect(() => {
    if (!sourceImg) {
      setIsSpacePanning(false);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (isInputTarget(e.target)) return;

      if (e.code === 'Space' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setIsSpacePanning(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        if (e.key === '0') {
          e.preventDefault();
          fitToViewport();
          return;
        }
        if (e.key === '1') {
          e.preventDefault();
          onZoomChangeRef.current(1);
          setPan({ x: 0, y: 0 });
          return;
        }
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          onZoomChangeRef.current(stepZoom(zoomRef.current, 'in'));
        } else if (e.key === '-') {
          e.preventDefault();
          onZoomChangeRef.current(stepZoom(zoomRef.current, 'out'));
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePanning(false);
      }
    };

    const onBlur = () => setIsSpacePanning(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [sourceImg, fitToViewport]);

  // Effect 1: Render main edited canvas (never triggered by compareSplit drag)
  useEffect(() => {
    if (!sourceImg || !editedCanvasRef.current) return;

    const maxBufferDim = 2048;
    const downscale = Math.min(1, maxBufferDim / Math.max(contentSize.width, contentSize.height));
    const renderW = Math.max(1, Math.round(contentSize.width * downscale));
    const renderH = Math.max(1, Math.round(contentSize.height * downscale));

    const activeRect = isCropMode ? { x: 0, y: 0, width: 1, height: 1 } : committedCrop;

    const dstCanvas = editedCanvasRef.current;
    dstCanvas.width = renderW;
    dstCanvas.height = renderH;
    const dstCtx = dstCanvas.getContext('2d');

    if (
      dstCtx &&
      activeTab === WorkspaceTab.Compress &&
      showCompressedPreview &&
      compressedImgEl
    ) {
      dstCtx.clearRect(0, 0, renderW, renderH);
      dstCtx.drawImage(compressedImgEl, 0, 0, renderW, renderH);
    } else if (dstCtx) {
      const processed = renderProcessedCanvas(
        sourceImg,
        transform,
        activeRect,
        adjustments,
        renderW,
        renderH
      );
      dstCtx.clearRect(0, 0, renderW, renderH);
      dstCtx.drawImage(processed, 0, 0);
    }
  }, [
    sourceImg,
    transform,
    committedCrop,
    adjustments,
    isCropMode,
    contentSize.width,
    contentSize.height,
    activeTab,
    showCompressedPreview,
    compressedImgEl,
  ]);

  // Effect 2: Render original unfiltered comparison canvas ONLY when compare mode turns on or geometry changes
  useEffect(() => {
    if (!sourceImg || !isComparing || !originalCanvasRef.current) return;

    const maxBufferDim = 2048;
    const downscale = Math.min(1, maxBufferDim / Math.max(contentSize.width, contentSize.height));
    const renderW = Math.max(1, Math.round(contentSize.width * downscale));
    const renderH = Math.max(1, Math.round(contentSize.height * downscale));

    const origCanvas = originalCanvasRef.current;
    origCanvas.width = renderW;
    origCanvas.height = renderH;
    const origCtx = origCanvas.getContext('2d');
    if (origCtx) {
      const cleanOriginal = renderProcessedCanvas(
        sourceImg,
        transform,
        committedCrop,
        adjustments,
        renderW,
        renderH,
        { skipFilters: true }
      );
      origCtx.clearRect(0, 0, renderW, renderH);
      origCtx.drawImage(cleanOriginal, 0, 0);
    }
    // Intentionally omit `adjustments` and `compareSplit` so filter tweaks and divider drags don't redraw original
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceImg, transform, committedCrop, isCropMode, contentSize.width, contentSize.height, isComparing]);

  // Panning drag handler on stage background or when panMode/Space is active
  const startStagePan = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sourceImg) return;
    if (!effectivePanMode && e.target !== e.currentTarget) return;

    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const initialPan = { ...pan };

    const onMove = (moveEvent: PointerEvent) => {
      setPan({
        x: initialPan.x + (moveEvent.clientX - startX),
        y: initialPan.y + (moveEvent.clientY - startY),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Crop box move / handle resize pointer handlers
  const startCropDrag = (
    e: React.PointerEvent,
    mode: 'move' | ResizeHandle
  ) => {
    if (!isCropMode || effectivePanMode) return;
    e.stopPropagation();
    e.preventDefault();

    const displayW = contentSize.width * zoom;
    const displayH = contentSize.height * zoom;
    if (displayW <= 0 || displayH <= 0) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const initialCrop = { ...draftCrop };

    const onMove = (moveEvent: PointerEvent) => {
      const dx = (moveEvent.clientX - startX) / displayW;
      const dy = (moveEvent.clientY - startY) / displayH;

      if (mode === 'move') {
        onDraftCropChange(moveCropRect(initialCrop, dx, dy));
      } else {
        onDraftCropChange(
          resizeCropRectFromHandle(
            initialCrop,
            mode,
            dx,
            dy,
            aspectPreset,
            contentSize.width,
            contentSize.height
          )
        );
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Split curtain drag handler
  const startSplitDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const frameEl = editedCanvasRef.current;
    if (!frameEl) return;

    const updateSplit = (clientX: number) => {
      const rect = frameEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = clamp(((clientX - rect.left) / rect.width) * 100, 2, 98);
      setCompareSplit(pct);
    };

    updateSplit(e.clientX);

    const onMove = (moveEvent: PointerEvent) => updateSplit(moveEvent.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const displayWidth = Math.max(40, Math.round(contentSize.width * zoom));
  const displayHeight = Math.max(40, Math.round(contentSize.height * zoom));

  const draftPixelW = Math.max(1, Math.round(contentSize.width * draftCrop.width));
  const draftPixelH = Math.max(1, Math.round(contentSize.height * draftCrop.height));

  const hasEdits =
    !isDefaultAdjustments(adjustments) ||
    transform.rotationQuadrant !== 0 ||
    transform.straightenDeg !== 0 ||
    transform.flipX ||
    transform.flipY ||
    committedCrop.x !== 0 ||
    committedCrop.y !== 0 ||
    committedCrop.width !== 1 ||
    committedCrop.height !== 1;

  return (
    <section
      aria-label={t.stageAria}
      className="relative flex-1 flex flex-col h-[360px] sm:h-auto min-h-[320px] lg:min-h-[480px] bg-[#0B0D10] overflow-hidden select-none"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file && (file.type.startsWith('image/') || isPdfFile(file))) {
          onDropFile(file);
        }
      }}
    >
      {/* Top quiet info strip inside stage */}
      <div className="flex items-center justify-between gap-4 px-5 py-2.5 border-b border-zinc-800/70 bg-[#0E1116] text-xs text-zinc-400">
        <div className="flex items-center gap-2 min-w-0">
          {isConvertingFile ? (
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>{t.convertingLabel}</span>
            </span>
          ) : sourceImg ? (
            <>
              <span className="text-zinc-200 font-medium truncate max-w-[160px] sm:max-w-[300px]">
                {fileName || t.untitledImage}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num whitespace-nowrap" data-testid="stage-dimensions">
                {isCropMode
                  ? `${draftPixelW} × ${draftPixelH} px`
                  : `${contentSize.width} × ${contentSize.height} px`}
              </span>
              {totalPages > 1 && onSelectPage && (
                <>
                  <span aria-hidden="true">·</span>
                  <div
                    data-testid="pdf-page-switcher"
                    className="inline-flex items-center gap-1 shrink-0"
                  >
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => onSelectPage(currentPage - 1)}
                      aria-label={t.prevPageAria}
                      className="p-0.5 rounded text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="font-mono-num text-zinc-200 whitespace-nowrap">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => onSelectPage(currentPage + 1)}
                      aria-label={t.nextPageAria}
                      className="p-0.5 rounded text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <span className="text-zinc-400">{t.noPhoto}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {sourceImg && (
            <div className="inline-flex items-center gap-0.5 mr-0.5">
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                aria-label={t.undoAria}
                title={t.undoAria}
                className="p-1.5 rounded-md text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/80 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                aria-label={t.redoAria}
                title={t.redoAria}
                className="p-1.5 rounded-md text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/80 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {!isCropMode && sourceImg && (
            <button
              type="button"
              onClick={() => setCompareSplit((prev) => (prev === null ? 50 : null))}
              aria-pressed={compareSplit !== null}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                compareSplit !== null
                  ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40'
                  : 'text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/80 border border-transparent'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.compare}</span>
            </button>
          )}

          {sourceImg && hasEdits && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.resetAll}</span>
            </button>
          )}

          {sourceImg && (
            <button
              type="button"
              onClick={onClearImage}
              aria-label={t.closeImageAria}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition-colors whitespace-nowrap cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.close}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main interactive viewport */}
      <div
        ref={containerRef}
        onPointerDown={startStagePan}
        className={`relative flex-1 flex items-center justify-center overflow-hidden p-4 sm:p-6 ${
          effectivePanMode && sourceImg ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
        }`}
      >
        {!sourceImg ? (
          <PhotoDropPicker
            isDraggingOver={isDraggingOver}
            clipboardHint={clipboardHint}
            onTriggerUpload={onTriggerUpload}
            onPasteFromClipboard={onPasteFromClipboard}
          />
        ) : (
          <div
            style={{
              width: `${displayWidth}px`,
              height: `${displayHeight}px`,
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
            }}
            className="relative shrink-0 bg-checkerboard shadow-2xl ring-1 ring-white/10"
          >
            {/* Processed / Filtered Canvas */}
            <canvas
              ref={editedCanvasRef}
              data-testid="editor-canvas"
              className="block w-full h-full pointer-events-none"
            />

            {/* Before/After Original Split Layer */}
            {!isCropMode && compareSplit !== null && (
              <>
                <div
                  style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                  className="absolute inset-0 pointer-events-none"
                >
                  <canvas
                    ref={originalCanvasRef}
                    className="block w-full h-full"
                  />
                </div>

                {/* Draggable split bar */}
                <div
                  role="slider"
                  aria-label={t.splitSliderAria}
                  aria-valuemin={2}
                  aria-valuemax={98}
                  aria-valuenow={Math.round(compareSplit)}
                  tabIndex={0}
                  onPointerDown={startSplitDrag}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') setCompareSplit((v) => clamp((v ?? 50) - 5, 2, 98));
                    if (e.key === 'ArrowRight') setCompareSplit((v) => clamp((v ?? 50) + 5, 2, 98));
                  }}
                  style={{ left: `${compareSplit}%` }}
                  className="absolute top-0 bottom-0 -translate-x-1/2 w-6 cursor-ew-resize flex items-center justify-center group focus-visible:outline-none"
                >
                  <div className="w-0.5 h-full bg-amber-400 shadow-[0_0_8px_rgba(0,0,0,0.8)]" />
                  <div className="absolute w-7 h-7 rounded-full bg-zinc-950 border-2 border-amber-400 text-amber-300 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                </div>

                <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 text-[11px] text-zinc-200 pointer-events-none">
                  {t.originalLabel}
                </div>
                <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-black/70 text-[11px] text-amber-300 pointer-events-none">
                  {activeTab === WorkspaceTab.Compress && showCompressedPreview
                    ? t.compressedPreviewTag
                    : t.editedTag}
                </div>
              </>
            )}

            {/* Interactive 8-Handle Crop Box Overlay */}
            {isCropMode && (
              <div className="absolute inset-0">
                {/* Darkened outside scrims (top, bottom, left, right) */}
                <div
                  style={{ height: `${draftCrop.y * 100}%` }}
                  className="absolute top-0 left-0 right-0 bg-black/65 pointer-events-none"
                />
                <div
                  style={{ top: `${(draftCrop.y + draftCrop.height) * 100}%` }}
                  className="absolute bottom-0 left-0 right-0 bg-black/65 pointer-events-none"
                />
                <div
                  style={{
                    top: `${draftCrop.y * 100}%`,
                    height: `${draftCrop.height * 100}%`,
                    width: `${draftCrop.x * 100}%`,
                  }}
                  className="absolute left-0 bg-black/65 pointer-events-none"
                />
                <div
                  style={{
                    top: `${draftCrop.y * 100}%`,
                    height: `${draftCrop.height * 100}%`,
                    left: `${(draftCrop.x + draftCrop.width) * 100}%`,
                  }}
                  className="absolute right-0 bg-black/65 pointer-events-none"
                />

                {/* Active Crop Frame */}
                <div
                  data-testid="crop-frame"
                  onPointerDown={(e) => startCropDrag(e, 'move')}
                  style={{
                    left: `${draftCrop.x * 100}%`,
                    top: `${draftCrop.y * 100}%`,
                    width: `${draftCrop.width * 100}%`,
                    height: `${draftCrop.height * 100}%`,
                  }}
                  className={`absolute border-2 border-amber-400 shadow-[0_0_0_1px_rgba(0,0,0,0.65)] ${
                    effectivePanMode ? 'pointer-events-none' : 'cursor-move'
                  }`}
                >
                  {/* Rule of thirds hairlines (controlled by Settings) */}
                  {showCropGrid && (
                    <div
                      data-testid="crop-rule-of-thirds"
                      className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none"
                    >
                      <div className="border-r border-b border-white/30" />
                      <div className="border-r border-b border-white/30" />
                      <div className="border-b border-white/30" />
                      <div className="border-r border-b border-white/30" />
                      <div className="border-r border-b border-white/30" />
                      <div className="border-b border-white/30" />
                      <div className="border-r border-white/30" />
                      <div className="border-r border-white/30" />
                      <div />
                    </div>
                  )}

                  {/* Live Crop Pixel Readout Tag */}
                  <div className="absolute -top-7 left-0 px-2 py-0.5 rounded bg-zinc-950/90 border border-zinc-700/80 text-[11px] font-mono-num text-amber-300 whitespace-nowrap pointer-events-none">
                    {draftPixelW} × {draftPixelH} px
                  </div>

                  {/* 8 Resize Handles */}
                  {!effectivePanMode &&
                    HANDLES.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        aria-label={t.handleLabels[h.id]}
                        onPointerDown={(e) => startCropDrag(e, h.id)}
                        className={`absolute w-3.5 h-3.5 bg-amber-400 border-2 border-zinc-950 rounded-xs ${h.posClass} ${h.cursor} hover:scale-125 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
                      />
                    ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Drag-and-drop visual overlay (only when replacing an already-loaded image) */}
        {isDraggingOver && sourceImg && (
          <div className="absolute inset-4 rounded-xl border-2 border-dashed border-amber-400 bg-zinc-950/85 flex flex-col items-center justify-center pointer-events-none z-20">
            <Upload className="w-8 h-8 text-amber-400 mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold text-zinc-100">{t.dropReplace}</p>
          </div>
        )}
      </div>

      {/* Bottom Precision Zoom & Pan Bar */}
      {sourceImg && (
        <div className="flex items-center justify-between gap-2 sm:gap-4 px-3.5 sm:px-5 py-2 bg-[#0E1116] border-t border-zinc-800/80 text-xs">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPanMode((v) => !v)}
              aria-pressed={effectivePanMode}
              aria-label={t.panModeAria}
              title={t.panModeTitle}
              className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                effectivePanMode
                  ? 'bg-amber-400 text-zinc-950 font-semibold'
                  : 'text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800'
              }`}
            >
              <Hand className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.panLabel}</span>
            </button>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => onZoomChange(stepZoom(zoom, 'out'))}
              aria-label={t.zoomOutAria}
              className="p-1.5 rounded-md text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" aria-hidden="true" />
            </button>

            <input
              type="range"
              aria-label={t.zoomSliderAria}
              min={10}
              max={400}
              step={5}
              value={Math.round(zoom * 100)}
              onChange={(e) => onZoomChange(clampZoom(Number(e.target.value) / 100))}
              className="studio-slider hidden sm:block sm:w-28 md:w-36 mx-1"
            />

            <span
              data-testid="zoom-percentage"
              className="w-11 text-center font-mono-num text-zinc-200"
            >
              {Math.round(zoom * 100)}%
            </span>

            <button
              type="button"
              onClick={() => onZoomChange(stepZoom(zoom, 'in'))}
              aria-label={t.zoomInAria}
              className="p-1.5 rounded-md text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              aria-label={t.actualSizeAria}
              onClick={() => {
                onZoomChange(1);
                setPan({ x: 0, y: 0 });
              }}
              className="px-2 py-1.5 rounded-md text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 font-mono-num transition-colors whitespace-nowrap cursor-pointer"
            >
              100%
            </button>
            <button
              type="button"
              onClick={fitToViewport}
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.fitLabel}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

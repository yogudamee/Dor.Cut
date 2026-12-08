import {
  CompressionResult,
  CropRect,
  ExportFormat,
  ExportSettings,
  FilterAdjustments,
  TransformState,
} from '../types/editor';
import { encodeRgbaToBmpBytes } from './bmpEncoder';
import {
  applyPixelColorAndSharpen,
  buildCssFilterString,
  clamp,
  clampCropRect,
  computeExportDimensions,
  findOptimalQualityForTargetBytes,
  getOrientedDimensions,
} from './imageMath';

const formatSupportCache = new Map<ExportFormat, boolean>();
const orientedCanvasCache = new WeakMap<
  HTMLImageElement,
  { key: string; canvas: HTMLCanvasElement }
>();

export function isFormatSupportedInBrowser(format: ExportFormat): boolean {
  if (format === ExportFormat.PNG || format === ExportFormat.JPEG || format === ExportFormat.BMP) {
    return true;
  }
  const cached = formatSupportCache.get(format);
  if (cached !== undefined) return cached;

  if (typeof document === 'undefined') return true;
  try {
    const testCanvas = document.createElement('canvas');
    testCanvas.width = 2;
    testCanvas.height = 2;
    const dataUrl = testCanvas.toDataURL(format, 0.8);
    const supported = dataUrl.startsWith(`data:${format}`);
    formatSupportCache.set(format, supported);
    return supported;
  } catch {
    formatSupportCache.set(format, false);
    return false;
  }
}

function parseHexColorToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b];
    }
  }
  return [255, 255, 255];
}

/**
 * Renders the source HTMLImageElement onto an intermediate oriented canvas
 * applying 90-degree rotation quadrants, fine straighten angle, and H/V flips.
 * Results are cached per source image and transform key.
 */
export function renderOrientedSourceCanvas(
  sourceImg: HTMLImageElement,
  transform: TransformState
): HTMLCanvasElement {
  const key = `${transform.rotationQuadrant}|${transform.straightenDeg}|${transform.flipX ? 1 : 0}|${transform.flipY ? 1 : 0}`;
  const cached = orientedCanvasCache.get(sourceImg);
  if (cached && cached.key === key) {
    return cached.canvas;
  }

  const nw = sourceImg.naturalWidth || sourceImg.width;
  const nh = sourceImg.naturalHeight || sourceImg.height;
  const oriented = getOrientedDimensions(nw, nh, transform.rotationQuadrant);

  const canvas = document.createElement('canvas');
  canvas.width = oriented.width;
  canvas.height = oriented.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.save();
  ctx.translate(oriented.width / 2, oriented.height / 2);

  const totalRad = ((transform.rotationQuadrant + transform.straightenDeg) * Math.PI) / 180;
  ctx.rotate(totalRad);

  if (Math.abs(transform.straightenDeg) > 0.05) {
    const absRad = (Math.abs(transform.straightenDeg) * Math.PI) / 180;
    const aspect = nw / nh;
    const zoomFactor = Math.max(
      Math.cos(absRad) + Math.sin(absRad) / aspect,
      Math.cos(absRad) + Math.sin(absRad) * aspect
    );
    const safeScale = Math.min(1.8, Math.max(1, zoomFactor));
    ctx.scale(safeScale, safeScale);
  }

  ctx.scale(transform.flipX ? -1 : 1, transform.flipY ? -1 : 1);
  ctx.drawImage(sourceImg, -nw / 2, -nh / 2, nw, nh);
  ctx.restore();

  orientedCanvasCache.set(sourceImg, { key, canvas });
  return canvas;
}

/**
 * Renders the final cropped, resized, and filtered image onto a destination canvas.
 */
export function renderProcessedCanvas(
  sourceImg: HTMLImageElement,
  transform: TransformState,
  cropRect: CropRect,
  adjustments: FilterAdjustments,
  targetWidth: number,
  targetHeight: number,
  options?: {
    opaqueBackground?: string | null;
    skipFilters?: boolean;
  }
): HTMLCanvasElement {
  const orientedCanvas = renderOrientedSourceCanvas(sourceImg, transform);
  const safeCrop = clampCropRect(cropRect);

  const sx = safeCrop.x * orientedCanvas.width;
  const sy = safeCrop.y * orientedCanvas.height;
  const sw = Math.max(1, safeCrop.width * orientedCanvas.width);
  const sh = Math.max(1, safeCrop.height * orientedCanvas.height);

  const outW = Math.max(1, Math.round(targetWidth));
  const outH = Math.max(1, Math.round(targetHeight));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return outCanvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (options?.opaqueBackground) {
    ctx.fillStyle = options.opaqueBackground;
    ctx.fillRect(0, 0, outW, outH);
  }

  if (!options?.skipFilters) {
    const cssFilter = buildCssFilterString(adjustments);
    if (cssFilter !== 'none') {
      ctx.filter = cssFilter;
    }
  }

  ctx.drawImage(orientedCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
  ctx.filter = 'none';

  if (!options?.skipFilters) {
    if (
      adjustments.exposure !== 0 ||
      adjustments.temperature !== 0 ||
      adjustments.tint !== 0 ||
      adjustments.sharpen > 0
    ) {
      const imageData = ctx.getImageData(0, 0, outW, outH);
      applyPixelColorAndSharpen(
        imageData.data,
        outW,
        outH,
        adjustments.temperature,
        adjustments.tint,
        adjustments.sharpen,
        adjustments.exposure
      );
      ctx.putImageData(imageData, 0, 0);
    }

    if (adjustments.vignette > 0) {
      const strength = clamp(adjustments.vignette, 0, 100) / 100;
      const cx = outW / 2;
      const cy = outH / 2;
      const maxRadius = Math.hypot(cx, cy);
      const gradient = ctx.createRadialGradient(
        cx,
        cy,
        maxRadius * (0.42 - strength * 0.12),
        cx,
        cy,
        maxRadius
      );
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
      gradient.addColorStop(0.65, `rgba(0, 0, 0, ${(strength * 0.32).toFixed(3)})`);
      gradient.addColorStop(1, `rgba(0, 0, 0, ${(strength * 0.78).toFixed(3)})`);

      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, outW, outH);
      ctx.restore();
    }
  }

  return outCanvas;
}

function encodeCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  qualityNormalized: number,
  bgColorHex: string
): Promise<{ blob: Blob; actualMimeType: string }> {
  if (format === ExportFormat.BMP) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return Promise.resolve({
        blob: new Blob([], { type: ExportFormat.BMP }),
        actualMimeType: ExportFormat.BMP,
      });
    }
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const bmpBytes = encodeRgbaToBmpBytes(
      imgData.data,
      canvas.width,
      canvas.height,
      parseHexColorToRgb(bgColorHex)
    );
    const blob = new Blob([bmpBytes.buffer as ArrayBuffer], { type: ExportFormat.BMP });
    return Promise.resolve({ blob, actualMimeType: ExportFormat.BMP });
  }

  const targetMime =
    format === ExportFormat.AVIF && !isFormatSupportedInBrowser(ExportFormat.AVIF)
      ? ExportFormat.WebP
      : format;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('编码失败，请减小尺寸或换格式'));
          return;
        }
        resolve({ blob, actualMimeType: blob.type || targetMime });
      },
      targetMime,
      qualityNormalized
    );
  });
}

/**
 * Generates an encoded Blob, preview URL, exact byte size, and effective quality
 * according to all active crop, transform, filter, and smart compression settings.
 */
export async function generateCompressedOutput(
  sourceImg: HTMLImageElement,
  transform: TransformState,
  committedCrop: CropRect,
  adjustments: FilterAdjustments,
  exportSettings: ExportSettings,
  signal?: AbortSignal
): Promise<CompressionResult> {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const t0 = performance.now();
  const nw = sourceImg.naturalWidth || sourceImg.width;
  const nh = sourceImg.naturalHeight || sourceImg.height;

  const { outputWidth, outputHeight } = computeExportDimensions(
    nw,
    nh,
    transform.rotationQuadrant,
    committedCrop,
    exportSettings
  );

  const needsOpaqueBg =
    exportSettings.format === ExportFormat.JPEG || exportSettings.format === ExportFormat.BMP;

  const processedCanvas = renderProcessedCanvas(
    sourceImg,
    transform,
    committedCrop,
    adjustments,
    outputWidth,
    outputHeight,
    {
      opaqueBackground: needsOpaqueBg ? exportSettings.backgroundFill : null,
    }
  );

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const supportsLossyQuality =
    exportSettings.format === ExportFormat.WebP ||
    exportSettings.format === ExportFormat.JPEG ||
    exportSettings.format === ExportFormat.AVIF;

  let effectiveQuality = clamp(exportSettings.quality, 1, 100);
  let encoded: { blob: Blob; actualMimeType: string };

  if (supportsLossyQuality && exportSettings.targetSizeEnabled && exportSettings.targetSizeKb > 0) {
    const targetBytes = Math.round(exportSettings.targetSizeKb * 1024);
    const solved = await findOptimalQualityForTargetBytes(
      targetBytes,
      async (q) => {
        const res = await encodeCanvasToBlob(
          processedCanvas,
          exportSettings.format,
          q / 100,
          exportSettings.backgroundFill
        );
        return { ...res, byteSize: res.blob.size };
      },
      5,
      96,
      6,
      signal
    );
    effectiveQuality = solved.quality;
    encoded = { blob: solved.result.blob, actualMimeType: solved.result.actualMimeType };
  } else {
    encoded = await encodeCanvasToBlob(
      processedCanvas,
      exportSettings.format,
      effectiveQuality / 100,
      exportSettings.backgroundFill
    );
  }

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const previewUrl = URL.createObjectURL(encoded.blob);
  const elapsedMs = Math.max(1, Math.round(performance.now() - t0));

  return {
    blob: encoded.blob,
    previewUrl,
    byteSize: encoded.blob.size,
    width: outputWidth,
    height: outputHeight,
    effectiveQuality,
    actualMimeType: encoded.actualMimeType,
    elapsedMs,
  };
}

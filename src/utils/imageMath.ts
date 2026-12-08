import {
  AspectPresetId,
  CropRect,
  ExportSettings,
  FilterAdjustments,
  ResizeHandle,
  TransformState,
} from '../types/editor';

export const MIN_CROP_SIZE = 0.002;
export const MIN_HANDLE_CROP_SIZE = 0.03;
export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 5.0;

export const DEFAULT_ADJUSTMENTS: FilterAdjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  temperature: 0,
  tint: 0,
  exposure: 0,
  sepia: 0,
  hueRotate: 0,
  blur: 0,
  vignette: 0,
  sharpen: 0,
};

export const FULL_CROP_RECT: CropRect = {
  x: 0,
  y: 0,
  width: 1,
  height: 1,
};

export const DEFAULT_TRANSFORM: TransformState = {
  rotationQuadrant: 0,
  straightenDeg: 0,
  flipX: false,
  flipY: false,
};

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Normalizes ASCII and full-width Chinese IME digits, keeping only [0-9] characters.
 * Returns "" when empty so users can delete all digits freely while typing.
 */
export function sanitizeNumericDraft(raw: string): string {
  const normalized = raw.replace(/[０-９]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
  );
  return normalized.replace(/[^0-9]/g, '');
}

/**
 * Parses a numeric draft string ONLY if non-empty and already within [min, max].
 * Used for live preview while typing without clamping partial keystrokes (e.g. "1" -> "12" -> "1200").
 */
export function tryParseInRangeDraft(
  draft: string,
  min: number,
  max: number
): number | null {
  const clean = sanitizeNumericDraft(draft);
  if (clean.length === 0) return null;
  const parsed = Number.parseInt(clean, 10);
  if (!Number.isFinite(parsed)) return null;
  if (parsed < min || parsed > max) return null;
  return parsed;
}

/**
 * Commits a numeric draft string on Enter or blur, clamping into [min, max]
 * or restoring fallback if empty.
 */
export function resolveNumericDraftCommit(
  draft: string,
  min: number,
  max: number,
  fallback: number
): number {
  const clean = sanitizeNumericDraft(draft);
  if (clean.length === 0) {
    return clamp(Math.round(fallback), min, max);
  }
  const parsed = Number.parseInt(clean, 10);
  if (!Number.isFinite(parsed)) {
    return clamp(Math.round(fallback), min, max);
  }
  return clamp(parsed, min, max);
}

export function getOrientedDimensions(
  naturalWidth: number,
  naturalHeight: number,
  rotationQuadrant: 0 | 90 | 180 | 270
): { width: number; height: number } {
  const w = Math.max(1, Math.round(naturalWidth));
  const h = Math.max(1, Math.round(naturalHeight));
  if (rotationQuadrant === 90 || rotationQuadrant === 270) {
    return { width: h, height: w };
  }
  return { width: w, height: h };
}

export function getAspectRatioValue(preset: AspectPresetId): number | null {
  switch (preset) {
    case '1:1':
      return 1;
    case '4:3':
      return 4 / 3;
    case '3:2':
      return 3 / 2;
    case '16:9':
      return 16 / 9;
    case '9:16':
      return 9 / 16;
    case '3:4':
      return 3 / 4;
    case 'free':
    default:
      return null;
  }
}

export function clampCropRect(rect: CropRect): CropRect {
  const width = clamp(rect.width, MIN_CROP_SIZE, 1);
  const height = clamp(rect.height, MIN_CROP_SIZE, 1);
  const x = clamp(rect.x, 0, 1 - width);
  const y = clamp(rect.y, 0, 1 - height);
  return { x, y, width, height };
}

/**
 * Computes a centered crop rectangle matching targetAspect (width / height in pixels)
 * inside an oriented image of (imageWidth x imageHeight).
 */
export function createAspectCropRect(
  preset: AspectPresetId,
  imageWidth: number,
  imageHeight: number,
  currentRect?: CropRect
): CropRect {
  const targetAspect = getAspectRatioValue(preset);
  if (!targetAspect || imageWidth <= 0 || imageHeight <= 0) {
    return currentRect ? clampCropRect(currentRect) : { ...FULL_CROP_RECT };
  }

  const imageAspect = imageWidth / imageHeight;
  // Normalized width / height ratio needed so pixel (w * imageWidth) / (h * imageHeight) === targetAspect
  const normalizedRatio = targetAspect / imageAspect;

  let width = 1;
  let height = 1;

  if (normalizedRatio >= 1) {
    // Target is wider than image aspect -> full width, fractional height
    width = 1;
    height = 1 / normalizedRatio;
  } else {
    // Target is taller than image aspect -> full height, fractional width
    height = 1;
    width = normalizedRatio;
  }

  // Scale slightly to 90% if currentRect was full frame so handles are clearly visible, or fit centered
  const centerX = currentRect ? currentRect.x + currentRect.width / 2 : 0.5;
  const centerY = currentRect ? currentRect.y + currentRect.height / 2 : 0.5;

  return clampCropRect({
    x: centerX - width / 2,
    y: centerY - height / 2,
    width,
    height,
  });
}

/**
 * Moves a crop rectangle by normalized delta (dx, dy) without changing dimensions.
 */
export function moveCropRect(rect: CropRect, dx: number, dy: number): CropRect {
  return clampCropRect({
    x: rect.x + dx,
    y: rect.y + dy,
    width: rect.width,
    height: rect.height,
  });
}

/**
 * Resizes a crop rectangle from one of 8 handles, optionally locking pixel aspect ratio.
 */
export function resizeCropRectFromHandle(
  startRect: CropRect,
  handle: ResizeHandle,
  dx: number,
  dy: number,
  preset: AspectPresetId,
  imageWidth: number,
  imageHeight: number
): CropRect {
  let left = startRect.x;
  let right = startRect.x + startRect.width;
  let top = startRect.y;
  let bottom = startRect.y + startRect.height;

  if (handle.includes('w')) {
    left = clamp(left + dx, 0, right - MIN_HANDLE_CROP_SIZE);
  }
  if (handle.includes('e')) {
    right = clamp(right + dx, left + MIN_HANDLE_CROP_SIZE, 1);
  }
  if (handle.includes('n')) {
    top = clamp(top + dy, 0, bottom - MIN_HANDLE_CROP_SIZE);
  }
  if (handle.includes('s')) {
    bottom = clamp(bottom + dy, top + MIN_HANDLE_CROP_SIZE, 1);
  }

  let width = right - left;
  let height = bottom - top;

  const targetAspect = getAspectRatioValue(preset);
  if (targetAspect && imageWidth > 0 && imageHeight > 0) {
    const normalizedRatio = targetAspect / (imageWidth / imageHeight);

    if (handle === 'n' || handle === 's') {
      width = height * normalizedRatio;
      const centerX = (left + right) / 2;
      left = centerX - width / 2;
    } else {
      height = width / normalizedRatio;
      if (handle === 'w' || handle === 'e') {
        const centerY = (top + bottom) / 2;
        top = centerY - height / 2;
      } else if (handle.includes('n')) {
        top = bottom - height;
      } else {
        bottom = top + height;
      }
    }

    // If aspect-locked rect exceeds [0, 1] bounds, scale down proportionally
    if (width > 1) {
      width = 1;
      height = width / normalizedRatio;
    }
    if (height > 1) {
      height = 1;
      width = height * normalizedRatio;
    }
    if (width < MIN_HANDLE_CROP_SIZE) {
      width = MIN_HANDLE_CROP_SIZE;
      height = width / normalizedRatio;
    }
    if (height < MIN_HANDLE_CROP_SIZE) {
      height = MIN_HANDLE_CROP_SIZE;
      width = height * normalizedRatio;
    }

    if (handle.includes('w') && !handle.includes('e')) {
      left = clamp(right - width, 0, 1 - width);
    } else {
      left = clamp(left, 0, 1 - width);
    }

    if (handle.includes('n') && !handle.includes('s')) {
      top = clamp(bottom - height, 0, 1 - height);
    } else {
      top = clamp(top, 0, 1 - height);
    }

    return clampCropRect({ x: left, y: top, width, height });
  }

  return clampCropRect({ x: left, y: top, width, height });
}

export function clampZoom(zoom: number): number {
  return Math.round(clamp(zoom, MIN_ZOOM, MAX_ZOOM) * 1000) / 1000;
}

export function stepZoom(currentZoom: number, direction: 'in' | 'out'): number {
  const steps = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 1.0, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0];
  if (direction === 'in') {
    const next = steps.find((s) => s > currentZoom + 0.02);
    return next ?? MAX_ZOOM;
  }
  const prev = [...steps].reverse().find((s) => s < currentZoom - 0.02);
  return prev ?? MIN_ZOOM;
}

export function computeFitZoom(
  contentWidth: number,
  contentHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  padding = 48
): number {
  if (contentWidth <= 0 || contentHeight <= 0 || viewportWidth <= 0 || viewportHeight <= 0) {
    return 1;
  }
  const availW = Math.max(80, viewportWidth - padding * 2);
  const availH = Math.max(80, viewportHeight - padding * 2);
  const ratio = Math.min(availW / contentWidth, availH / contentHeight, 1.5);
  return clampZoom(ratio);
}

/**
 * Computes final pixel output dimensions after orientation, crop, and export scaling rules.
 */
export function computeExportDimensions(
  naturalWidth: number,
  naturalHeight: number,
  rotationQuadrant: 0 | 90 | 180 | 270,
  committedCrop: CropRect,
  exportSettings: Pick<ExportSettings, 'scaleMode' | 'scalePercent' | 'maxWidthPx'>
): { croppedWidth: number; croppedHeight: number; outputWidth: number; outputHeight: number } {
  const oriented = getOrientedDimensions(naturalWidth, naturalHeight, rotationQuadrant);
  const safeCrop = clampCropRect(committedCrop);
  const croppedWidth = Math.max(1, Math.round(oriented.width * safeCrop.width));
  const croppedHeight = Math.max(1, Math.round(oriented.height * safeCrop.height));

  let scale = 1;
  if (exportSettings.scaleMode === 'scale') {
    scale = clamp(exportSettings.scalePercent, 5, 200) / 100;
  } else if (exportSettings.scaleMode === 'maxWidth') {
    const targetMax = Math.max(64, exportSettings.maxWidthPx);
    if (croppedWidth > targetMax) {
      scale = targetMax / croppedWidth;
    }
  }

  return {
    croppedWidth,
    croppedHeight,
    outputWidth: Math.max(1, Math.round(croppedWidth * scale)),
    outputHeight: Math.max(1, Math.round(croppedHeight * scale)),
  };
}

export function isDefaultAdjustments(adj: FilterAdjustments): boolean {
  return (
    adj.brightness === 100 &&
    adj.contrast === 100 &&
    adj.saturation === 100 &&
    adj.temperature === 0 &&
    adj.tint === 0 &&
    adj.exposure === 0 &&
    adj.sepia === 0 &&
    adj.hueRotate === 0 &&
    adj.blur === 0 &&
    adj.vignette === 0 &&
    adj.sharpen === 0
  );
}

/**
 * Builds standard CSS/Canvas2D filter string for hardware-accelerated adjustments.
 */
export function buildCssFilterString(adj: FilterAdjustments): string {
  const effectiveBrightness = Math.max(10, Math.round(adj.brightness * (1 + adj.exposure / 100)));
  const parts: string[] = [];

  if (effectiveBrightness !== 100) {
    parts.push(`brightness(${effectiveBrightness}%)`);
  }
  if (adj.contrast !== 100) {
    parts.push(`contrast(${adj.contrast}%)`);
  }
  if (adj.saturation !== 100) {
    parts.push(`saturate(${adj.saturation}%)`);
  }
  if (adj.sepia > 0) {
    parts.push(`sepia(${adj.sepia}%)`);
  }
  if (adj.hueRotate !== 0) {
    parts.push(`hue-rotate(${adj.hueRotate}deg)`);
  }
  if (adj.blur > 0) {
    parts.push(`blur(${adj.blur}px)`);
  }

  return parts.length > 0 ? parts.join(' ') : 'none';
}

/**
 * Applies pixel-level temperature, tint, and 3x3 sharpening kernel in-place on RGBA buffer.
 * Separated as pure typed-array math so unit tests can verify without DOM.
 */
export function applyPixelColorAndSharpen(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  temperature: number,
  tint: number,
  sharpen: number
): void {
  const hasColorShift = temperature !== 0 || tint !== 0;
  if (hasColorShift) {
    // Warm (+temperature) boosts R and reduces B; Magenta (+tint) boosts R/B and reduces G
    const rDelta = temperature * 1.15 + tint * 0.45;
    const gDelta = -tint * 0.85 + temperature * 0.12;
    const bDelta = -temperature * 1.15 + tint * 0.45;

    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = clamp(pixels[i] + rDelta, 0, 255);
      pixels[i + 1] = clamp(pixels[i + 1] + gDelta, 0, 255);
      pixels[i + 2] = clamp(pixels[i + 2] + bDelta, 0, 255);
    }
  }

  if (sharpen > 0 && width >= 3 && height >= 3) {
    const amount = clamp(sharpen, 0, 100) / 100 * 0.85;
    const src = new Uint8ClampedArray(pixels);
    const rowStride = width * 4;

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * rowStride + x * 4;
        for (let c = 0; c < 3; c++) {
          const center = src[idx + c];
          const neighbors =
            src[idx - rowStride + c] +
            src[idx + rowStride + c] +
            src[idx - 4 + c] +
            src[idx + 4 + c];
          const laplacian = center * 4 - neighbors;
          pixels[idx + c] = clamp(Math.round(center + laplacian * amount * 0.35), 0, 255);
        }
      }
    }
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb < 100 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function computeSavingsPercent(originalBytes: number, compressedBytes: number): number {
  if (originalBytes <= 0 || compressedBytes <= 0) return 0;
  const ratio = ((originalBytes - compressedBytes) / originalBytes) * 100;
  return Math.round(ratio * 10) / 10;
}

/**
 * Pure async binary search solver to find highest quality Q in [minQ, maxQ]
 * whose encoded byte size <= targetBytes. If even minQ exceeds targetBytes, returns minQ result.
 */
export async function findOptimalQualityForTargetBytes<T extends { byteSize: number }>(
  targetBytes: number,
  encodeAtQuality: (quality: number) => Promise<T>,
  minQuality = 8,
  maxQuality = 96,
  maxIterations = 6
): Promise<{ quality: number; result: T }> {
  let low = clamp(Math.round(minQuality), 1, 100);
  let high = clamp(Math.round(maxQuality), low, 100);

  // Quick check at high quality first: if already under target, no degradation needed!
  const highRes = await encodeAtQuality(high);
  if (highRes.byteSize <= targetBytes) {
    return { quality: high, result: highRes };
  }

  // Check minimum quality bound
  const lowRes = await encodeAtQuality(low);
  if (lowRes.byteSize > targetBytes) {
    return { quality: low, result: lowRes };
  }

  let bestQuality = low;
  let bestResult = lowRes;

  for (let iter = 0; iter < maxIterations && low <= high; iter++) {
    const mid = Math.floor((low + high) / 2);
    if (mid === bestQuality || mid === high) break;

    const midRes = await encodeAtQuality(mid);
    if (midRes.byteSize <= targetBytes) {
      bestQuality = mid;
      bestResult = midRes;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return { quality: bestQuality, result: bestResult };
}

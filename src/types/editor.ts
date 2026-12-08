export enum WorkspaceTab {
  Crop = 'crop',
  Filters = 'filters',
  Compress = 'compress',
}

export enum ExportFormat {
  WebP = 'image/webp',
  JPEG = 'image/jpeg',
  PNG = 'image/png',
  AVIF = 'image/avif',
  BMP = 'image/bmp',
}

export type AspectPresetId = 'free' | '1:1' | '4:3' | '3:2' | '16:9' | '9:16' | '3:4';

export type FilterPresetId =
  | 'none'
  | 'vivid'
  | 'cinematic'
  | 'warmFilm'
  | 'fresh'
  | 'mono'
  | 'noir'
  | 'vintage';

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

/**
 * Normalized crop rectangle in [0, 1] space relative to the currently oriented image.
 */
export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TransformState {
  rotationQuadrant: 0 | 90 | 180 | 270;
  straightenDeg: number; // -30 to +30
  flipX: boolean;
  flipY: boolean;
}

export interface FilterAdjustments {
  brightness: number; // 50 to 150, default 100
  contrast: number; // 50 to 150, default 100
  saturation: number; // 0 to 200, default 100
  temperature: number; // -50 (cool) to +50 (warm), default 0
  tint: number; // -50 (green) to +50 (magenta), default 0
  exposure: number; // -40 to +40, default 0
  sepia: number; // 0 to 100, default 0
  hueRotate: number; // -180 to 180, default 0
  blur: number; // 0 to 10, default 0
  vignette: number; // 0 to 100, default 0
  sharpen: number; // 0 to 100, default 0
}

export interface EditSnapshot {
  transform: TransformState;
  aspectPreset: AspectPresetId;
  committedCrop: CropRect;
  draftCrop: CropRect;
  adjustments: FilterAdjustments;
}

export interface ExportSettings {
  format: ExportFormat;
  quality: number; // 1 to 100
  scaleMode: 'original' | 'scale' | 'maxWidth';
  scalePercent: number; // 10 to 200
  maxWidthPx: number; // e.g. 1920, 1280, 800
  targetSizeEnabled: boolean;
  targetSizeKb: number; // e.g. 200 KB
  backgroundFill: string; // Used when exporting transparent PNG to JPEG/BMP
}

export interface CompressionResult {
  blob: Blob;
  previewUrl: string;
  byteSize: number;
  width: number;
  height: number;
  effectiveQuality: number;
  actualMimeType: string;
  elapsedMs: number;
}

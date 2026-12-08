import {
  AspectPresetId,
  ExportFormat,
  FilterAdjustments,
  FilterPresetId,
} from '../types/editor';
import { DEFAULT_ADJUSTMENTS } from './imageMath';

export interface AspectOption {
  id: AspectPresetId;
  label: string;
  ratioHint: string;
}

export const ASPECT_OPTIONS: AspectOption[] = [
  { id: 'free', label: '自由', ratioHint: '自由' },
  { id: '1:1', label: '1:1', ratioHint: '1:1' },
  { id: '4:3', label: '4:3', ratioHint: '4:3' },
  { id: '3:2', label: '3:2', ratioHint: '3:2' },
  { id: '16:9', label: '16:9', ratioHint: '16:9' },
  { id: '3:4', label: '3:4', ratioHint: '3:4' },
  { id: '9:16', label: '9:16', ratioHint: '9:16' },
];

export interface FormatMeta {
  format: ExportFormat;
  shortLabel: string;
  extension: string;
  supportsQuality: boolean;
  supportsAlpha: boolean;
  description: string;
}

export const EXPORT_FORMATS: FormatMeta[] = [
  {
    format: ExportFormat.JPEG,
    shortLabel: 'JPEG',
    extension: 'jpg',
    supportsQuality: true,
    supportsAlpha: false,
    description: 'Universal photo',
  },
  {
    format: ExportFormat.PNG,
    shortLabel: 'PNG',
    extension: 'png',
    supportsQuality: false,
    supportsAlpha: true,
    description: 'Lossless · Alpha',
  },
  {
    format: ExportFormat.WebP,
    shortLabel: 'WebP',
    extension: 'webp',
    supportsQuality: true,
    supportsAlpha: true,
    description: 'Compact · Alpha',
  },
  {
    format: ExportFormat.AVIF,
    shortLabel: 'AVIF',
    extension: 'avif',
    supportsQuality: true,
    supportsAlpha: true,
    description: 'Ultra-small · High quality',
  },
  {
    format: ExportFormat.BMP,
    shortLabel: 'BMP',
    extension: 'bmp',
    supportsQuality: false,
    supportsAlpha: false,
    description: 'Uncompressed bitmap',
  },
];

export interface FilterPresetMeta {
  id: FilterPresetId;
  swatchGradient: string;
  adjustments: Partial<FilterAdjustments>;
}

export const FILTER_PRESETS: FilterPresetMeta[] = [
  {
    id: 'none',
    swatchGradient: 'linear-gradient(135deg, #27272a 0%, #52525b 100%)',
    adjustments: {},
  },
  {
    id: 'vivid',
    swatchGradient: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 50%, #3b82f6 100%)',
    adjustments: { contrast: 112, saturation: 124, exposure: 4, sharpen: 16 },
  },
  {
    id: 'cinematic',
    swatchGradient: 'linear-gradient(135deg, #0f766e 0%, #1e293b 55%, #d97706 100%)',
    adjustments: {
      contrast: 116,
      saturation: 88,
      temperature: -8,
      tint: 6,
      exposure: -4,
      vignette: 34,
    },
  },
  {
    id: 'warmFilm',
    swatchGradient: 'linear-gradient(135deg, #fbbf24 0%, #b45309 60%, #451a03 100%)',
    adjustments: {
      brightness: 104,
      contrast: 108,
      saturation: 94,
      temperature: 22,
      sepia: 16,
      vignette: 22,
    },
  },
  {
    id: 'fresh',
    swatchGradient: 'linear-gradient(135deg, #bae6fd 0%, #38bdf8 50%, #34d399 100%)',
    adjustments: {
      brightness: 106,
      exposure: 10,
      contrast: 94,
      saturation: 108,
      temperature: -6,
      sharpen: 10,
    },
  },
  {
    id: 'mono',
    swatchGradient: 'linear-gradient(135deg, #e4e4e7 0%, #71717a 55%, #18181b 100%)',
    adjustments: { saturation: 0, contrast: 124, brightness: 104, sharpen: 20, vignette: 24 },
  },
  {
    id: 'noir',
    swatchGradient: 'linear-gradient(135deg, #a1a1aa 0%, #27272a 45%, #09090b 100%)',
    adjustments: { saturation: 0, contrast: 138, exposure: -10, sharpen: 24, vignette: 46 },
  },
  {
    id: 'vintage',
    swatchGradient: 'linear-gradient(135deg, #fcd34d 0%, #92400e 55%, #292524 100%)',
    adjustments: { sepia: 32, contrast: 92, saturation: 82, temperature: 14, vignette: 30 },
  },
];

const ADJUSTMENT_KEYS: (keyof FilterAdjustments)[] = [
  'brightness',
  'contrast',
  'saturation',
  'temperature',
  'tint',
  'exposure',
  'sepia',
  'hueRotate',
  'blur',
  'vignette',
  'sharpen',
];

export function buildPresetAdjustments(id: FilterPresetId): FilterAdjustments {
  const preset = FILTER_PRESETS.find((p) => p.id === id);
  return {
    ...DEFAULT_ADJUSTMENTS,
    ...(preset?.adjustments ?? {}),
  };
}

export function findMatchingPresetId(adj: FilterAdjustments): FilterPresetId | null {
  for (const preset of FILTER_PRESETS) {
    const candidate = { ...DEFAULT_ADJUSTMENTS, ...preset.adjustments };
    if (ADJUSTMENT_KEYS.every((k) => candidate[k] === adj[k])) {
      return preset.id;
    }
  }
  return null;
}

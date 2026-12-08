import { AspectPresetId, ExportFormat } from '../types/editor';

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

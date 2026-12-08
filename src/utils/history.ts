import { CropRect, EditSnapshot, FilterAdjustments } from '../types/editor';

export const MAX_HISTORY_ENTRIES = 50;

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  lastCoalesceKey: string | null;
  lastCoalesceAt: number;
}

export function createHistory<T>(initial: T): HistoryState<T> {
  return {
    past: [],
    present: initial,
    future: [],
    lastCoalesceKey: null,
    lastCoalesceAt: 0,
  };
}

export function canUndo<T>(state: HistoryState<T>): boolean {
  return state.past.length > 0;
}

export function canRedo<T>(state: HistoryState<T>): boolean {
  return state.future.length > 0;
}

export function pushHistory<T>(
  state: HistoryState<T>,
  next: T,
  options?: {
    isEqual?: (a: T, b: T) => boolean;
    coalesceKey?: string;
    coalesceWindowMs?: number;
    now?: number;
  }
): HistoryState<T> {
  if (options?.isEqual?.(state.present, next)) {
    return state;
  }

  const now = options?.now ?? Date.now();
  const windowMs = options?.coalesceWindowMs ?? 450;
  const coalesceKey = options?.coalesceKey ?? null;

  if (
    coalesceKey !== null &&
    state.lastCoalesceKey === coalesceKey &&
    now - state.lastCoalesceAt <= windowMs &&
    state.past.length > 0
  ) {
    return {
      past: state.past,
      present: next,
      future: [],
      lastCoalesceKey: coalesceKey,
      lastCoalesceAt: now,
    };
  }

  const nextPast =
    state.past.length >= MAX_HISTORY_ENTRIES
      ? [...state.past.slice(state.past.length - MAX_HISTORY_ENTRIES + 1), state.present]
      : [...state.past, state.present];

  return {
    past: nextPast,
    present: next,
    future: [],
    lastCoalesceKey: coalesceKey,
    lastCoalesceAt: now,
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  const nextPast = state.past.slice(0, -1);
  return {
    past: nextPast,
    present: previous,
    future: [state.present, ...state.future],
    lastCoalesceKey: null,
    lastCoalesceAt: 0,
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  const [next, ...restFuture] = state.future;
  const nextPast =
    state.past.length >= MAX_HISTORY_ENTRIES
      ? [...state.past.slice(state.past.length - MAX_HISTORY_ENTRIES + 1), state.present]
      : [...state.past, state.present];
  return {
    past: nextPast,
    present: next,
    future: restFuture,
    lastCoalesceKey: null,
    lastCoalesceAt: 0,
  };
}

function cropRectsEqual(a: CropRect, b: CropRect): boolean {
  return (
    Math.abs(a.x - b.x) < 1e-6 &&
    Math.abs(a.y - b.y) < 1e-6 &&
    Math.abs(a.width - b.width) < 1e-6 &&
    Math.abs(a.height - b.height) < 1e-6
  );
}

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

export function areEditSnapshotsEqual(a: EditSnapshot, b: EditSnapshot): boolean {
  if (a === b) return true;
  if (
    a.aspectPreset !== b.aspectPreset ||
    a.transform.rotationQuadrant !== b.transform.rotationQuadrant ||
    a.transform.straightenDeg !== b.transform.straightenDeg ||
    a.transform.flipX !== b.transform.flipX ||
    a.transform.flipY !== b.transform.flipY
  ) {
    return false;
  }
  if (!cropRectsEqual(a.committedCrop, b.committedCrop)) return false;
  if (!cropRectsEqual(a.draftCrop, b.draftCrop)) return false;
  for (const key of ADJUSTMENT_KEYS) {
    if (a.adjustments[key] !== b.adjustments[key]) return false;
  }
  return true;
}

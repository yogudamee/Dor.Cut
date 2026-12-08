import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_HISTORY_ENTRIES,
  areEditSnapshotsEqual,
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
} from './history';
import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_TRANSFORM,
  FULL_CROP_RECT,
} from './imageMath';

test('createHistory, pushHistory, undoHistory, and redoHistory manage state cleanly', () => {
  let h = createHistory(0);
  assert.equal(canUndo(h), false);
  assert.equal(canRedo(h), false);

  // No-op push does not pollute history
  h = pushHistory(h, 0, { isEqual: (a, b) => a === b });
  assert.equal(canUndo(h), false);

  h = pushHistory(h, 1);
  h = pushHistory(h, 2);
  assert.equal(h.present, 2);
  assert.equal(canUndo(h), true);
  assert.equal(canRedo(h), false);

  h = undoHistory(h);
  assert.equal(h.present, 1);
  assert.equal(canUndo(h), true);
  assert.equal(canRedo(h), true);

  // New push after undo clears redo stack
  h = pushHistory(h, 9);
  assert.equal(h.present, 9);
  assert.equal(canRedo(h), false);

  h = undoHistory(h);
  assert.equal(h.present, 1);
  h = redoHistory(h);
  assert.equal(h.present, 9);
});

test('pushHistory coalesces rapid updates sharing a coalesceKey within window', () => {
  let h = createHistory(100);
  h = pushHistory(h, 105, { coalesceKey: 'filter:brightness', now: 1000 });
  h = pushHistory(h, 112, { coalesceKey: 'filter:brightness', now: 1150 });
  h = pushHistory(h, 120, { coalesceKey: 'filter:brightness', now: 1300 });

  assert.equal(h.present, 120);
  assert.equal(h.past.length, 1);
  assert.equal(h.past[0], 100);

  // Different coalesceKey or expired window creates a new undo checkpoint
  h = pushHistory(h, 130, { coalesceKey: 'filter:brightness', now: 2500 });
  assert.equal(h.past.length, 2);
  assert.equal(h.past[1], 120);

  h = pushHistory(h, 135, { coalesceKey: 'filter:contrast', now: 2600 });
  assert.equal(h.past.length, 3);
});

test('pushHistory caps past entries at MAX_HISTORY_ENTRIES', () => {
  let h = createHistory(0);
  for (let i = 1; i <= MAX_HISTORY_ENTRIES + 15; i++) {
    h = pushHistory(h, i);
  }
  assert.equal(h.past.length, MAX_HISTORY_ENTRIES);
  assert.equal(h.present, MAX_HISTORY_ENTRIES + 15);
  assert.equal(h.past[0], 15);
});

test('areEditSnapshotsEqual compares nested transform, crop, and adjustments', () => {
  const base = {
    transform: { ...DEFAULT_TRANSFORM },
    aspectPreset: 'free' as const,
    committedCrop: { ...FULL_CROP_RECT },
    draftCrop: { ...FULL_CROP_RECT },
    adjustments: { ...DEFAULT_ADJUSTMENTS },
  };
  const same = {
    transform: { ...DEFAULT_TRANSFORM },
    aspectPreset: 'free' as const,
    committedCrop: { ...FULL_CROP_RECT },
    draftCrop: { ...FULL_CROP_RECT },
    adjustments: { ...DEFAULT_ADJUSTMENTS },
  };
  const modified = {
    ...same,
    adjustments: { ...DEFAULT_ADJUSTMENTS, exposure: 12 },
  };

  assert.equal(areEditSnapshotsEqual(base, same), true);
  assert.equal(areEditSnapshotsEqual(base, modified), false);
});

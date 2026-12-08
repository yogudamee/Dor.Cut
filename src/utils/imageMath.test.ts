import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ADJUSTMENTS,
  applyPixelColorAndSharpen,
  buildCssFilterString,
  buildExposureLut,
  clampCropRect,
  computeCursorZoomPan,
  computeExportDimensions,
  computeFitZoom,
  computeSavingsPercent,
  createAspectCropRect,
  findOptimalQualityForTargetBytes,
  flipCropRect,
  formatBytes,
  getOrientedDimensions,
  moveCropRect,
  resizeCropRectByPixels,
  resizeCropRectFromHandle,
  resolveNumericDraftCommit,
  rotateAspectPreset,
  rotateCropRect,
  sanitizeNumericDraft,
  stepZoom,
  tryParseInRangeDraft,
} from './imageMath';
import { buildPresetAdjustments, findMatchingPresetId } from './filterPresets';
import { encodeRgbaToBmpBytes } from './bmpEncoder';

test('getOrientedDimensions swaps width and height on 90 and 270 degree rotations', () => {
  assert.deepEqual(getOrientedDimensions(1920, 1080, 0), { width: 1920, height: 1080 });
  assert.deepEqual(getOrientedDimensions(1920, 1080, 90), { width: 1080, height: 1920 });
  assert.deepEqual(getOrientedDimensions(1920, 1080, 180), { width: 1920, height: 1080 });
  assert.deepEqual(getOrientedDimensions(1920, 1080, 270), { width: 1080, height: 1920 });
});

test('createAspectCropRect produces exact pixel square 1:1 crop inside 16:9 image', () => {
  const rect = createAspectCropRect('1:1', 1600, 900);
  const pixelWidth = Math.round(rect.width * 1600);
  const pixelHeight = Math.round(rect.height * 900);
  assert.equal(pixelWidth, 900);
  assert.equal(pixelHeight, 900);
  assert.ok(Math.abs(rect.x - (1 - rect.width) / 2) < 1e-6);
});

test('clampCropRect and moveCropRect keep crop region inside [0, 1] bounds', () => {
  const clamped = clampCropRect({ x: -0.2, y: 0.8, width: 0.5, height: 0.5 });
  assert.equal(clamped.x, 0);
  assert.equal(clamped.y, 0.5);

  const moved = moveCropRect({ x: 0.2, y: 0.2, width: 0.4, height: 0.4 }, 0.9, -0.5);
  assert.ok(Math.abs(moved.x - 0.6) < 1e-6);
  assert.equal(moved.y, 0);
});

test('resizeCropRectFromHandle preserves locked 4:3 pixel aspect ratio', () => {
  const initial = createAspectCropRect('4:3', 1200, 900);
  const resized = resizeCropRectFromHandle(initial, 'se', -0.25, -0.25, '4:3', 1200, 900);
  const pxW = resized.width * 1200;
  const pxH = resized.height * 900;
  assert.ok(Math.abs(pxW / pxH - 4 / 3) < 1e-3);
});

test('stepZoom and computeFitZoom calculate predictable zoom steps', () => {
  assert.equal(stepZoom(1.0, 'in'), 1.25);
  assert.equal(stepZoom(1.0, 'out'), 0.75);
  const fit = computeFitZoom(2000, 1000, 1096, 700, 48);
  assert.equal(fit, 0.5);
});

test('computeExportDimensions handles rotation, crop, percentage scale, and maxWidth constraints', () => {
  const dims = computeExportDimensions(
    2000,
    1000,
    90, // oriented: 1000 x 2000
    { x: 0, y: 0.25, width: 1, height: 0.5 }, // cropped: 1000 x 1000
    { scaleMode: 'maxWidth', scalePercent: 100, maxWidthPx: 640 }
  );
  assert.equal(dims.croppedWidth, 1000);
  assert.equal(dims.croppedHeight, 1000);
  assert.equal(dims.outputWidth, 640);
  assert.equal(dims.outputHeight, 640);
});

test('buildCssFilterString returns none for defaults and composes active filters', () => {
  assert.equal(buildCssFilterString(DEFAULT_ADJUSTMENTS), 'none');
  const css = buildCssFilterString({
    ...DEFAULT_ADJUSTMENTS,
    brightness: 110,
    contrast: 120,
    saturation: 85,
    sepia: 20,
  });
  assert.equal(css, 'brightness(110%) contrast(120%) saturate(85%) sepia(20%)');
});

test('applyPixelColorAndSharpen shifts warm temperature R up and B down cleanly', () => {
  const pixels = new Uint8ClampedArray([120, 120, 120, 255]);
  applyPixelColorAndSharpen(pixels, 1, 1, 20, 0, 0);
  assert.ok(pixels[0] > 120, 'Red channel increases on warm temperature');
  assert.ok(pixels[2] < 120, 'Blue channel decreases on warm temperature');
  assert.equal(pixels[3], 255, 'Alpha channel preserved');
});

test('encodeRgbaToBmpBytes writes valid 24-bit BM header and 4-byte padded scanlines', () => {
  // 3x2 pixel buffer (3 * 3 = 9 bytes per row -> 3 bytes padding -> 12 bytes stride)
  const rgba = new Uint8ClampedArray(3 * 2 * 4).fill(200);
  // First pixel pure red (R=255, G=0, B=0, A=255)
  rgba[0] = 255;
  rgba[1] = 0;
  rgba[2] = 0;
  rgba[3] = 255;

  const bmp = encodeRgbaToBmpBytes(rgba, 3, 2);
  assert.equal(bmp[0], 0x42); // 'B'
  assert.equal(bmp[1], 0x4d); // 'M'
  assert.equal(bmp.byteLength, 54 + 12 * 2);
  // First pixel in BGR order at offset 54: B=0, G=0, R=255
  assert.equal(bmp[54], 0);
  assert.equal(bmp[55], 0);
  assert.equal(bmp[56], 255);
});

test('formatBytes and computeSavingsPercent format human-readable storage savings', () => {
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(45 * 1024), '45.0 KB');
  assert.equal(formatBytes(2.5 * 1024 * 1024), '2.50 MB');
  assert.equal(computeSavingsPercent(1000000, 250000), 75);
});

test('findOptimalQualityForTargetBytes binary-searches highest quality under byte budget', async () => {
  // Simulated monotonic size curve: byteSize = quality * 2000 bytes
  const solved = await findOptimalQualityForTargetBytes(
    95000, // 95 KB budget -> max quality where q * 2000 <= 95000 is q = 47 (94,000 bytes)
    async (q) => ({ q, byteSize: q * 2000 }),
    5,
    96,
    8
  );
  assert.ok(solved.result.byteSize <= 95000);
  assert.ok(solved.quality >= 45 && solved.quality <= 47);
});

test('numeric draft helpers allow deleting 1660 to empty and typing 1 -> 12 -> 120 -> 1200 without snapping to 83', () => {
  // Deleting "1660" character by character down to ""
  assert.equal(sanitizeNumericDraft('166'), '166');
  assert.equal(sanitizeNumericDraft('16'), '16');
  assert.equal(sanitizeNumericDraft('1'), '1');
  assert.equal(sanitizeNumericDraft(''), '');

  // Typing "1" -> below min=8 returns null for live preview so draft stays "1" untouched
  assert.equal(tryParseInRangeDraft('1', 8, 1660), null);
  // Typing "12", "120", "1200" -> all valid in-range live values
  assert.equal(tryParseInRangeDraft('12', 8, 1660), 12);
  assert.equal(tryParseInRangeDraft('120', 8, 1660), 120);
  assert.equal(tryParseInRangeDraft('1200', 8, 1660), 1200);

  // Full-width Chinese IME digits normalize cleanly
  assert.equal(sanitizeNumericDraft('１２００px'), '1200');
  assert.equal(resolveNumericDraftCommit('１２００', 8, 1660, 1660), 1200);
  assert.equal(resolveNumericDraftCommit('', 8, 1660, 1200), 1200);
  assert.equal(resolveNumericDraftCommit('9999', 8, 1660, 1200), 1660);
});

test('clampCropRect preserves exact small pixel crops below 5% (no longer snapping 1660px image to 83px)', () => {
  const imageWidth = 1660;
  const targetPx = 40; // < 83px (5% of 1660)
  const clamped = clampCropRect({ x: 0, y: 0, width: targetPx / imageWidth, height: 0.5 });
  assert.equal(Math.round(clamped.width * imageWidth), 40);
});

test('rotateCropRect, flipCropRect, and rotateAspectPreset preserve crop geometry across transforms', () => {
  const topLeft = { x: 0.1, y: 0.2, width: 0.3, height: 0.25 };
  const cw1 = rotateCropRect(topLeft, 'cw');
  assert.ok(Math.abs(cw1.x - (1 - 0.45)) < 1e-6);
  assert.ok(Math.abs(cw1.y - 0.1) < 1e-6);
  assert.ok(Math.abs(cw1.width - 0.25) < 1e-6);
  assert.ok(Math.abs(cw1.height - 0.3) < 1e-6);

  // CW then CCW returns original rect
  const back = rotateCropRect(cw1, 'ccw');
  assert.ok(Math.abs(back.x - topLeft.x) < 1e-6);
  assert.ok(Math.abs(back.y - topLeft.y) < 1e-6);
  assert.ok(Math.abs(back.width - topLeft.width) < 1e-6);
  assert.ok(Math.abs(back.height - topLeft.height) < 1e-6);

  // 4x CW rotation returns original rect
  let r = topLeft;
  for (let i = 0; i < 4; i++) r = rotateCropRect(r, 'cw');
  assert.ok(Math.abs(r.x - topLeft.x) < 1e-6);
  assert.ok(Math.abs(r.y - topLeft.y) < 1e-6);

  // Flip X / Y mirrors coordinates
  const fx = flipCropRect(topLeft, 'x');
  assert.ok(Math.abs(fx.x - 0.6) < 1e-6);
  assert.equal(fx.y, topLeft.y);
  const fy = flipCropRect(topLeft, 'y');
  assert.ok(Math.abs(fy.y - 0.55) < 1e-6);

  assert.equal(rotateAspectPreset('16:9'), '9:16');
  assert.equal(rotateAspectPreset('4:3'), '3:4');
  assert.equal(rotateAspectPreset('1:1'), '1:1');
});

test('resizeCropRectByPixels supports unlocked and aspect-locked pixel sizing', () => {
  const start = createAspectCropRect('16:9', 1920, 1080);
  const locked = resizeCropRectByPixels(start, 1920, 1080, 'width', 960, 16 / 9, 8);
  assert.equal(Math.round(locked.width * 1920), 960);
  assert.equal(Math.round(locked.height * 1080), 540);

  // Clamps gracefully if derived companion height exceeds image height
  const bounded = resizeCropRectByPixels(start, 1000, 500, 'width', 1000, 1, 8);
  assert.equal(Math.round(bounded.width * 1000), 500);
  assert.equal(Math.round(bounded.height * 500), 500);

  const unlocked = resizeCropRectByPixels(start, 1920, 1080, 'width', 640, null, 8);
  assert.equal(Math.round(unlocked.width * 1920), 640);
  assert.equal(Math.round(unlocked.height * 1080), 1080);
});

test('computeCursorZoomPan keeps cursor-anchored point stationary across zoom levels', () => {
  const unchanged = computeCursorZoomPan({ x: 20, y: -10 }, 1, 2, 0, 0);
  assert.deepEqual(unchanged, { x: 40, y: -20 });

  // Point under cursor (cursorOffset = 100, 50) at oldZoom=1 with pan=(0,0) has world coord (100, 50).
  // After zooming to 2x, pan becomes (-100, -50), so screen coord = pan + world*2 = (-100 + 200, -50 + 100) = (100, 50).
  const anchored = computeCursorZoomPan({ x: 0, y: 0 }, 1, 2, 100, 50);
  assert.deepEqual(anchored, { x: -100, y: -50 });
});

test('buildExposureLut and applyPixelColorAndSharpen apply non-linear exposure cleanly', () => {
  const cssOnlyExposure = buildCssFilterString({ ...DEFAULT_ADJUSTMENTS, exposure: 20 });
  assert.equal(cssOnlyExposure, 'none');

  const brightLut = buildExposureLut(25);
  assert.equal(brightLut[0], 0);
  assert.ok(brightLut[128] > 128, 'Positive EV lifts midtones');
  assert.ok(brightLut[255] <= 255);

  const darkLut = buildExposureLut(-25);
  assert.equal(darkLut[0], 0);
  assert.ok(darkLut[128] < 128, 'Negative EV darkens midtones');

  const pixels = new Uint8ClampedArray([128, 128, 128, 255]);
  applyPixelColorAndSharpen(pixels, 1, 1, 0, 0, 0, 20);
  assert.ok(pixels[0] > 128);
  assert.equal(pixels[3], 255);
});

test('filter presets build valid FilterAdjustments and detect exact preset matches', () => {
  const mono = buildPresetAdjustments('mono');
  assert.equal(mono.saturation, 0);
  assert.equal(findMatchingPresetId(mono), 'mono');
  assert.equal(findMatchingPresetId(DEFAULT_ADJUSTMENTS), 'none');
  assert.equal(findMatchingPresetId({ ...mono, contrast: 99 }), null);
});

test('findOptimalQualityForTargetBytes aborts immediately when signal is aborted', async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    findOptimalQualityForTargetBytes(
      50000,
      async (q) => ({ q, byteSize: q * 1000 }),
      5,
      96,
      6,
      controller.signal
    ),
    { name: 'AbortError' }
  );
});

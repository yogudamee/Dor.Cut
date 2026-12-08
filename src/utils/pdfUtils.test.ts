import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePdfRenderDimensions,
  formatPdfPageImageName,
  isPdfFile,
} from './pdfUtils';

test('isPdfFile detects PDFs by mime type or .pdf extension', () => {
  assert.equal(isPdfFile({ name: 'report.pdf', type: 'application/pdf' }), true);
  assert.equal(isPdfFile({ name: 'SCAN.PDF', type: '' }), true);
  assert.equal(isPdfFile({ name: 'photo.jpg', type: 'image/jpeg' }), false);
});

test('computePdfRenderDimensions scales accurately and caps huge pages safely', () => {
  const normal = computePdfRenderDimensions(595, 842, 2);
  assert.equal(normal.width, 1190);
  assert.equal(normal.height, 1684);
  assert.equal(normal.effectiveScale, 2);

  const huge = computePdfRenderDimensions(3000, 4000, 2, 4096);
  assert.equal(huge.height, 4096);
  assert.ok(huge.effectiveScale < 2);
});

test('formatPdfPageImageName formats single-page and multi-page image filenames cleanly', () => {
  assert.equal(formatPdfPageImageName('poster.pdf', 1, 1), 'poster.png');
  assert.equal(formatPdfPageImageName('slides.pdf', 2, 8), 'slides-p2.png');
  assert.equal(formatPdfPageImageName('slides.pdf', 2, 12), 'slides-p02.png');
});

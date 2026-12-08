export function isPdfFile(file: { name?: string; type?: string }): boolean {
  if (file.type === 'application/pdf') return true;
  if (typeof file.name === 'string' && file.name.toLowerCase().endsWith('.pdf')) return true;
  return false;
}

/**
 * Computes safe pixel dimensions for rendering a PDF page at target scale without exceeding canvas limits.
 */
export function computePdfRenderDimensions(
  pageWidthPt: number,
  pageHeightPt: number,
  scale = 2,
  maxEdgePx = 4096
): { width: number; height: number; effectiveScale: number } {
  const safeW = Math.max(1, pageWidthPt);
  const safeH = Math.max(1, pageHeightPt);
  const desiredScale = Math.max(0.25, scale);
  const longestAtDesired = Math.max(safeW, safeH) * desiredScale;
  const effectiveScale =
    longestAtDesired > maxEdgePx ? maxEdgePx / Math.max(safeW, safeH) : desiredScale;

  return {
    width: Math.max(1, Math.round(safeW * effectiveScale)),
    height: Math.max(1, Math.round(safeH * effectiveScale)),
    effectiveScale,
  };
}

export function formatPdfPageImageName(
  pdfFileName: string,
  pageNumber: number,
  totalPages: number
): string {
  const stem = pdfFileName.replace(/\.pdf$/i, '').trim() || 'document';
  if (totalPages <= 1) {
    return `${stem}.png`;
  }
  const padWidth = String(totalPages).length;
  const padded = String(pageNumber).padStart(padWidth, '0');
  return `${stem}-p${padded}.png`;
}

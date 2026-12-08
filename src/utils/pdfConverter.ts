import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { computePdfRenderDimensions, formatPdfPageImageName } from './pdfUtils';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface LoadedPdfSession {
  doc: pdfjsLib.PDFDocumentProxy;
  fileName: string;
  numPages: number;
  destroy: () => Promise<void>;
}

/**
 * Loads a local PDF File into an in-memory pdf.js session.
 */
export async function loadPdfFromFile(file: File): Promise<LoadedPdfSession> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });
  const doc = await loadingTask.promise;
  return {
    doc,
    fileName: file.name,
    numPages: doc.numPages,
    destroy: async () => {
      try {
        await loadingTask.destroy();
      } catch {
        // Ignore teardown errors if already destroyed
      }
    },
  };
}

/**
 * Automatically converts a 1-based PDF page into a crisp PNG File ready for the image editor.
 */
export async function renderPdfPageToImageFile(
  session: LoadedPdfSession,
  pageNumber: number,
  scale = 2
): Promise<File> {
  const page = await session.doc.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const dims = computePdfRenderDimensions(baseViewport.width, baseViewport.height, scale);
  const viewport = page.getViewport({ scale: dims.effectiveScale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context unavailable');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport,
    canvas,
  }).promise;

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) {
        reject(new Error('Failed to render page'));
        return;
      }
      resolve(b);
    }, 'image/png');
  });

  page.cleanup();

  const outName = formatPdfPageImageName(session.fileName, pageNumber, session.numPages);
  return new File([blob], outName, { type: 'image/png' });
}

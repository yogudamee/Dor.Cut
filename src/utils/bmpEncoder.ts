/**
 * Encodes raw RGBA pixel buffer into a standard 24-bit uncompressed Windows BMP binary buffer.
 * Pure TypeScript implementation with zero browser/DOM dependencies.
 */
export function encodeRgbaToBmpBytes(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  bgColorRgb: [number, number, number] = [255, 255, 255]
): Uint8Array {
  const safeW = Math.max(1, Math.floor(width));
  const safeH = Math.max(1, Math.floor(height));

  // Each 24-bit scanline must be padded to a multiple of 4 bytes
  const rowBytesUnpadded = safeW * 3;
  const rowPadding = (4 - (rowBytesUnpadded % 4)) % 4;
  const rowStride = rowBytesUnpadded + rowPadding;
  const pixelArraySize = rowStride * safeH;
  const headerSize = 14 + 40; // BITMAPFILEHEADER (14) + BITMAPINFOHEADER (40)
  const totalFileSize = headerSize + pixelArraySize;

  const buffer = new ArrayBuffer(totalFileSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // --- BITMAPFILEHEADER (14 bytes) ---
  bytes[0] = 0x42; // 'B'
  bytes[1] = 0x4d; // 'M'
  view.setUint32(2, totalFileSize, true);
  view.setUint16(6, 0, true);
  view.setUint16(8, 0, true);
  view.setUint32(10, headerSize, true);

  // --- BITMAPINFOHEADER (40 bytes) ---
  view.setUint32(14, 40, true); // biSize
  view.setInt32(18, safeW, true); // biWidth
  view.setInt32(22, -safeH, true); // negative biHeight = top-down DIB
  view.setUint16(26, 1, true); // biPlanes
  view.setUint16(28, 24, true); // biBitCount (24-bit BGR)
  view.setUint32(30, 0, true); // BI_RGB uncompressed
  view.setUint32(34, pixelArraySize, true);
  view.setInt32(38, 2835, true); // 72 DPI horizontal
  view.setInt32(42, 2835, true); // 72 DPI vertical
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);

  const [bgR, bgG, bgB] = bgColorRgb;

  for (let y = 0; y < safeH; y++) {
    let dstOffset = headerSize + y * rowStride;
    const srcRowOffset = y * safeW * 4;

    for (let x = 0; x < safeW; x++) {
      const srcIdx = srcRowOffset + x * 4;
      const alpha = (rgba[srcIdx + 3] ?? 255) / 255;
      const r = Math.round((rgba[srcIdx] ?? 0) * alpha + bgR * (1 - alpha));
      const g = Math.round((rgba[srcIdx + 1] ?? 0) * alpha + bgG * (1 - alpha));
      const b = Math.round((rgba[srcIdx + 2] ?? 0) * alpha + bgB * (1 - alpha));

      // BMP stores channels in B, G, R order
      bytes[dstOffset] = b;
      bytes[dstOffset + 1] = g;
      bytes[dstOffset + 2] = r;
      dstOffset += 3;
    }
  }

  return bytes;
}

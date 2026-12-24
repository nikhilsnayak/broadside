// Ported from png-js (lib/png-js.js), MIT License, Copyright (c) 2017 Devon Govett, and
// pdfkit's `PNGImage` (lib/image/png.js), MIT License, Copyright (c) 2014 Devon Govett.

import { byteAt } from '../bytes.ts';
import { type Png, pixelBitlength } from './png.ts';

const adam7 = [
  [0, 0, 8, 8],
  [4, 0, 8, 8],
  [0, 4, 4, 8],
  [2, 0, 4, 4],
  [0, 2, 2, 4],
  [1, 0, 2, 2],
  [0, 1, 1, 2],
] as const;

export function decodePixels(png: Png, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const { width, height } = png;
  const pixelBytes = pixelBitlength(png) / 8;
  const bytesPerPixel = Math.max(1, pixelBytes);
  const fullRowBytes = Math.ceil(pixelBytes * width);
  const pixels = new Uint8Array(height * fullRowBytes);
  const { length } = data;
  let pos = 0;

  const unfilterRow = (
    filter: number,
    rowBytes: number,
    row: Uint8Array,
    prev: Uint8Array | undefined,
  ) => {
    switch (filter) {
      case 0:
        if (pos + rowBytes <= length) {
          row.set(data.subarray(pos, pos + rowBytes));
        } else {
          row.fill(0);
          row.set(data.subarray(pos, length));
        }
        break;
      case 1:
        for (let i = 0; i < rowBytes; i++) {
          const left = i < bytesPerPixel ? 0 : byteAt(row, i - bytesPerPixel);
          row[i] = (byteAt(data, pos + i) + left) & 0xff;
        }
        break;
      case 2:
        for (let i = 0; i < rowBytes; i++) {
          const upper = prev ? byteAt(prev, i) : 0;
          row[i] = (byteAt(data, pos + i) + upper) & 0xff;
        }
        break;
      case 3:
        for (let i = 0; i < rowBytes; i++) {
          const left = i < bytesPerPixel ? 0 : byteAt(row, i - bytesPerPixel);
          const upper = prev ? byteAt(prev, i) : 0;
          row[i] = (byteAt(data, pos + i) + ((left + upper) >> 1)) & 0xff;
        }
        break;
      case 4:
        for (let i = 0; i < rowBytes; i++) {
          const left = i < bytesPerPixel ? 0 : byteAt(row, i - bytesPerPixel);
          const upper = prev ? byteAt(prev, i) : 0;
          const upperLeft = prev && i >= bytesPerPixel ? byteAt(prev, i - bytesPerPixel) : 0;
          const p = left + upper - upperLeft;
          const pa = Math.abs(p - left);
          const pb = Math.abs(p - upper);
          const pc = Math.abs(p - upperLeft);
          const paeth = pa <= pb && pa <= pc ? left : pb <= pc ? upper : upperLeft;
          row[i] = (byteAt(data, pos + i) + paeth) & 0xff;
        }
        break;
      default:
        throw new Error(`Invalid filter algorithm: ${filter}`);
    }
    pos += rowBytes;
  };

  if (!png.interlaced) {
    let offset = 0;
    for (let row = 0; row < height && pos < length; row++) {
      const filter = byteAt(data, pos++);
      const current = pixels.subarray(offset, offset + fullRowBytes);
      const prev = row === 0 ? undefined : pixels.subarray(offset - fullRowBytes, offset);
      unfilterRow(filter, fullRowBytes, current, prev);
      offset += fullRowBytes;
    }
    return pixels;
  }

  const ringA = new Uint8Array(fullRowBytes);
  const ringB = new Uint8Array(fullRowBytes);
  for (const [x0, y0, dx, dy] of adam7) {
    const w = Math.ceil((width - x0) / dx);
    const h = Math.ceil((height - y0) / dy);
    const rowBytes = Math.ceil(pixelBytes * w);
    let current = ringA.subarray(0, rowBytes);
    const spare = ringB.subarray(0, rowBytes);
    let prev: Uint8Array<ArrayBuffer> | undefined;
    for (let row = 0; row < h && pos < length; row++) {
      unfilterRow(byteAt(data, pos++), rowBytes, current, prev);
      let pixelsPos = ((y0 + row * dy) * width + x0) * pixelBytes;
      if (dx === 1 && Number.isInteger(pixelsPos) && pixelsPos + rowBytes <= pixels.length) {
        pixels.set(current, pixelsPos);
      } else {
        let bufferPos = 0;
        for (let i = 0; i < w; i++) {
          for (let j = 0; j < pixelBytes; j++) {
            pixels[pixelsPos++] = byteAt(current, bufferPos++);
          }
          pixelsPos += (dx - 1) * pixelBytes;
        }
      }
      const next = prev ?? spare;
      prev = current;
      current = next;
    }
  }
  return pixels;
}

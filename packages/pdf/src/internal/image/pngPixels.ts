// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - png-js: lib/png-js.js

import { byteAt } from '../bytes.ts';
import { type Png, colorsOf, hasAlphaChannel } from './png.ts';

type Unfilter = (row: Uint8Array, above: Uint8Array, bytesPerPixel: number) => void;

const none: Unfilter = () => {};

const sub: Unfilter = (row, _, bytesPerPixel) => {
  for (let i = bytesPerPixel; i < row.length; i++) {
    row[i] = byteAt(row, i) + byteAt(row, i - bytesPerPixel);
  }
};

const up: Unfilter = (row, above) => {
  for (let i = 0; i < row.length; i++) {
    row[i] = byteAt(row, i) + byteAt(above, i);
  }
};

const average: Unfilter = (row, above, bytesPerPixel) => {
  for (let i = 0; i < row.length; i++) {
    const left = i < bytesPerPixel ? 0 : byteAt(row, i - bytesPerPixel);
    row[i] = byteAt(row, i) + ((left + byteAt(above, i)) >> 1);
  }
};

function closestNeighbour(left: number, upper: number, upperLeft: number) {
  const estimate = left + upper - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const upperDistance = Math.abs(estimate - upper);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= upperDistance && leftDistance <= upperLeftDistance) {
    return left;
  }
  return upperDistance <= upperLeftDistance ? upper : upperLeft;
}

const paeth: Unfilter = (row, above, bytesPerPixel) => {
  for (let i = 0; i < row.length; i++) {
    const left = i < bytesPerPixel ? 0 : byteAt(row, i - bytesPerPixel);
    const upperLeft = i < bytesPerPixel ? 0 : byteAt(above, i - bytesPerPixel);
    row[i] = byteAt(row, i) + closestNeighbour(left, byteAt(above, i), upperLeft);
  }
};

const unfilters = [none, sub, up, average, paeth];

interface Scanlines {
  readonly rowBytes: number;
  readonly rowCount: number;
  readonly bytesPerPixel: number;
}

function unfilterRows(data: Uint8Array, { rowBytes, rowCount, bytesPerPixel }: Scanlines) {
  const rows = new Uint8Array(rowCount * rowBytes);
  let above = new Uint8Array(rowBytes);
  for (let index = 0; index < rowCount; index++) {
    const start = index * (1 + rowBytes);
    if (start >= data.length) {
      break;
    }
    const filter = byteAt(data, start);
    const unfilter = unfilters[filter];
    if (unfilter === undefined) {
      throw new Error(`Invalid filter algorithm: ${filter}`);
    }
    const row = rows.subarray(index * rowBytes, (index + 1) * rowBytes);
    row.set(data.subarray(start + 1, start + 1 + rowBytes));
    unfilter(row, above, bytesPerPixel);
    above = row;
  }
  return rows;
}

const adam7 = [
  { x: 0, y: 0, columnStep: 8, rowStep: 8 },
  { x: 4, y: 0, columnStep: 8, rowStep: 8 },
  { x: 0, y: 4, columnStep: 4, rowStep: 8 },
  { x: 2, y: 0, columnStep: 4, rowStep: 4 },
  { x: 0, y: 2, columnStep: 2, rowStep: 4 },
  { x: 1, y: 0, columnStep: 2, rowStep: 2 },
  { x: 0, y: 1, columnStep: 1, rowStep: 2 },
] as const;

export function packedSample(bytes: Uint8Array, bit: number, bits: number) {
  return (byteAt(bytes, Math.floor(bit / 8)) >> (8 - bits - (bit % 8))) & (2 ** bits - 1);
}

interface RowPlacement {
  readonly rowStart: number;
  readonly x: number;
  readonly columns: number;
  readonly columnStep: number;
  readonly pixelBits: number;
}

function placeRow(
  pixels: Uint8Array,
  row: Uint8Array,
  { rowStart, x, columns, columnStep, pixelBits }: RowPlacement,
) {
  if (columnStep === 1) {
    pixels.set(row, rowStart);
    return;
  }
  const pixelBytes = pixelBits / 8;
  for (let column = 0; column < columns; column++) {
    const target = x + column * columnStep;
    if (pixelBits < 8) {
      const to = rowStart + Math.floor(target * pixelBytes);
      const shift = 8 - pixelBits - ((target * pixelBits) % 8);
      const sample = packedSample(row, column * pixelBits, pixelBits);
      pixels[to] = byteAt(pixels, to) | (sample << shift);
      continue;
    }
    for (let byte = 0; byte < pixelBytes; byte++) {
      pixels[rowStart + target * pixelBytes + byte] = byteAt(row, column * pixelBytes + byte);
    }
  }
}

export function decodePixels(png: Png, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const { width, height } = png;
  const channels = colorsOf(png) + (hasAlphaChannel(png) ? 1 : 0);
  const pixelBits = png.bits * channels;
  const pixelBytes = pixelBits / 8;
  const bytesPerPixel = Math.max(1, pixelBytes);
  const fullRowBytes = Math.ceil(pixelBytes * width);
  if (!png.interlaced) {
    return unfilterRows(data, { rowBytes: fullRowBytes, rowCount: height, bytesPerPixel });
  }

  const pixels = new Uint8Array(height * fullRowBytes);
  let remaining = data;
  for (const { x, y, columnStep, rowStep } of adam7) {
    if (x >= width) {
      continue;
    }
    const columns = Math.ceil((width - x) / columnStep);
    const rowBytes = Math.ceil(pixelBytes * columns);
    const passRows = Math.ceil((height - y) / rowStep);
    const rowCount = Math.min(passRows, Math.ceil(remaining.length / (1 + rowBytes)));
    const rows = unfilterRows(remaining, { rowBytes, rowCount, bytesPerPixel });
    for (let index = 0; index < rowCount; index++) {
      const row = rows.subarray(index * rowBytes, (index + 1) * rowBytes);
      const rowStart = (y + index * rowStep) * fullRowBytes;
      placeRow(pixels, row, { rowStart, x, columns, columnStep, pixelBits });
    }
    remaining = remaining.subarray(passRows * (1 + rowBytes));
  }
  return pixels;
}

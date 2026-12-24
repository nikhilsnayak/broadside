// Ported from pdfkit's `JPEG` (lib/image/jpeg.js), MIT License, Copyright (c) 2014 Devon Govett.

import { byteAt, uint16, uint32 } from '../bytes.ts';

export type Orientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

function uint16LE(bytes: Uint8Array, index: number) {
  return byteAt(bytes, index) | (byteAt(bytes, index + 1) << 8);
}

function uint32LE(bytes: Uint8Array, index: number) {
  return (uint16LE(bytes, index) | (uint16LE(bytes, index + 2) << 16)) >>> 0;
}

function ascii(bytes: Uint8Array, from: number, to: number) {
  return String.fromCharCode(...bytes.subarray(from, to));
}

function isOrientation(value: number): value is Orientation {
  return Number.isInteger(value) && value >= 1 && value <= 8;
}

export function exifOrientation(data: Uint8Array): Orientation | undefined {
  if (data.length < 20) {
    return undefined;
  }
  let pos = 2;
  while (pos < data.length - 4) {
    while (pos < data.length && data[pos] !== 0xff) {
      pos++;
    }
    if (pos >= data.length - 4) {
      return undefined;
    }
    const marker = uint16(data, pos);
    pos += 2;
    if (marker === 0xffda) {
      return undefined;
    }
    if ((marker >= 0xffd0 && marker <= 0xffd9) || marker === 0xff01) {
      continue;
    }
    if (pos + 2 > data.length) {
      return undefined;
    }
    const segmentLength = uint16(data, pos);
    if (
      marker === 0xffe1 &&
      pos + 8 <= data.length &&
      ascii(data, pos + 2, pos + 8) === 'Exif\0\0'
    ) {
      const tiff = pos + 8;
      if (tiff + 8 > data.length) {
        return undefined;
      }
      const order = ascii(data, tiff, tiff + 2);
      const little = order === 'II';
      if (!little && order !== 'MM') {
        return undefined;
      }
      const read16 = (offset: number) => (little ? uint16LE(data, offset) : uint16(data, offset));
      const read32 = (offset: number) => (little ? uint32LE(data, offset) : uint32(data, offset));
      if (read16(tiff + 2) !== 42) {
        return undefined;
      }
      const ifd = tiff + read32(tiff + 4);
      if (ifd + 2 > data.length) {
        return undefined;
      }
      const entries = read16(ifd);
      for (let i = 0; i < entries; i++) {
        const entry = ifd + 2 + i * 12;
        if (entry + 12 > data.length) {
          return undefined;
        }
        if (read16(entry) === 0x0112) {
          const value = read16(entry + 8);
          return isOrientation(value) ? value : undefined;
        }
      }
      return undefined;
    }
    pos += segmentLength;
  }
  return undefined;
}

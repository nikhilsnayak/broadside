// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/image/jpeg.js

import { uint16 } from '../bytes.ts';

export type Orientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

const startOfScan = 0xffda;
const app1 = 0xffe1;
const exifHeader = 'Exif\0\0';

function hasSegment(marker: number) {
  return marker !== 0xff01 && !(marker >= 0xffd0 && marker <= 0xffd9);
}

function findTiff(jpeg: Uint8Array): Uint8Array | undefined {
  let start = jpeg.indexOf(0xff, 2);
  while (start !== -1 && start < jpeg.length - 4) {
    const marker = uint16(jpeg, start);
    if (marker === startOfScan) {
      return undefined;
    }
    const segment = start + 2;
    const tiff = segment + 8;
    if (
      marker === app1 &&
      String.fromCharCode(...jpeg.subarray(segment + 2, tiff)) === exifHeader
    ) {
      return jpeg.subarray(tiff);
    }
    start = jpeg.indexOf(0xff, hasSegment(marker) ? segment + uint16(jpeg, segment) : segment);
  }
  return undefined;
}

const byteOrders: Readonly<Record<number, 'little' | 'big'>> = { 0x4949: 'little', 0x4d4d: 'big' };
const tiffVersion = 42;
const orientationTag = 0x0112;

function isOrientation(value: number): value is Orientation {
  return value >= 1 && value <= 8;
}

function tiffOrientation(tiff: Uint8Array): Orientation | undefined {
  if (tiff.length < 8) {
    return undefined;
  }
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  const byteOrder = byteOrders[view.getUint16(0)];
  const little = byteOrder === 'little';
  if (byteOrder === undefined || view.getUint16(2, little) !== tiffVersion) {
    return undefined;
  }
  const directory = view.getUint32(4, little);
  if (directory + 2 > tiff.length) {
    return undefined;
  }
  const entryCount = view.getUint16(directory, little);
  for (let index = 0; index < entryCount; index++) {
    const entry = directory + 2 + index * 12;
    if (entry + 12 > tiff.length) {
      return undefined;
    }
    if (view.getUint16(entry, little) === orientationTag) {
      const value = view.getUint16(entry + 8, little);
      return isOrientation(value) ? value : undefined;
    }
  }
  return undefined;
}

export function exifOrientation(jpeg: Uint8Array): Orientation | undefined {
  const tiff = findTiff(jpeg);
  return tiff && tiffOrientation(tiff);
}

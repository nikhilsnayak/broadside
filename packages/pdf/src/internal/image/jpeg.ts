// Ported from pdfkit's `JPEG` (lib/image/jpeg.js), MIT License, Copyright (c) 2014 Devon Govett.

import * as Result from 'effect/Result';

import { UnsupportedError } from '../../PdfAssets.ts';
import type { ImageObjects } from '../writer.ts';
import { corrupt } from './error.ts';
import type { DecodeError } from './error.ts';

export type Orientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

type ColorSpace = 'DeviceGray' | 'DeviceRGB' | 'DeviceCMYK';

export interface Jpeg {
  readonly bits: number;
  readonly width: number;
  readonly height: number;
  readonly colorSpace: ColorSpace;
  readonly orientation: Orientation;
  readonly data: Uint8Array<ArrayBuffer>;
}

function at(bytes: Uint8Array, index: number) {
  return bytes[index] ?? 0;
}

function uint16(bytes: Uint8Array, index: number) {
  return (at(bytes, index) << 8) | at(bytes, index + 1);
}

function uint16LE(bytes: Uint8Array, index: number) {
  return at(bytes, index) | (at(bytes, index + 1) << 8);
}

function uint32(bytes: Uint8Array, index: number) {
  return ((uint16(bytes, index) << 16) | uint16(bytes, index + 2)) >>> 0;
}

function uint32LE(bytes: Uint8Array, index: number) {
  return (uint16LE(bytes, index) | (uint16LE(bytes, index + 2) << 16)) >>> 0;
}

function ascii(bytes: Uint8Array, from: number, to: number) {
  return String.fromCharCode(...bytes.subarray(from, to));
}

export function isJpeg(bytes: Uint8Array) {
  return bytes.length >= 2 && uint16(bytes, 0) === 0xffd8;
}

function isOrientation(value: number): value is Orientation {
  return Number.isInteger(value) && value >= 1 && value <= 8;
}

function exifOrientation(data: Uint8Array): Orientation | undefined {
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

const frames = new Set([
  0xffc0, 0xffc1, 0xffc2, 0xffc3, 0xffc5, 0xffc6, 0xffc7, 0xffc8, 0xffc9, 0xffca, 0xffcb, 0xffcc,
  0xffcd, 0xffce, 0xffcf,
]);

const colorSpaces: Readonly<Record<number, ColorSpace>> = {
  1: 'DeviceGray',
  3: 'DeviceRGB',
  4: 'DeviceCMYK',
};

export function parseJpeg(data: Uint8Array<ArrayBuffer>): Result.Result<Jpeg, DecodeError> {
  if (!isJpeg(data)) {
    return corrupt('SOI not found in JPEG');
  }
  let marker: number | undefined;
  let pos = 2;
  while (pos < data.length) {
    while (pos < data.length && data[pos] !== 0xff) {
      pos++;
    }
    if (pos >= data.length) {
      break;
    }
    marker = uint16(data, pos);
    pos += 2;
    if (frames.has(marker)) {
      break;
    }
    pos += uint16(data, pos);
  }
  if (marker === undefined || !frames.has(marker)) {
    return corrupt('Invalid JPEG.');
  }
  pos += 2;
  if (pos + 5 >= data.length) {
    return corrupt('the JPEG ends inside its frame header');
  }
  const components = at(data, pos + 5);
  const colorSpace = colorSpaces[components];
  if (colorSpace === undefined) {
    return Result.fail(
      new UnsupportedError({
        message: `a JPEG with ${components} color components isn't supported`,
      }),
    );
  }
  return Result.succeed({
    bits: at(data, pos),
    height: uint16(data, pos + 1),
    width: uint16(data, pos + 3),
    colorSpace,
    orientation: exifOrientation(data) ?? 1,
    data,
  });
}

export function embedJpeg(jpeg: Jpeg): ImageObjects {
  return {
    objects: (ref) => {
      const image = ref();
      return {
        ref: image,
        objects: [
          {
            ref: image,
            value: {
              Type: 'XObject',
              Subtype: 'Image',
              BitsPerComponent: jpeg.bits,
              Width: jpeg.width,
              Height: jpeg.height,
              ColorSpace: jpeg.colorSpace,
              Filter: 'DCTDecode',
              Decode:
                jpeg.colorSpace === 'DeviceCMYK'
                  ? [1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0]
                  : undefined,
            },
            stream: jpeg.data,
          },
        ],
      };
    },
  };
}

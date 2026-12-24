// Ported from pdfkit's `JPEG` (lib/image/jpeg.js), MIT License, Copyright (c) 2014 Devon Govett.

import * as Result from 'effect/Result';

import { UnsupportedError } from '../../PdfAssets.ts';
import { uint16, byteAt } from '../bytes.ts';
import type { WriteImage } from '../file/documentModel.ts';
import { type DecodeError, corrupt } from './decodeError.ts';
import { type Orientation, exifOrientation } from './exif.ts';

type ColorSpace = 'DeviceGray' | 'DeviceRGB' | 'DeviceCMYK';

export interface Jpeg {
  readonly bits: number;
  readonly width: number;
  readonly height: number;
  readonly colorSpace: ColorSpace;
  readonly orientation: Orientation;
  readonly data: Uint8Array<ArrayBuffer>;
}

export function isJpeg(bytes: Uint8Array) {
  return bytes.length >= 2 && uint16(bytes, 0) === 0xffd8;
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
  const components = byteAt(data, pos + 5);
  const colorSpace = colorSpaces[components];
  if (colorSpace === undefined) {
    return Result.fail(
      new UnsupportedError({
        message: `a JPEG with ${components} color components isn't supported`,
      }),
    );
  }
  return Result.succeed({
    bits: byteAt(data, pos),
    height: uint16(data, pos + 1),
    width: uint16(data, pos + 3),
    colorSpace,
    orientation: exifOrientation(data) ?? 1,
    data,
  });
}

export function embedJpeg(jpeg: Jpeg): WriteImage {
  return (ref) => {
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
  };
}

// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/image/png.js

import * as Effect from 'effect/Effect';

import type { WriteImage } from '../file/documentModel.ts';
import type { PdfRef } from '../file/pdfSyntax.ts';
import type { DecodeError } from './decodeError.ts';
import { type Png, colorsOf, hasAlphaChannel } from './png.ts';
import { type PngStreams, pngStreams } from './pngStreams.ts';

function decodeParams(png: Png, ref: PdfRef) {
  return {
    ref,
    value: {
      Predictor: png.interlaced ? 1 : 15,
      Colors: colorsOf(png),
      BitsPerComponent: png.bits,
      Columns: png.width,
    },
  };
}

function softMask(png: Png, alpha: Uint8Array<ArrayBuffer>, ref: PdfRef) {
  return {
    ref,
    value: {
      Type: 'XObject',
      Subtype: 'Image',
      Height: png.height,
      Width: png.width,
      BitsPerComponent: 8,
      Filter: 'FlateDecode',
      ColorSpace: 'DeviceGray',
      Decode: [0, 1],
    },
    stream: alpha,
  };
}

function colorKeyMask(png: Png) {
  return png._tag === 'Gray' || png._tag === 'Rgb'
    ? png.colorKey?.flatMap((value) => [value, value])
    : undefined;
}

function writePng(png: Png, { data, alpha }: PngStreams): WriteImage {
  const deviceColorSpace = colorsOf(png) === 1 ? 'DeviceGray' : 'DeviceRGB';
  return (ref) => {
    const image = ref();
    const params = hasAlphaChannel(png) ? undefined : decodeParams(png, ref());
    const palette =
      png._tag === 'Indexed'
        ? { ref: ref(), value: {}, stream: Uint8Array.from(png.palette) }
        : undefined;
    const mask = alpha === undefined ? undefined : softMask(png, alpha, ref());
    return {
      ref: image,
      objects: [
        ...[params, palette, mask].filter((object) => object !== undefined),
        {
          ref: image,
          value: {
            Type: 'XObject',
            Subtype: 'Image',
            BitsPerComponent: hasAlphaChannel(png) ? 8 : png.bits,
            Width: png.width,
            Height: png.height,
            Filter: 'FlateDecode',
            DecodeParms: params?.ref,
            ColorSpace:
              palette === undefined
                ? deviceColorSpace
                : ['Indexed', 'DeviceRGB', palette.stream.length / 3 - 1, palette.ref],
            Mask: alpha === undefined ? colorKeyMask(png) : undefined,
            SMask: mask?.ref,
          },
          stream: data,
        },
      ],
    };
  };
}

export function embedPng(png: Png): Effect.Effect<WriteImage, DecodeError> {
  return pngStreams(png).pipe(Effect.map((streams) => writePng(png, streams)));
}

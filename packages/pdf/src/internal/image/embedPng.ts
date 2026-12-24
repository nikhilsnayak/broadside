// Ported from png-js (lib/png-js.js), MIT License, Copyright (c) 2017 Devon Govett, and
// pdfkit's `PNGImage` (lib/image/png.js), MIT License, Copyright (c) 2014 Devon Govett.

import * as Effect from 'effect/Effect';

import { CorruptError } from '../../PdfAssets.ts';
import { reasonOf, byteAt } from '../bytes.ts';
import type { WriteImage } from '../file/documentModel.ts';
import type { Dictionary } from '../file/pdfSyntax.ts';
import { inflate, deflate } from '../zlib.ts';
import type { DecodeError } from './decodeError.ts';
import { type Png, colorsOf, type WithAlpha, type Indexed, hasAlphaChannel } from './png.ts';
import { decodePixels } from './pngPixels.ts';

function colorSpaceOf(png: Png) {
  return colorsOf(png) === 1 ? 'DeviceGray' : 'DeviceRGB';
}

function attempt<A>(evaluate: () => A) {
  return Effect.try({
    try: evaluate,
    catch: (cause) => new CorruptError({ message: reasonOf(cause), cause }),
  });
}

function pixelsOf(png: Png) {
  return inflate(png.data).pipe(Effect.flatMap((data) => attempt(() => decodePixels(png, data))));
}

interface Streams {
  readonly data: Uint8Array<ArrayBuffer>;
  readonly alpha?: Uint8Array<ArrayBuffer> | undefined;
}

function split(png: WithAlpha, pixels: Uint8Array) {
  const pixelCount = png.width * png.height;
  const colors = colorsOf(png);
  const data = new Uint8Array(pixelCount * colors);
  const alpha = new Uint8Array(pixelCount);
  const skip = png.bits === 16 ? 1 : 0;
  let i = 0;
  let p = 0;
  let a = 0;
  while (i < pixels.length) {
    for (let color = 0; color < colors; color++) {
      data[p++] = byteAt(pixels, i++);
      i += skip;
    }
    alpha[a++] = byteAt(pixels, i++);
    i += skip;
  }
  return { data, alpha };
}

const splitAlphaChannel = Effect.fnUntraced(function* (png: WithAlpha) {
  const pixels = yield* pixelsOf(png);
  const channels = yield* attempt(() => split(png, pixels));
  const data = yield* deflate(channels.data);
  const alpha = yield* deflate(channels.alpha);

  return { data, alpha } satisfies Streams;
});

function alphaOf(png: Png, alphas: ReadonlyArray<number>, pixels: Uint8Array) {
  const alpha = new Uint8Array(png.width * png.height);
  for (let j = 0; j < pixels.length; j++) {
    alpha[j] = alphas[byteAt(pixels, j)] ?? 0;
  }
  return alpha;
}

const indexedAlphaChannel = Effect.fnUntraced(function* (
  png: Indexed,
  alphas: ReadonlyArray<number>,
) {
  const pixels = yield* pixelsOf(png);
  const alpha = yield* attempt(() => alphaOf(png, alphas, pixels));
  const data = yield* png.interlaced ? deflate(pixels) : Effect.succeed(png.data);
  const mask = yield* deflate(alpha);

  return { data, alpha: mask } satisfies Streams;
});

function plain(png: Png): Effect.Effect<Streams, DecodeError> {
  return png.interlaced
    ? pixelsOf(png).pipe(
        Effect.flatMap(deflate),
        Effect.map((data) => ({ data })),
      )
    : Effect.succeed({ data: png.data });
}

function streamsOf(png: Png): Effect.Effect<Streams, DecodeError> {
  switch (png.colorType) {
    case 4:
    case 6:
      return splitAlphaChannel(png);
    case 3:
      return png.transparency._tag === 'Alphas'
        ? indexedAlphaChannel(png, png.transparency.alphas)
        : plain(png);
    case 0:
    case 2:
      return png.transparency._tag === 'ColorKey' ? Effect.succeed({ data: png.data }) : plain(png);
  }
}

function maskOf(png: Png) {
  switch (png.colorType) {
    case 0:
      return png.transparency._tag === 'ColorKey'
        ? [png.transparency.key, png.transparency.key]
        : undefined;
    case 2:
      return png.transparency._tag === 'ColorKey'
        ? png.transparency.key.flatMap((value) => [value, value])
        : undefined;
    default:
      return undefined;
  }
}

export function embedPng(png: Png): Effect.Effect<WriteImage, DecodeError> {
  return streamsOf(png).pipe(
    Effect.map(({ data, alpha }): WriteImage => (ref) => {
      const image = ref();
      const params = hasAlphaChannel(png) ? undefined : ref();
      const palette = png.colorType === 3 ? ref() : undefined;
      const mask = alpha === undefined ? undefined : ref();
      const dictionary: Dictionary = {
        Type: 'XObject',
        Subtype: 'Image',
        BitsPerComponent: hasAlphaChannel(png) ? 8 : png.bits,
        Width: png.width,
        Height: png.height,
        Filter: 'FlateDecode',
        DecodeParms: params,
        ColorSpace:
          png.colorType === 3 && palette !== undefined
            ? ['Indexed', 'DeviceRGB', png.palette.length / 3 - 1, palette]
            : colorSpaceOf(png),
        Mask: maskOf(png),
        SMask: mask,
      };
      return {
        ref: image,
        objects: [
          ...(params === undefined
            ? []
            : [
                {
                  ref: params,
                  value: {
                    Predictor: png.interlaced ? 1 : 15,
                    Colors: colorsOf(png),
                    BitsPerComponent: png.bits,
                    Columns: png.width,
                  },
                },
              ]),
          ...(png.colorType === 3 && palette !== undefined
            ? [{ ref: palette, value: {}, stream: Uint8Array.from(png.palette) }]
            : []),
          ...(mask === undefined || alpha === undefined
            ? []
            : [
                {
                  ref: mask,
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
                },
              ]),
          { ref: image, value: dictionary, stream: data },
        ],
      };
    }),
  );
}

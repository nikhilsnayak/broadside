// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/image/png.js

import * as Effect from 'effect/Effect';

import { CorruptError } from '../../PdfAssets.ts';
import { reasonOf, byteAt, uint16 } from '../bytes.ts';
import { inflate, deflate } from '../zlib.ts';
import type { DecodeError } from './decodeError.ts';
import { type Png, type WithAlpha, type Indexed, colorsOf } from './png.ts';
import { decodePixels, packedSample } from './pngPixels.ts';

export interface PngStreams {
  readonly data: Uint8Array<ArrayBuffer>;
  readonly alpha?: Uint8Array<ArrayBuffer> | undefined;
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

function splitAlpha(png: WithAlpha, pixels: Uint8Array) {
  const pixelCount = png.width * png.height;
  const colorCount = colorsOf(png);
  const colors = new Uint8Array(pixelCount * colorCount);
  const alpha = new Uint8Array(pixelCount);
  const sampleBytes = png.bits === 16 ? 2 : 1;
  let from = 0;
  let to = 0;
  for (let pixel = 0; from < pixels.length; pixel++) {
    for (let color = 0; color < colorCount; color++) {
      colors[to++] = byteAt(pixels, from);
      from += sampleBytes;
    }
    alpha[pixel] = byteAt(pixels, from);
    from += sampleBytes;
  }
  return { colors, alpha };
}

const withAlphaChannel = Effect.fnUntraced(function* (png: WithAlpha) {
  const pixels = yield* pixelsOf(png);
  const channels = yield* attempt(() => splitAlpha(png, pixels));
  const data = yield* deflate(channels.colors);
  const alpha = yield* deflate(channels.alpha);

  return { data, alpha } satisfies PngStreams;
});

function lookUpAlphas(
  { width, height, bits }: Indexed,
  alphas: ReadonlyArray<number>,
  pixels: Uint8Array,
) {
  const alpha = new Uint8Array(width * height);
  const rowBytes = Math.ceil((width * bits) / 8);
  for (let index = 0; index < alpha.length; index++) {
    const bit = Math.floor(index / width) * rowBytes * 8 + (index % width) * bits;
    alpha[index] = alphas[packedSample(pixels, bit, bits)] ?? 0;
  }
  return alpha;
}

function colorKeyAlphas(png: Png, colorKey: ReadonlyArray<number>, pixels: Uint8Array) {
  const alpha = new Uint8Array(png.width * png.height);
  for (let index = 0; index < alpha.length; index++) {
    const start = index * colorKey.length * 2;
    const isTransparent = colorKey.every(
      (sample, color) => uint16(pixels, start + color * 2) === sample,
    );
    alpha[index] = isTransparent ? 0 : 255;
  }
  return alpha;
}

const withPixelAlphas = Effect.fnUntraced(function* <A extends Png>(
  png: A,
  transparency: ReadonlyArray<number>,
  alphasOf: (
    png: A,
    transparency: ReadonlyArray<number>,
    pixels: Uint8Array,
  ) => Uint8Array<ArrayBuffer>,
) {
  const pixels = yield* pixelsOf(png);
  const pixelAlphas = yield* attempt(() => alphasOf(png, transparency, pixels));
  const data = yield* png.interlaced ? deflate(pixels) : Effect.succeed(png.data);
  const alpha = yield* deflate(pixelAlphas);

  return { data, alpha } satisfies PngStreams;
});

function withoutInterlacing(png: Png): Effect.Effect<PngStreams, DecodeError> {
  return png.interlaced
    ? pixelsOf(png).pipe(
        Effect.flatMap(deflate),
        Effect.map((data) => ({ data })),
      )
    : Effect.succeed({ data: png.data });
}

export function pngStreams(png: Png): Effect.Effect<PngStreams, DecodeError> {
  if ('colorKey' in png && png.colorKey !== undefined && png.bits === 16) {
    return withPixelAlphas(png, png.colorKey, colorKeyAlphas);
  }
  switch (png._tag) {
    case 'Gray':
    case 'Rgb':
      return withoutInterlacing(png);
    case 'Indexed':
      return png.alphas === undefined
        ? withoutInterlacing(png)
        : withPixelAlphas(png, png.alphas, lookUpAlphas);
    case 'GrayAlpha':
    case 'RgbAlpha':
      return withAlphaChannel(png);
  }
}

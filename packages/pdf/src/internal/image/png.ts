// Ported from png-js (lib/png-js.js), MIT License, Copyright (c) 2017 Devon Govett, and
// pdfkit's `PNGImage` (lib/image/png.js), MIT License, Copyright (c) 2014 Devon Govett.

import * as Effect from 'effect/Effect';
import * as Result from 'effect/Result';

import { CorruptError, UnsupportedError } from '../../PdfAssets.ts';
import { reasonOf } from '../bytes.ts';
import type { Dictionary } from '../object.ts';
import type { ImageObjects } from '../writer.ts';
import { deflate, inflate } from '../zlib.ts';
import { corrupt, type DecodeError } from './error.ts';

interface Opaque {
  readonly _tag: 'Opaque';
}

interface ColorKey<K> {
  readonly _tag: 'ColorKey';
  readonly key: K;
}

interface Alphas {
  readonly _tag: 'Alphas';
  readonly alphas: ReadonlyArray<number>;
}

interface Raster {
  readonly width: number;
  readonly height: number;
  readonly bits: number;
  readonly interlaced: boolean;
  readonly data: Uint8Array<ArrayBuffer>;
}

interface Gray extends Raster {
  readonly colorType: 0;
  readonly transparency: Opaque | ColorKey<number>;
}

interface Truecolor extends Raster {
  readonly colorType: 2;
  readonly transparency: Opaque | ColorKey<ReadonlyArray<number>>;
}

interface Indexed extends Raster {
  readonly colorType: 3;
  readonly palette: ReadonlyArray<number>;
  readonly transparency: Opaque | Alphas;
}

interface WithAlpha extends Raster {
  readonly colorType: 4 | 6;
}

export type Png = Gray | Truecolor | Indexed | WithAlpha;

type ColorType = Png['colorType'];

const colorTypes: ReadonlySet<number> = new Set([0, 2, 3, 4, 6]);

const opaque: Opaque = { _tag: 'Opaque' };

function colorsOf({ colorType }: Png) {
  return colorType === 2 || colorType === 6 ? 3 : 1;
}

function hasAlphaChannel(png: Png): png is WithAlpha {
  return png.colorType === 4 || png.colorType === 6;
}

function pixelBitlength(png: Png) {
  return png.bits * (colorsOf(png) + (hasAlphaChannel(png) ? 1 : 0));
}

function colorSpaceOf(png: Png) {
  return colorsOf(png) === 1 ? 'DeviceGray' : 'DeviceRGB';
}

const signature = [137, 80, 78, 71, 13, 10, 26, 10];

export function isPng(bytes: Uint8Array) {
  return bytes.length >= 8 && signature.every((byte, index) => bytes[index] === byte);
}

function at0(bytes: Uint8Array, index: number) {
  return bytes[index] ?? 0;
}

function uint32(bytes: Uint8Array, at: number) {
  return (
    (((bytes[at] ?? 0) << 24) |
      ((bytes[at + 1] ?? 0) << 16) |
      ((bytes[at + 2] ?? 0) << 8) |
      (bytes[at + 3] ?? 0)) >>>
    0
  );
}

function concat(chunks: ReadonlyArray<Uint8Array>) {
  const out = new Uint8Array(chunks.reduce((length, chunk) => length + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

interface Header extends Omit<Raster, 'data'> {
  readonly colorType: ColorType;
}

function pngOf(
  header: Header,
  palette: ReadonlyArray<number>,
  trns: Uint8Array | undefined,
  data: Uint8Array<ArrayBuffer>,
): Result.Result<Png, DecodeError> {
  const { colorType, ...raster } = header;
  switch (colorType) {
    case 0:
      return Result.succeed({
        ...raster,
        data,
        colorType,
        transparency: trns?.[0] === undefined ? opaque : { _tag: 'ColorKey', key: trns[0] },
      });
    case 2:
      return Result.succeed({
        ...raster,
        data,
        colorType,
        transparency: trns === undefined ? opaque : { _tag: 'ColorKey', key: Array.from(trns) },
      });
    case 3: {
      if (palette.length === 0) {
        return corrupt('A palette PNG needs a PLTE chunk');
      }
      if (trns === undefined) {
        return Result.succeed({ ...raster, data, colorType, palette, transparency: opaque });
      }
      const alphas = Array.from(trns);
      while (alphas.length < 255) {
        alphas.push(255);
      }
      return Result.succeed({
        ...raster,
        data,
        colorType,
        palette,
        transparency: { _tag: 'Alphas', alphas },
      });
    }
    case 4:
    case 6:
      return Result.succeed({ ...raster, data, colorType });
  }
}

export function parsePng(bytes: Uint8Array): Result.Result<Png, DecodeError> {
  if (!isPng(bytes)) {
    return corrupt('Invalid PNG signature');
  }
  let pos = 8;
  let header: Header | undefined;
  let palette: ReadonlyArray<number> = [];
  let trns: Uint8Array | undefined;
  const chunks: Array<Uint8Array> = [];
  for (;;) {
    if (pos + 8 > bytes.length) {
      return corrupt('Incomplete or corrupt PNG file');
    }
    const size = uint32(bytes, pos);
    const section = String.fromCharCode(...bytes.subarray(pos + 4, pos + 8));
    pos += 8;
    if (size > bytes.length - pos - 4) {
      return corrupt('Incomplete or corrupt PNG file');
    }
    const body = bytes.subarray(pos, pos + size);
    switch (section) {
      case 'IHDR': {
        const width = uint32(body, 0);
        const height = uint32(body, 4);
        if (width === 0 || height === 0) {
          return corrupt('Invalid PNG dimensions: width and height must be nonzero');
        }
        const colorType = body[9] ?? 0;
        if (!colorTypes.has(colorType)) {
          return Result.fail(
            new UnsupportedError({ message: `a PNG with color type ${colorType} isn't supported` }),
          );
        }
        header = {
          width,
          height,
          bits: body[8] ?? 0,
          colorType: colorType as ColorType,
          interlaced: body[12] === 1,
        };
        break;
      }
      case 'PLTE':
        palette = Array.from(body);
        break;
      case 'IDAT':
        chunks.push(body);
        break;
      case 'tRNS':
        trns = header === undefined ? undefined : body;
        break;
      case 'IEND': {
        if (header === undefined) {
          return corrupt('Incomplete or corrupt PNG file');
        }
        return pngOf(header, palette, trns, concat(chunks));
      }
    }
    pos += size + 4;
  }
}

const adam7 = [
  [0, 0, 8, 8],
  [4, 0, 8, 8],
  [0, 4, 4, 8],
  [2, 0, 4, 4],
  [0, 2, 2, 4],
  [1, 0, 2, 2],
  [0, 1, 1, 2],
] as const;

function decodePixels(png: Png, data: Uint8Array): Uint8Array<ArrayBuffer> {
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
          const left = i < bytesPerPixel ? 0 : at0(row, i - bytesPerPixel);
          row[i] = (at0(data, pos + i) + left) & 0xff;
        }
        break;
      case 2:
        for (let i = 0; i < rowBytes; i++) {
          const upper = prev ? at0(prev, i) : 0;
          row[i] = (at0(data, pos + i) + upper) & 0xff;
        }
        break;
      case 3:
        for (let i = 0; i < rowBytes; i++) {
          const left = i < bytesPerPixel ? 0 : at0(row, i - bytesPerPixel);
          const upper = prev ? at0(prev, i) : 0;
          row[i] = (at0(data, pos + i) + ((left + upper) >> 1)) & 0xff;
        }
        break;
      case 4:
        for (let i = 0; i < rowBytes; i++) {
          const left = i < bytesPerPixel ? 0 : at0(row, i - bytesPerPixel);
          const upper = prev ? at0(prev, i) : 0;
          const upperLeft = prev && i >= bytesPerPixel ? at0(prev, i - bytesPerPixel) : 0;
          const p = left + upper - upperLeft;
          const pa = Math.abs(p - left);
          const pb = Math.abs(p - upper);
          const pc = Math.abs(p - upperLeft);
          const paeth = pa <= pb && pa <= pc ? left : pb <= pc ? upper : upperLeft;
          row[i] = (at0(data, pos + i) + paeth) & 0xff;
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
      const filter = at0(data, pos++);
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
      unfilterRow(at0(data, pos++), rowBytes, current, prev);
      let pixelsPos = ((y0 + row * dy) * width + x0) * pixelBytes;
      if (dx === 1 && Number.isInteger(pixelsPos) && pixelsPos + rowBytes <= pixels.length) {
        pixels.set(current, pixelsPos);
      } else {
        let bufferPos = 0;
        for (let i = 0; i < w; i++) {
          for (let j = 0; j < pixelBytes; j++) {
            pixels[pixelsPos++] = at0(current, bufferPos++);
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
      data[p++] = at0(pixels, i++);
      i += skip;
    }
    alpha[a++] = at0(pixels, i++);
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
    alpha[j] = alphas[at0(pixels, j)] ?? 0;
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

export function embedPng(png: Png): Effect.Effect<ImageObjects, DecodeError> {
  return streamsOf(png).pipe(
    Effect.map(({ data, alpha }) => ({
      objects: (ref) => {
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
      },
    })),
  );
}

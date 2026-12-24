// Ported from png-js (lib/png-js.js), MIT License, Copyright (c) 2017 Devon Govett, and
// pdfkit's `PNGImage` (lib/image/png.js), MIT License, Copyright (c) 2014 Devon Govett.

import * as Result from 'effect/Result';

import { UnsupportedError } from '../../PdfAssets.ts';
import { uint32, concat } from '../bytes.ts';
import { type DecodeError, corrupt } from './decodeError.ts';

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

export interface Indexed extends Raster {
  readonly colorType: 3;
  readonly palette: ReadonlyArray<number>;
  readonly transparency: Opaque | Alphas;
}

export interface WithAlpha extends Raster {
  readonly colorType: 4 | 6;
}

export type Png = Gray | Truecolor | Indexed | WithAlpha;

type ColorType = Png['colorType'];

const colorTypes: ReadonlySet<number> = new Set([0, 2, 3, 4, 6]);

const opaque: Opaque = { _tag: 'Opaque' };

export function colorsOf({ colorType }: Png) {
  return colorType === 2 || colorType === 6 ? 3 : 1;
}

export function hasAlphaChannel(png: Png): png is WithAlpha {
  return png.colorType === 4 || png.colorType === 6;
}

export function pixelBitlength(png: Png) {
  return png.bits * (colorsOf(png) + (hasAlphaChannel(png) ? 1 : 0));
}

const signature = [137, 80, 78, 71, 13, 10, 26, 10];

export function isPng(bytes: Uint8Array) {
  return bytes.length >= 8 && signature.every((byte, index) => bytes[index] === byte);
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

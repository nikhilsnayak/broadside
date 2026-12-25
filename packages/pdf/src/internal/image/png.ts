// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - png-js: lib/png-js.js

import * as Result from 'effect/Result';

import { UnsupportedError } from '../../PdfAssets.ts';
import { uint16, uint32, concat, byteAt } from '../bytes.ts';
import { type DecodeError, corrupt } from './decodeError.ts';

interface Raster {
  readonly width: number;
  readonly height: number;
  readonly bits: number;
  readonly interlaced: boolean;
  readonly data: Uint8Array<ArrayBuffer>;
}

interface WithoutAlpha extends Raster {
  readonly _tag: 'Gray' | 'Rgb';
  readonly colorKey: ReadonlyArray<number> | undefined;
}

export interface Indexed extends Raster {
  readonly _tag: 'Indexed';
  readonly palette: ReadonlyArray<number>;
  readonly alphas: ReadonlyArray<number> | undefined;
}

export interface WithAlpha extends Raster {
  readonly _tag: 'GrayAlpha' | 'RgbAlpha';
}

export type Png = WithoutAlpha | Indexed | WithAlpha;

const tagsByColorType: Readonly<Record<number, Png['_tag']>> = {
  0: 'Gray',
  2: 'Rgb',
  3: 'Indexed',
  4: 'GrayAlpha',
  6: 'RgbAlpha',
};

export function colorsOf({ _tag }: Pick<Png, '_tag'>) {
  return _tag === 'Rgb' || _tag === 'RgbAlpha' ? 3 : 1;
}

export function hasAlphaChannel(png: Png): png is WithAlpha {
  return png._tag === 'GrayAlpha' || png._tag === 'RgbAlpha';
}

const signature = [137, 80, 78, 71, 13, 10, 26, 10];

export function isPng(bytes: Uint8Array) {
  return signature.every((byte, index) => bytes[index] === byte);
}

function chunkAt(bytes: Uint8Array, pos: number) {
  const start = pos + 8;
  if (start > bytes.length) {
    return undefined;
  }
  const end = start + uint32(bytes, pos);
  const next = end + 4;
  if (next > bytes.length) {
    return undefined;
  }
  return {
    type: String.fromCharCode(...bytes.subarray(pos + 4, start)),
    body: bytes.subarray(start, end),
    next,
  };
}

interface Header extends Omit<Raster, 'data'> {
  readonly _tag: Png['_tag'];
}

function parseHeader(body: Uint8Array): Result.Result<Header, DecodeError> {
  const width = uint32(body, 0);
  const height = uint32(body, 4);
  if (width === 0 || height === 0) {
    return corrupt('Invalid PNG dimensions: width and height must be nonzero');
  }
  const colorType = byteAt(body, 9);
  const _tag = tagsByColorType[colorType];
  if (_tag === undefined) {
    return Result.fail(
      new UnsupportedError({ message: `a PNG with color type ${colorType} isn't supported` }),
    );
  }
  return Result.succeed({ _tag, width, height, bits: byteAt(body, 8), interlaced: body[12] === 1 });
}

function paletteAlphas(transparency: Uint8Array) {
  const opaque = Array.from({ length: Math.max(0, 256 - transparency.length) }, () => 255);
  return [...transparency, ...opaque];
}

function transparentColor(transparency: Uint8Array, header: Header) {
  const colors = colorsOf(header);
  return transparency.length < colors * 2
    ? undefined
    : Array.from(
        { length: colors },
        (_, color) => uint16(transparency, color * 2) & (2 ** header.bits - 1),
      );
}

interface Parts {
  readonly header: Header;
  readonly palette: ReadonlyArray<number>;
  readonly transparency: Uint8Array | undefined;
  readonly data: Uint8Array<ArrayBuffer>;
}

function pngOf({ header, palette, transparency, data }: Parts): Result.Result<Png, DecodeError> {
  const { _tag, ...size } = header;
  const raster: Raster = { ...size, data };
  switch (_tag) {
    case 'Gray':
    case 'Rgb':
      return Result.succeed({
        ...raster,
        _tag,
        colorKey: transparency && transparentColor(transparency, header),
      });
    case 'Indexed':
      return palette.length === 0
        ? corrupt('A palette PNG needs a PLTE chunk')
        : Result.succeed({
            ...raster,
            _tag,
            palette,
            alphas: transparency && paletteAlphas(transparency),
          });
    case 'GrayAlpha':
    case 'RgbAlpha':
      return Result.succeed({ ...raster, _tag });
  }
}

export function parsePng(bytes: Uint8Array): Result.Result<Png, DecodeError> {
  return Result.gen(function* () {
    if (!isPng(bytes)) {
      return yield* corrupt('Invalid PNG signature');
    }
    let header: Header | undefined;
    let palette: ReadonlyArray<number> = [];
    let transparency: Uint8Array | undefined;
    const imageData: Array<Uint8Array> = [];

    let chunk = chunkAt(bytes, signature.length);
    while (chunk !== undefined && chunk.type !== 'IEND') {
      switch (chunk.type) {
        case 'IHDR':
          header = yield* parseHeader(chunk.body);
          break;
        case 'PLTE':
          palette = Array.from(chunk.body);
          break;
        case 'IDAT':
          imageData.push(chunk.body);
          break;
        case 'tRNS':
          transparency = header && chunk.body;
          break;
      }
      chunk = chunkAt(bytes, chunk.next);
    }
    if (chunk === undefined || header === undefined) {
      return yield* corrupt('Incomplete or corrupt PNG file');
    }
    return yield* pngOf({ header, palette, transparency, data: concat(imageData) });
  });
}

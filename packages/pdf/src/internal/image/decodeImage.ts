// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/image/src/jpeg.ts, packages/image/src/resolve.ts

import * as Effect from 'effect/Effect';

import { UnsupportedError, CorruptError } from '../../PdfAssets.ts';
import { owned, decodeBase64 } from '../bytes.ts';
import type { DecodeError } from './decodeError.ts';
import { embedPng } from './embedPng.ts';
import { embedJpeg, isJpeg, parseJpeg } from './jpeg.ts';
import type { LoadedImage } from './loadedImage.ts';
import { parsePng, isPng } from './png.ts';

type DecodedImage = Effect.Effect<LoadedImage, DecodeError>;

function decodeJpeg(bytes: Uint8Array<ArrayBuffer>): DecodedImage {
  return Effect.fromResult(parseJpeg(bytes)).pipe(
    Effect.map((jpeg) => {
      const { width, height, orientation } = jpeg;
      const isTurned = orientation > 4;
      return {
        width: isTurned ? height : width,
        height: isTurned ? width : height,
        orientation,
        write: embedJpeg(jpeg),
      };
    }),
  );
}

const decodePng = Effect.fnUntraced(function* (
  bytes: Uint8Array<ArrayBuffer>,
): Effect.fn.Return<LoadedImage, DecodeError> {
  const png = yield* Effect.fromResult(parsePng(bytes));
  const write = yield* embedPng(png);

  return { width: png.width, height: png.height, orientation: 1, write };
});

export function decodeBytes(input: Uint8Array): DecodedImage {
  const bytes = owned(input);
  if (isJpeg(bytes)) {
    return decodeJpeg(bytes);
  }
  return isPng(bytes)
    ? decodePng(bytes)
    : Effect.fail(new UnsupportedError({ message: 'it is not a PNG or JPEG image' }));
}

const formats: Readonly<Record<string, 'png' | 'jpeg'>> = {
  jpg: 'jpeg',
  jpeg: 'jpeg',
  png: 'png',
};

export const decodeDataUrl = Effect.fnUntraced(function* (
  uri: string,
): Effect.fn.Return<LoadedImage, DecodeError> {
  const match = /^data:image\/([a-zA-Z+]*);base64,([^"]*)/u.exec(uri);
  if (match === null) {
    return yield* new UnsupportedError({ message: 'it is not a base64 image data URL' });
  }
  const [, subtype = '', data = ''] = match;
  const format = formats[subtype.toLowerCase()];
  if (format === undefined) {
    return yield* new UnsupportedError({ message: `${subtype} images aren't supported` });
  }
  const bytes = yield* Effect.fromResult(decodeBase64(data)).pipe(
    Effect.mapError(({ message }) => new CorruptError({ message })),
  );

  return yield* format === 'jpeg' ? decodeJpeg(owned(bytes)) : decodePng(owned(bytes));
});

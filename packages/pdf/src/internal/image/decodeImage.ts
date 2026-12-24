// Ported from react-pdf's image package (packages/image/src/resolve) and layout
// (packages/layout/src/image/getSource, image/fetchImage), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

import * as Effect from 'effect/Effect';
import * as Result from 'effect/Result';

import { AssetSource, AssetError, UnsupportedError, CorruptError } from '../../PdfAssets.ts';
import { owned, dataUrlPrefix, decodeBase64 } from '../bytes.ts';
import type { DecodeError } from './decodeError.ts';
import { embedPng } from './embedPng.ts';
import { type Jpeg, embedJpeg, isJpeg, parseJpeg } from './jpeg.ts';
import type { LoadedImage } from './loadedImage.ts';
import { parsePng, isPng } from './png.ts';

type Format = 'png' | 'jpeg';

const formats: Readonly<Record<string, Format | 'svg'>> = {
  jpg: 'jpeg',
  jpeg: 'jpeg',
  png: 'png',
  svg: 'svg',
  'svg+xml': 'svg',
};

function loadedJpeg(jpeg: Jpeg): LoadedImage {
  const turned = jpeg.orientation > 4;
  return {
    width: turned ? jpeg.height : jpeg.width,
    height: turned ? jpeg.width : jpeg.height,
    orientation: jpeg.orientation,
    write: embedJpeg(jpeg),
  };
}

function decodePng(bytes: Uint8Array<ArrayBuffer>) {
  return Effect.fromResult(parsePng(bytes)).pipe(
    Effect.flatMap((png) =>
      embedPng(png).pipe(
        Effect.map((write): LoadedImage => ({
          width: png.width,
          height: png.height,
          orientation: 1,
          write,
        })),
      ),
    ),
  );
}

export function decode(
  input: Uint8Array,
  source: AssetSource,
  format?: Format,
): Effect.Effect<LoadedImage, AssetError> {
  const bytes = owned(input);
  const kind = format ?? (isJpeg(bytes) ? 'jpeg' : isPng(bytes) ? 'png' : undefined);
  if (kind === undefined) {
    return Effect.fail(
      new AssetError({
        source,
        reason: new UnsupportedError({ message: 'it is not a PNG or JPEG image' }),
      }),
    );
  }
  const decoded: Effect.Effect<LoadedImage, DecodeError> =
    kind === 'jpeg'
      ? Effect.fromResult(parseJpeg(bytes).pipe(Result.map(loadedJpeg)))
      : decodePng(bytes);
  return decoded.pipe(Effect.mapError((reason) => new AssetError({ source, reason })));
}

export const dataUrl = Effect.fnUntraced(function* (uri: string) {
  const source = AssetSource.DataUrl({ prefix: dataUrlPrefix(uri) });
  const match = /^data:image\/([a-zA-Z+]*);base64,([^"]*)/u.exec(uri);
  if (match === null) {
    return yield* new AssetError({
      source,
      reason: new UnsupportedError({ message: 'it is not a base64 image data URL' }),
    });
  }
  const format = formats[(match[1] ?? '').toLowerCase()];
  if (format === undefined || format === 'svg') {
    return yield* new AssetError({
      source,
      reason: new UnsupportedError({ message: `${match[1] ?? ''} images aren't supported` }),
    });
  }
  const bytes = yield* Effect.fromResult(decodeBase64(match[2] ?? '')).pipe(
    Effect.mapError(
      ({ message }) => new AssetError({ source, reason: new CorruptError({ message }) }),
    ),
  );

  return yield* decode(bytes, source, format);
});

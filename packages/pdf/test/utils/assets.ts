import { readFileSync } from 'node:fs';

import { type Pdf, PdfAssets } from '@broadside/pdf';
import * as Effect from 'effect/Effect';
import * as Layer from 'effect/Layer';

const imageHost = 'https://img.test/';

export function imageUrl(name: string) {
  return `${imageHost}${name}`;
}

export function img(h: Pdf.H<never>, name: string, style: Pdf.Style = {}) {
  return h.image.props({ src: imageUrl(name) }).style(style);
}

export function readFixture(path: string) {
  return new Uint8Array(readFileSync(new URL(`../fixtures/${path}`, import.meta.url)));
}

function notFound({ uri }: PdfAssets.AssetRequest) {
  return Effect.fail(
    new PdfAssets.AssetError({
      source: PdfAssets.AssetSource.Location({ uri }),
      reason: new PdfAssets.LoadError({ message: 'not found' }),
    }),
  );
}

export const AssetsLayer = Layer.succeed(PdfAssets.Assets, {
  load: (request) =>
    request.uri.startsWith(imageHost)
      ? Effect.sync(() => readFixture(`images/${request.uri.slice(imageHost.length)}`))
      : notFound(request),
});

export const MissingAssetsLayer = Layer.succeed(PdfAssets.Assets, { load: notFound });

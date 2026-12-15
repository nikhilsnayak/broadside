// Ported from react-pdf's image package (packages/image/src/resolve) and layout
// (packages/layout/src/image/getSource, image/fetchImage), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

import * as Cache from 'effect/Cache';
import * as Effect from 'effect/Effect';

import type { ImageCandidate, ImageSet } from '../Pdf.ts';
import type { ImageRequest, ImageSource } from '../PdfAssets.ts';
import { AssetError, AssetSource, Assets, CorruptError, UnsupportedError } from '../PdfAssets.ts';
import { owned, reasonOf } from './bytes.ts';
import { decodeError } from './image/error.ts';
import type { DecodeError } from './image/error.ts';
import { embedJpeg, isJpeg, parseJpeg } from './image/jpeg.ts';
import type { Orientation } from './image/jpeg.ts';
import { embedPng, isPng, parsePng } from './image/png.ts';
import { dpiOf, pageSize } from './page.ts';
import type { Content, ImageSrc, Node, Page, Phrase, Tree } from './tree.ts';
import type { ImageObjects } from './writer.ts';

export interface LoadedImage {
  readonly width: number;
  readonly height: number;
  readonly orientation: Orientation;
  readonly objects: ImageObjects;
}

const select = (candidates: ImageSet['srcSet'], target: number): ImageCandidate => {
  const sorted = candidates.toSorted((a, b) => a.width - b.width);
  return sorted.find((candidate) => candidate.width >= target) ?? sorted.at(-1) ?? candidates[0];
};

const parseLength = (value: string, container: number): number | undefined => {
  const match = /^(-?\d*\.?\d+)\s*(px|pt|in|mm|cm|vw|%)?$/i.exec(value.trim());
  if (match === null) {
    return undefined;
  }
  const scalar = Number.parseFloat(match[1] ?? '');
  if (Number.isNaN(scalar)) {
    return undefined;
  }
  switch (match[2]?.toLowerCase()) {
    case 'in':
      return scalar * 72;
    case 'mm':
      return scalar * (72 / 25.4);
    case 'cm':
      return scalar * (72 / 2.54);
    case 'vw':
    case '%':
      return (scalar / 100) * container;
    default:
      return scalar;
  }
};

const matchesCondition = (condition: string, container: number) => {
  const match =
    /\(\s*(min-width|max-width)\s*:\s*(-?\d*\.?\d+)\s*(px|pt|in|mm|cm|vw|%)?\s*\)/i.exec(condition);
  if (match === null) {
    return false;
  }
  const threshold = parseLength(`${match[2] ?? ''}${match[3] ?? ''}`, container);
  if (threshold === undefined) {
    return false;
  }
  const feature = match[1]?.toLowerCase();
  return feature === 'min-width' ? container >= threshold : container <= threshold;
};

const parseSizes = (sizes: string | number | undefined, container: number) => {
  if (sizes === undefined) {
    return undefined;
  }
  if (typeof sizes === 'number') {
    return sizes;
  }
  for (const entry of sizes.split(',').map((each) => each.trim())) {
    const conditional = /^\(([^)]+)\)\s+(.+)$/.exec(entry);
    if (conditional === null) {
      return parseLength(entry, container);
    }
    if (matchesCondition(`(${conditional[1] ?? ''})`, container)) {
      return parseLength(conditional[2] ?? '', container);
    }
  }
  return undefined;
};

const isSet = (src: ImageSrc): src is ImageSet => typeof src === 'object' && 'srcSet' in src;

const sourceOf = (src: ImageSrc, pageWidth: number): ImageSource =>
  isSet(src) ? select(src.srcSet, parseSizes(src.sizes, pageWidth) || pageWidth).src : src;

type Format = 'png' | 'jpeg';

const formats: Readonly<Record<string, Format | 'svg'>> = {
  jpg: 'jpeg',
  jpeg: 'jpeg',
  png: 'png',
  svg: 'svg',
  'svg+xml': 'svg',
};

const decodeJpeg = (bytes: Uint8Array<ArrayBuffer>): LoadedImage => {
  const jpeg = parseJpeg(bytes);
  const turned = jpeg.orientation > 4;
  return {
    width: turned ? jpeg.height : jpeg.width,
    height: turned ? jpeg.width : jpeg.height,
    orientation: jpeg.orientation,
    objects: embedJpeg(jpeg),
  };
};

const decodePng = (bytes: Uint8Array<ArrayBuffer>) =>
  Effect.try({ try: () => parsePng(bytes), catch: decodeError }).pipe(
    Effect.flatMap((png) =>
      Effect.map(embedPng(png), (objects): LoadedImage => ({
        width: png.width,
        height: png.height,
        orientation: 1,
        objects,
      })),
    ),
  );

const decode = (
  input: Uint8Array,
  source: AssetSource,
  format?: Format,
): Effect.Effect<LoadedImage, AssetError> => {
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
      ? Effect.try({ try: () => decodeJpeg(bytes), catch: decodeError })
      : decodePng(bytes);
  return Effect.mapError(decoded, (reason) => new AssetError({ source, reason }));
};

const dataUrl = (uri: string) =>
  Effect.gen(function* () {
    const source = AssetSource.DataUrl({
      prefix: uri.slice(0, uri.indexOf(',') + 1 || 32).slice(0, 48),
    });
    const match = /^data:image\/([a-zA-Z+]*);base64,([^"]*)/.exec(uri);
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
    const binary = yield* Effect.try({
      try: () => atob(match[2] ?? ''),
      catch: (cause) =>
        new AssetError({ source, reason: new CorruptError({ message: reasonOf(cause), cause }) }),
    });
    return yield* decode(
      Uint8Array.from(binary, (char) => char.charCodeAt(0)),
      source,
      format,
    );
  });

const requestOf = (source: string | ImageRequest): ImageRequest => {
  const {
    uri,
    method = 'GET',
    headers = {},
    body,
    credentials,
  } = typeof source === 'string' ? { uri: source } : source;
  return { uri, method, headers, body, credentials };
};

const load = (request: ImageRequest) => {
  return request.uri.startsWith('data:')
    ? dataUrl(request.uri)
    : Effect.flatMap(
        Assets.use((assets) => assets.load(request)),
        (bytes) => decode(bytes, AssetSource.Location({ uri: request.uri })),
      );
};

const pageWidthOf = (page: Page<ImageSrc>) => pageSize(page.props, dpiOf(page.props)).width;

export interface ImageLoader {
  readonly tree: (tree: Tree<ImageSrc>) => Effect.Effect<Tree, AssetError>;
  readonly nodes: (
    nodes: ReadonlyArray<Node<ImageSrc>>,
    pageWidth: number,
  ) => Effect.Effect<ReadonlyArray<Node>, AssetError>;
  readonly phrases: (
    phrases: ReadonlyArray<Phrase<ImageSrc>>,
    pageWidth: number,
  ) => Effect.Effect<ReadonlyArray<Phrase>, AssetError>;
}

export const makeImageLoader: Effect.Effect<ImageLoader> = Effect.gen(function* () {
  const loads = yield* Cache.make({ lookup: load, capacity: Number.MAX_SAFE_INTEGER });
  const imageOf = (source: ImageSource) =>
    source instanceof Uint8Array
      ? decode(source, AssetSource.Bytes())
      : Cache.get(loads, requestOf(source));
  const nodeOf = (node: Node<ImageSrc>, pageWidth: number): Effect.Effect<Node, AssetError> =>
    Effect.gen(function* () {
      switch (node._tag) {
        case 'Text': {
          if (node.content._tag === 'Render') {
            return { ...node, content: node.content };
          }
          const children = yield* phrases(node.content.children, pageWidth);
          return { ...node, content: { _tag: 'Children', children } satisfies Content<Phrase> };
        }
        case 'Image': {
          const image = yield* imageOf(sourceOf(node.image, pageWidth));
          return { ...node, image };
        }
        case 'View': {
          const [background, content] = yield* Effect.all(
            [
              node.background === undefined
                ? Effect.undefined
                : imageOf(sourceOf(node.background, pageWidth)),
              node.content._tag === 'Render'
                ? Effect.succeed(node.content)
                : Effect.map(
                    nodes(node.content.children, pageWidth),
                    (children): Content<Node> => ({ _tag: 'Children', children }),
                  ),
            ],
            { concurrency: 'unbounded' },
          );
          return { ...node, background, content };
        }
      }
    });
  const phraseOf = (
    phrase: Phrase<ImageSrc>,
    pageWidth: number,
  ): Effect.Effect<Phrase, AssetError> => {
    if (typeof phrase === 'string') {
      return Effect.succeed(phrase);
    }
    switch (phrase._tag) {
      case 'Span':
        return Effect.map(phrases(phrase.children, pageWidth), (children) => ({
          ...phrase,
          children,
        }));
      case 'Image':
        return Effect.map(imageOf(sourceOf(phrase.image, pageWidth)), (image) => ({
          ...phrase,
          image,
        }));
    }
  };
  const phrases = (children: ReadonlyArray<Phrase<ImageSrc>>, pageWidth: number) =>
    Effect.forEach(children, (child) => phraseOf(child, pageWidth), { concurrency: 'unbounded' });
  const nodes = (children: ReadonlyArray<Node<ImageSrc>>, pageWidth: number) =>
    Effect.forEach(children, (child) => nodeOf(child, pageWidth), { concurrency: 'unbounded' });
  return {
    nodes,
    phrases,
    tree: (tree) =>
      Effect.map(
        Effect.forEach(
          tree.pages,
          (page) =>
            Effect.map(nodes(page.children, pageWidthOf(page)), (children) => ({
              ...page,
              children,
            })),
          { concurrency: 'unbounded' },
        ),
        (pages) => ({ ...tree, pages }),
      ),
  };
});

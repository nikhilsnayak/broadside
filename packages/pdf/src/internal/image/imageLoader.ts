// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/image/src/resolve.ts,
//   packages/layout/src/image/fetchImage.ts, packages/layout/src/image/resolveSource.ts

import * as Cache from 'effect/Cache';
import * as Effect from 'effect/Effect';
import * as Equal from 'effect/Equal';

import { type AssetRequest, Assets, AssetSource, AssetError } from '../../PdfAssets.ts';
import { dataUrlPrefix, sameBytes } from '../bytes.ts';
import { pageSize, dpiOf } from '../layout/pageSize.ts';
import type { Page, ImageSrc, Tree, Node, Phrase, Content } from '../tree/nodes.ts';
import type { DecodeError } from './decodeError.ts';
import { decodeDataUrl, decodeBytes } from './decodeImage.ts';
import { sourceOf } from './imageSource.ts';
import type { LoadedImage } from './loadedImage.ts';

function requestOf(source: string | AssetRequest): AssetRequest {
  return {
    method: 'GET',
    headers: {},
    body: undefined,
    credentials: undefined,
    ...(typeof source === 'string' ? { uri: source } : source),
  };
}

function failFrom(source: AssetSource) {
  return Effect.mapError((reason: DecodeError) => new AssetError({ source, reason }));
}

function loadRequest(request: AssetRequest): Effect.Effect<LoadedImage, AssetError> {
  const { uri } = request;
  return uri.startsWith('data:')
    ? decodeDataUrl(uri).pipe(failFrom(AssetSource.DataUrl({ prefix: dataUrlPrefix(uri) })))
    : Assets.use((assets) => assets.load(request)).pipe(
        Effect.flatMap((bytes) => decodeBytes(bytes).pipe(failFrom(AssetSource.Location({ uri })))),
      );
}

type LoadImage = (src: ImageSrc) => Effect.Effect<LoadedImage, AssetError>;

function loadAll<A, B>(
  items: ReadonlyArray<A>,
  load: (item: A) => Effect.Effect<B, AssetError>,
): Effect.Effect<ReadonlyArray<B>, AssetError> {
  return Effect.forEach(items, load, { concurrency: 'unbounded' });
}

function loadContent<A, B>(
  content: Content<A>,
  load: (child: A) => Effect.Effect<B, AssetError>,
): Effect.Effect<Content<B>, AssetError> {
  return content._tag === 'Render'
    ? Effect.succeed(content)
    : loadAll(content.children, load).pipe(
        Effect.map((children) => ({ _tag: 'Children', children })),
      );
}

function loadPhrase(
  phrase: Phrase<ImageSrc>,
  loadImage: LoadImage,
): Effect.Effect<Phrase, AssetError> {
  if (typeof phrase === 'string') {
    return Effect.succeed(phrase);
  }
  switch (phrase._tag) {
    case 'Span':
      return loadAll(phrase.children, (child) => loadPhrase(child, loadImage)).pipe(
        Effect.map((children) => ({ ...phrase, children })),
      );
    case 'Image':
      return loadImage(phrase.image).pipe(Effect.map((image) => ({ ...phrase, image })));
  }
}

function loadNode(node: Node<ImageSrc>, loadImage: LoadImage): Effect.Effect<Node, AssetError> {
  switch (node._tag) {
    case 'Text':
      return loadContent(node.content, (child) => loadPhrase(child, loadImage)).pipe(
        Effect.map((content) => ({ ...node, content })),
      );
    case 'Image':
      return loadImage(node.image).pipe(Effect.map((image) => ({ ...node, image })));
    case 'View':
      return Effect.all(
        {
          background: node.background === undefined ? Effect.undefined : loadImage(node.background),
          content: loadContent(node.content, (child) => loadNode(child, loadImage)),
        },
        { concurrency: 'unbounded' },
      ).pipe(Effect.map(({ background, content }) => ({ ...node, background, content })));
  }
}

function pageWidthOf(page: Page<ImageSrc>) {
  return pageSize(page.props, dpiOf(page.props)).width;
}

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

function makeSnapshots() {
  const snapshots = new Map<Uint8Array, Uint8Array>();
  return (input: Uint8Array) => {
    const known = snapshots.get(input);
    if (known !== undefined && sameBytes(known, input)) {
      return known;
    }
    const snapshot = Equal.byReferenceUnsafe(new Uint8Array(input));
    snapshots.set(input, snapshot);
    return snapshot;
  };
}

export const makeImageLoader: Effect.Effect<ImageLoader> = Effect.gen(function* () {
  const requests = yield* Cache.make({ lookup: loadRequest, capacity: Number.MAX_SAFE_INTEGER });
  const decoded = yield* Cache.make({
    lookup: (bytes: Uint8Array) => decodeBytes(bytes).pipe(failFrom(AssetSource.Bytes())),
    capacity: Number.MAX_SAFE_INTEGER,
  });
  const snapshotOf = makeSnapshots();
  const imagesFor =
    (pageWidth: number): LoadImage =>
    (src) => {
      const source = sourceOf(src, pageWidth);
      return source instanceof Uint8Array
        ? Cache.get(decoded, snapshotOf(source))
        : Cache.get(requests, requestOf(source));
    };
  const nodes: ImageLoader['nodes'] = (children, pageWidth) => {
    const loadImage = imagesFor(pageWidth);
    return loadAll(children, (child) => loadNode(child, loadImage));
  };

  return {
    nodes,
    phrases: (children, pageWidth) => {
      const loadImage = imagesFor(pageWidth);
      return loadAll(children, (child) => loadPhrase(child, loadImage));
    },
    tree: (tree) =>
      loadAll(tree.pages, (page) =>
        nodes(page.children, pageWidthOf(page)).pipe(
          Effect.map((children) => ({ ...page, children })),
        ),
      ).pipe(Effect.map((pages) => ({ ...tree, pages }))),
  };
});

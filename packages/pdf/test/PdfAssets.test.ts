import { inspect } from 'node:util';

import { PdfAssets, type Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Cause from 'effect/Cause';
import * as Effect from 'effect/Effect';
import * as FileSystem from 'effect/FileSystem';
import * as FetchHttpClient from 'effect/http/FetchHttpClient';
import * as HttpClient from 'effect/http/HttpClient';
import type * as HttpClientRequest from 'effect/http/HttpClientRequest';
import * as HttpClientResponse from 'effect/http/HttpClientResponse';
import * as Layer from 'effect/Layer';
import * as Path from 'effect/Path';
import { vi } from 'vite-plus/test';

import { AssetsLayer, imageUrl, readFixture } from './utils/assets.ts';
import { drawsTheSame, render, renderImage, renderText } from './utils/render.ts';

const rgbPng = readFixture('images/rgb8.png');
const rgbPngBase64 = Buffer.from(rgbPng).toString('base64');
const notoSans = readFixture('fonts/NotoSans-Regular.ttf');

function withoutTable(tag: string) {
  const bytes = notoSans.slice();
  const at = new TextDecoder('latin1').decode(bytes).indexOf(tag);
  bytes.set(new TextEncoder().encode('none'), at);
  return bytes;
}

function buildFont(src: PdfAssets.AssetInput) {
  return PdfAssets.layerFonts({ Sans: { normal: { 400: src } } }).pipe(Layer.build, Effect.scoped);
}

function images(sources: ReadonlyArray<Uint8Array>) {
  return render((h) =>
    h.document.children(h.page.children(sources.map((src) => h.image.props({ src })))),
  );
}

function embeddedImages(pdf: string) {
  return pdf.match(/\/Subtype \/Image\n/gu)?.length ?? 0;
}

function withFetch<A, E, R>(
  fetch: (uri: string, init?: RequestInit) => Promise<Response>,
  effect: Effect.Effect<A, E, R>,
) {
  return Effect.acquireUseRelease(
    Effect.sync(() => vi.stubGlobal('fetch', fetch)),
    () => effect,
    () => Effect.sync(() => vi.unstubAllGlobals()),
  );
}

describe('PdfAssets', () => {
  it.effect('loads each request once per render', () =>
    Effect.gen(function* () {
      const seen: Array<PdfAssets.AssetRequest> = [];
      const RecordingLayer = Layer.succeed(PdfAssets.Assets, {
        load: (request) => {
          seen.push(request);
          return Effect.sync(() => readFixture('images/rgb8.png'));
        },
      });
      yield* render((h) =>
        h.document.children(
          h.page.children(
            h.image.props({ src: imageUrl('rgb8.png') }),
            h.image.props({ src: { uri: imageUrl('rgb8.png'), method: 'GET', headers: {} } }),
            h.image.props({ src: { uri: imageUrl('rgb8.png'), method: 'POST', body: 'a' } }),
            h.image.props({
              src: { uri: imageUrl('rgb8.png'), method: 'POST', body: new Uint8Array([97]) },
            }),
            h.image.props({
              src: {
                srcSet: [
                  { src: { uri: imageUrl('rgb8.png'), method: 'POST', body: 'a' }, width: 10 },
                ],
              },
            }),
          ),
        ),
      ).pipe(Effect.provide(RecordingLayer));
      assert.deepStrictEqual(
        seen.map(({ method, body }) => [method, body]),
        [
          ['GET', undefined],
          ['POST', 'a'],
          ['POST', new Uint8Array([97])],
        ],
      );
    }),
  );

  it.effect('embeds the same bytes once per render, as a data URL is', () =>
    Effect.gen(function* () {
      const everywhere = (src: PdfAssets.AssetInput) =>
        render((h) => {
          const image = h.image.props({ src });
          return h.document.children(
            h.page.children(
              image,
              h.text.children('Inline ', image),
              h.imageBackground.props({ src }).children(image),
              h.view.props({ fixed: true, render: () => image }),
            ),
            h.page.children(image),
          );
        });
      const pdf = yield* everywhere(rgbPng);
      assert.strictEqual(embeddedImages(pdf), 1);
      yield* drawsTheSame(Effect.succeed(pdf), everywhere(`data:image/png;base64,${rgbPngBase64}`));
    }),
  );

  it.effect('embeds different arrays apart, over one buffer too', () =>
    Effect.gen(function* () {
      const other = readFixture('images/gray8.png');
      const buffer = new Uint8Array([...rgbPng, ...other]);
      const pdf = yield* images([
        buffer.subarray(0, rgbPng.length),
        buffer.subarray(rgbPng.length),
        rgbPng,
        rgbPng.slice(),
      ]);
      assert.strictEqual(embeddedImages(pdf), 4);
      yield* drawsTheSame(
        Effect.succeed(pdf),
        images([rgbPng.slice(), other, rgbPng.slice(), rgbPng.slice()]),
      );
    }),
  );

  it.effect.each([
    ['PNG', 'images/rgb8.png', 'images/gray8.png'],
    ['JPEG', 'images/rgb.jpg', 'images/gray.jpg'],
  ] as const)(
    'draws the bytes a %s array held at each use, in and between renders',
    ([, first, second]) =>
      Effect.gen(function* () {
        const contents = [readFixture(first), readFixture(second)] as const;
        const longest = Math.max(...contents.map(({ length }) => length));
        const padded = contents.map((bytes) => {
          const copy = new Uint8Array(longest);
          copy.set(bytes);
          return copy;
        });
        const paged = (srcOf: (index: number) => Uint8Array) =>
          render((h) =>
            h.document.children(
              h.page.children(
                h.view.props({
                  fixed: true,
                  render: ({ pageNumber }) => h.image.props({ src: srcOf((pageNumber - 1) % 2) }),
                }),
                h.view,
                h.view.props({ break: true }),
                h.view.props({ break: true }),
              ),
            ),
          );
        const reused = new Uint8Array(longest);
        const reusing = paged((index) => {
          reused.set(padded[index]!);
          return reused;
        });
        const separate = paged((index) => padded[index]!.slice());
        const pdf = yield* reusing;
        yield* drawsTheSame(Effect.succeed(pdf), separate);
        yield* drawsTheSame(reusing, Effect.succeed(pdf));
      }),
  );

  it.effect('fails the render on an image that cannot load or decode', () =>
    Effect.gen(function* () {
      const failure = (src: Pdf.ImageProps['src']) =>
        renderImage(src).pipe(
          Effect.provide(AssetsLayer),
          Effect.flip,
          Effect.map(
            (error) =>
              `${error._tag === 'AssetError' ? error.reason._tag : error._tag}: ${error.message}`,
          ),
        );
      const failures: ReadonlyArray<readonly [PdfAssets.AssetInput, string]> = [
        [
          'https://elsewhere.test/a.png',
          "LoadError: Can't load https://elsewhere.test/a.png: not found",
        ],
        [
          new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x0a]),
          "CorruptError: Can't load the given bytes: the JPEG ends inside its frame header",
        ],
        [
          new Uint8Array([1, 2, 3]),
          "UnsupportedError: Can't load the given bytes: it is not a PNG or JPEG image",
        ],
        [
          'data:image/svg+xml;base64,PHN2Zy8+',
          "UnsupportedError: Can't load data:image/svg+xml;base64,…: svg+xml images aren't supported",
        ],
        [
          `data:image/jpeg;base64,${rgbPngBase64}`,
          "CorruptError: Can't load data:image/jpeg;base64,…: SOI not found in JPEG",
        ],
        [
          readFixture('edge/corrupt-filter.png'),
          "CorruptError: Can't load the given bytes: Invalid filter algorithm: 9",
        ],
        [
          readFixture('edge/corrupt-zlib.png'),
          "CorruptError: Can't load the given bytes: its compressed PNG data is corrupt",
        ],
        [
          readFixture('edge/bad-color-type.png'),
          "UnsupportedError: Can't load the given bytes: a PNG with color type 5 isn't supported",
        ],
        [
          readFixture('edge/palette-missing.png'),
          "CorruptError: Can't load the given bytes: A palette PNG needs a PLTE chunk",
        ],
        [
          readFixture('edge/two-components.jpg'),
          "UnsupportedError: Can't load the given bytes: a JPEG with 2 color components isn't supported",
        ],
      ];
      for (const [src, message] of failures) {
        const failed = yield* failure(src);
        assert.strictEqual(failed, message);
      }
      const badBase64 = yield* failure('data:image/png;base64,a');
      assert.match(badBase64, /^CorruptError:/u);
    }),
  );

  it.effect('fails on a file path with the default service', () =>
    Effect.gen(function* () {
      const error = yield* renderImage('./logo.png').pipe(Effect.flip);
      assert.strictEqual(
        error.message,
        "Can't load ./logo.png: the default PdfAssets loads http and https URLs; provide PdfAssets.layerPlatform to read files",
      );
    }),
  );
});

describe('a data URL', () => {
  it.effect('is left out of the error when it is damaged', () =>
    Effect.gen(function* () {
      const src = `data:image/png;base64,${'A'.repeat(500)}=A`;
      const error = yield* renderImage(src).pipe(Effect.flip);
      assert.notInclude(inspect(error, { depth: null }), 'AAAA');
    }),
  );

  it.effect('may leave out its padding and hold spaces', () => {
    const loose = ` ${rgbPngBase64.slice(0, 20)} \n${rgbPngBase64.slice(20).replaceAll('=', '')}`;
    return drawsTheSame(
      renderImage(`data:image/png;base64,${loose}`),
      renderImage(`data:image/png;base64,${rgbPngBase64}`),
    );
  });
});

describe('AssetError', () => {
  it.effect('is recovered from by reason', () =>
    Effect.gen(function* () {
      const recovered = (src: PdfAssets.AssetInput) =>
        renderImage(src).pipe(
          Effect.provide(AssetsLayer),
          Effect.as('rendered'),
          Effect.catchReason('AssetError', 'LoadError', () => Effect.succeed('recovered')),
        );
      const loaded = yield* recovered('https://elsewhere.test/a.png');
      assert.strictEqual(loaded, 'recovered');
      const error = yield* recovered(new Uint8Array([1, 2, 3])).pipe(Effect.flip);
      assert.strictEqual(error._tag, 'AssetError');
    }),
  );
});

describe('PdfAssets.layerPlatform', () => {
  it.effect('reads paths and file URLs from the file system and fetches URLs', () =>
    Effect.gen(function* () {
      const read: Array<string> = [];
      const fetched: Array<string> = [];
      const respond = (request: HttpClientRequest.HttpClientRequest) =>
        request.url.endsWith('missing.png')
          ? new Response(null, { status: 404 })
          : new Response(rgbPng, { status: 200 });
      const PlatformLayer = PdfAssets.layerPlatform.pipe(
        Layer.provide(
          Layer.mergeAll(
            FileSystem.layerNoop({
              readFile: (path) => {
                read.push(path);
                return Effect.succeed(rgbPng);
              },
            }),
            Path.layer,
            Layer.succeed(
              HttpClient.HttpClient,
              HttpClient.make((request) => {
                fetched.push(`${request.method} ${request.url}`);
                return Effect.succeed(HttpClientResponse.fromWeb(request, respond(request)));
              }),
            ),
          ),
        ),
      );
      yield* render((h) =>
        h.document.children(
          h.page.children(
            h.image.props({ src: '/assets/a.png' }),
            h.image.props({ src: 'file:///assets/b.png' }),
            h.image.props({ src: 'assets/c.png' }),
            h.image.props({ src: { uri: 'https://img.test/c.png', method: 'POST', body: 'x' } }),
          ),
        ),
      ).pipe(Effect.provide(PlatformLayer));
      assert.deepStrictEqual(read.toSorted(), [
        '/assets/a.png',
        '/assets/b.png',
        `${process.cwd()}/assets/c.png`,
      ]);
      assert.deepStrictEqual(fetched, ['POST https://img.test/c.png']);
      const error = yield* renderImage('https://img.test/missing.png').pipe(
        Effect.provide(PlatformLayer),
        Effect.flip,
      );
      assert(error._tag === 'AssetError');
      assert.strictEqual(error.reason._tag, 'LoadError');
      assert.match(error.message, /^Can't load https:\/\/img\.test\/missing\.png: /u);
    }),
  );
});

describe('PdfAssets.layerPlatform and the default PdfAssets', () => {
  const load = (request: PdfAssets.AssetRequest) =>
    PdfAssets.Assets.pipe(Effect.flatMap((assets) => assets.load(request)));

  it.effect('send the content type the request gives, whatever its case', () =>
    Effect.gen(function* () {
      const sent: Array<string | null> = [];
      const respond = (_: string, init?: RequestInit) => {
        sent.push(new Headers(init?.headers).get('content-type'));
        return Promise.resolve(new Response(rgbPng));
      };
      const PlatformLayer = PdfAssets.layerPlatform.pipe(
        Layer.provide(Layer.mergeAll(FileSystem.layerNoop({}), Path.layer, FetchHttpClient.layer)),
      );
      for (const headers of [
        { 'content-type': 'application/json' },
        { 'Content-Type': 'application/json' },
      ]) {
        for (const body of ['{}', new Uint8Array([123, 125])]) {
          const loaded = load({ uri: 'https://img.test/a.png', method: 'POST', headers, body });
          yield* withFetch(respond, loaded);
          yield* withFetch(respond, loaded.pipe(Effect.provide(PlatformLayer)));
        }
      }
      assert.deepStrictEqual(
        sent,
        Array.from({ length: 8 }, () => 'application/json'),
      );
    }),
  );
});

describe('the default PdfAssets', () => {
  it.effect('fetches http URLs with the request options', () =>
    Effect.gen(function* () {
      const calls: Array<readonly [string, RequestInit | undefined]> = [];
      yield* withFetch(
        (uri, init) => {
          calls.push([uri, init]);
          return Promise.resolve(new Response(rgbPng));
        },
        renderImage({
          uri: 'https://img.test/a.png',
          method: 'POST',
          headers: { a: '1' },
          body: 'x',
        }),
      );
      assert.strictEqual(calls.length, 1);
      const [uri, init] = calls[0] ?? [];
      assert.strictEqual(uri, 'https://img.test/a.png');
      assert.strictEqual(init?.method, 'POST');
      assert.deepStrictEqual(init?.headers, { a: '1' });
      assert.strictEqual(init?.body, 'x');
    }),
  );

  it.effect('fails on a status that is not OK', () =>
    Effect.gen(function* () {
      const error = yield* withFetch(
        () => Promise.resolve(new Response(null, { status: 404 })),
        renderImage('https://img.test/a.png'),
      ).pipe(Effect.flip);
      assert.strictEqual(
        error.message,
        "Can't load https://img.test/a.png: the server answered 404",
      );
      assert(error._tag === 'AssetError');
      assert.strictEqual(error.reason._tag, 'LoadError');
    }),
  );

  it.effect('keeps what made a request fail as the cause', () =>
    Effect.gen(function* () {
      const refused = new TypeError('fetch failed', { cause: new Error('bad port') });
      const error = yield* withFetch(
        () => Promise.reject(refused),
        renderImage('https://img.test/a.png'),
      ).pipe(Effect.flip);
      assert(error._tag === 'AssetError');
      assert.strictEqual(error.reason.message, 'fetch failed');
      assert.strictEqual(error.cause, refused);
      assert.include(error.pipe(Cause.fail, Cause.pretty), 'bad port');
    }),
  );
});

describe('PdfAssets.layerFonts', () => {
  it.effect('loads each font once for every render that shares it', () => {
    const loaded: Array<string> = [];
    const FontLayer = PdfAssets.layerFonts({ Sans: { normal: { 400: 'sans.ttf' } } }).pipe(
      Layer.provide(
        Layer.succeed(PdfAssets.Assets, {
          load: ({ uri }) => Effect.sync(() => (loaded.push(uri), notoSans)),
        }),
      ),
    );
    return Effect.gen(function* () {
      yield* renderText({ fontFamily: 'Sans' }, 'Ł');
      yield* renderText({ fontFamily: 'Sans' }, 'a');
      assert.deepStrictEqual(loaded, ['sans.ttf']);
    }).pipe(Effect.provide(FontLayer));
  });

  it.effect('fails when a font cannot be loaded or read', () =>
    Effect.gen(function* () {
      const failure = (src: PdfAssets.AssetInput) =>
        buildFont(src).pipe(
          Effect.flip,
          Effect.map((error) => `${error.reason._tag}: ${error.message}`),
          Effect.map((message) => message.replace(/^(CorruptError: .*can't be read: ).*/u, '$1…')),
        );
      const unreadable =
        'CorruptError: Can\'t load the given bytes: the font for "Sans" can\'t be read: …';
      const notAFont =
        'UnsupportedError: Can\'t load the given bytes: the font for "Sans" isn\'t a TrueType, OpenType or WOFF file with TrueType or CFF outlines';
      const failures: ReadonlyArray<readonly [PdfAssets.AssetInput, string]> = [
        [
          './missing.ttf',
          "LoadError: Can't load ./missing.ttf: the default PdfAssets loads http and https URLs; provide PdfAssets.layerPlatform to read files",
        ],
        [new Uint8Array([1, 2, 3]), notAFont],
        [
          'data:font/ttf,plain',
          "UnsupportedError: Can't load data:font/ttf,…: it is not a base64 data URL",
        ],
        [
          'data:font/ttf;base64,A===',
          "CorruptError: Can't load data:font/ttf;base64,…: Found a '=' character, but it is not at the end",
        ],
        [notoSans.slice(0, 40), unreadable],
        [notoSans.slice(0, notoSans.length / 2), unreadable],
        [withoutTable('post'), unreadable],
        [withoutTable('glyf'), notAFont],
      ];
      for (const [src, message] of failures) {
        const failed = yield* failure(src);
        assert.strictEqual(failed, message);
      }
    }),
  );

  it.effect('leaves a damaged data URL out of the error', () =>
    Effect.gen(function* () {
      const src = `data:font/ttf;base64,${'A'.repeat(500)}=A`;
      const error = yield* buildFont(src).pipe(Effect.flip);
      assert.notInclude(inspect(error, { depth: null }), 'AAAA');
    }),
  );
});

describe('types', () => {
  it('rule out a family without a normal style, a style without a font and a body on a GET', () => {
    // @ts-expect-error the family has only an italic
    const italicOnly: PdfAssets.FontFaces = { italic: { 400: 'italic.ttf' } };
    // @ts-expect-error the normal style has no fonts
    const empty: PdfAssets.FontFaces = { normal: {} };
    // @ts-expect-error 450 isn't a weight
    const weight: PdfAssets.FontFaces = { normal: { 400: 'a.ttf', 450: 'b.ttf' } };
    // @ts-expect-error a GET request has no body
    const request: PdfAssets.AssetRequest = { uri: 'a.ttf', method: 'GET', body: 'a' };
    assert.strictEqual([italicOnly, empty, weight, request].length, 4);
  });
});

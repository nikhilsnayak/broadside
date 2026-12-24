import { readdirSync, readFileSync } from 'node:fs';
import { inspect } from 'node:util';

import { PdfAssets, type Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Cause from 'effect/Cause';
import * as Effect from 'effect/Effect';
import * as FileSystem from 'effect/FileSystem';
import * as HttpClient from 'effect/http/HttpClient';
import * as HttpClientResponse from 'effect/http/HttpClientResponse';
import * as Layer from 'effect/Layer';
import * as Path from 'effect/Path';
import * as View from 'effect/ui/View';
import { vi } from 'vite-plus/test';

import { dies, fixed, matchesFixture, render } from './utils/render.ts';

const directory = new URL('./fixtures/images/', import.meta.url);
function bytes(name: string) {
  return new Uint8Array(readFileSync(new URL(name, directory)));
}
function edge(name: string) {
  return new Uint8Array(readFileSync(new URL(`./fixtures/edge/${name}`, import.meta.url)));
}
function url(name: string) {
  return `https://img.test/${name}`;
}
function base64(name: string) {
  return Buffer.from(bytes(name)).toString('base64');
}

const AssetsLayer = Layer.succeed(PdfAssets.Assets, {
  load: ({ uri }) =>
    uri.startsWith('https://img.test/')
      ? Effect.sync(() => bytes(uri.slice('https://img.test/'.length)))
      : Effect.fail(
          new PdfAssets.AssetError({
            source: PdfAssets.AssetSource.Location({ uri }),
            reason: new PdfAssets.LoadError({ message: 'not found' }),
          }),
        ),
});

const pngs = readdirSync(directory)
  .filter((name) => name.endsWith('.png'))
  .toSorted();
const jpegs = [
  'rgb.jpg',
  'gray.jpg',
  'cmyk.jpg',
  ...[2, 3, 4, 5, 6, 7, 8].map((o) => `orientation${o}.jpg`),
];
const fits = ['fill', 'contain', 'cover', 'none', 'scale-down'] as const;
const box = { width: 60, height: 40, margin: 4, backgroundColor: '#eee' };

function page(h: Pdf.H<never>) {
  return h.page.props({ size: [400, 600] }).style({ padding: 20 });
}
function row(h: Pdf.H<never>) {
  return h.view.style({ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' });
}

describe("react-pdf 4.9.2's images", () => {
  it.effect('every PNG color type, bit depth, transparency and interlacing', () =>
    matchesFixture('image-png', (h) =>
      h.document
        .props(fixed)
        .children(
          page(h).children(
            row(h).children(
              pngs.map((name) => h.image.props({ src: url(name) }).style({ width: 35, margin: 2 })),
            ),
          ),
        ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('JPEG color spaces and EXIF orientations', () =>
    matchesFixture('image-jpeg', (h) =>
      h.document
        .props(fixed)
        .children(
          page(h).children(
            row(h).children(
              jpegs.map((name) =>
                h.image.props({ src: url(name) }).style({ width: 40, margin: 2 }),
              ),
            ),
          ),
        ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('object fit and position, clipping, opacity, debug and measured sizes', () =>
    matchesFixture('image-fit', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          row(h).children(
            fits.map((objectFit) =>
              h.image.props({ src: url('rgb.jpg') }).style({ ...box, objectFit }),
            ),
          ),
          row(h).children(
            fits.map((objectFit) =>
              h.image
                .props({ src: url('orientation6.jpg') })
                .style({ ...box, height: 20, objectFit, objectPosition: 'left top' }),
            ),
          ),
          row(h).children(
            h.image
              .props({ src: url('rgb8.png') })
              .style({ ...box, objectFit: 'contain', objectPosition: '10 20' }),
            h.image
              .props({ src: url('rgb8.png') })
              .style({ ...box, objectFit: 'cover', objectPosition: '25% 75%' }),
            h.image
              .props({ src: url('rgb8.png') })
              .style({ ...box, objectFit: 'none', objectPositionX: 'right', objectPositionY: 5 }),
            h.image.props({ src: url('rgb8.png') }).style({ ...box, objectPosition: 'bottom' }),
          ),
          row(h).children(
            h.image.props({ src: url('rgba8.png') }).style({ ...box, borderRadius: 12 }),
            h.image.props({ src: url('rgba8.png'), debug: true, id: 'pic' }).style({
              ...box,
              padding: 5,
              borderWidth: 2,
              borderColor: 'red',
              opacity: 0.5,
            }),
            h.image.props({ src: url('rgb8.png') }).style({ height: 30, margin: 4 }),
            h.view
              .style({ opacity: 0.4 })
              .children(h.image.props({ src: url('rgb8.png') }).style({ width: 30 })),
            h.image.props({ src: url('rgb.jpg') }).style({ margin: 4 }),
          ),
          h.view
            .style({ flexDirection: 'row', height: 30 })
            .children(
              h.image.props({ src: url('rgb8.png') }),
              h.image.props({ src: url('orientation6.jpg') }),
            ),
        ),
      ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('shared URLs, repeated bytes, data URLs, image sets and requests', () =>
    matchesFixture('image-sources', (h) => {
      const small = (props: Pdf.ImageProps, style: Pdf.Style = {}) =>
        h.image.props(props).style({ width: 30, margin: 2, ...style });
      const srcSet = [
        { src: url('gray1.png'), width: 100 },
        { src: url('palette4.png'), width: 300 },
      ] as const;
      return h.document.props(fixed).children(
        h.page
          .props({ size: [400, 300] })
          .style({ padding: 20 })
          .children(
            row(h).children(
              small({ src: url('rgb8.png') }),
              small({ src: url('rgb8.png') }, { width: 40 }),
              small({ src: bytes('rgba8.png') }),
              small({ src: bytes('rgba8.png') }),
              small({ src: `data:image/png;base64,${base64('gray8.png')}` }),
              small({ src: { srcSet, sizes: '(max-width: 200px) 50px, 400px' } }),
              small({ src: { srcSet, sizes: 80 } }),
              small({ src: { srcSet } }),
              small({
                src: {
                  uri: url('gray-alpha.png'),
                  method: 'POST',
                  headers: { 'x-test': '1' },
                  body: 'x',
                },
              }),
              small({ src: url('rgb.jpg') }),
            ),
          ),
        h.page
          .props({ size: [400, 300] })
          .style({ padding: 20 })
          .children(
            row(h).children(
              small({ src: url('rgb8.png') }),
              small({ src: url('gray.jpg') }, { opacity: 0.3 }),
            ),
          ),
      );
    }).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('EXIF after other segments, and images inside links', () =>
    matchesFixture('image-exif', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          row(h).children(
            h.image.props({ src: url('exif-late.jpg') }).style({ width: 40, margin: 2 }),
            h.image.props({ src: url('exif-late.jpg') }).style({ height: 30, margin: 2 }),
            h.link
              .props({ src: 'https://example.com/pic' })
              .children(h.image.props({ src: url('rgb8.png') }).style({ width: 30, margin: 2 })),
            h.link
              .props({ src: 'https://example.com/pic' })
              .style({ padding: 3 })
              .children(h.image.props({ src: url('orientation6.jpg') }).style({ width: 30 })),
          ),
          h.view
            .style({ flexDirection: 'row', height: 40 })
            .children(h.image.props({ src: url('exif-late.jpg') })),
        ),
      ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('percentage margins in the height an image may take', () =>
    matchesFixture('images-percent-margins', (h) =>
      h.document.props(fixed).children(
        h.page
          .props({ size: [200, 120] })
          .style({ padding: 10 })
          .children(
            h.image
              .props({ src: url('rgb8.png') })
              .style({ width: 160, marginTop: '10%', marginBottom: '5%' }),
          ),
      ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('compressed streams', () =>
    matchesFixture(
      'image-compressed',
      (h) =>
        h.document
          .props(fixed)
          .children(
            page(h).children(
              row(h).children(
                ['palette-alpha.png', 'rgba8.png', 'rgb.jpg'].map((name) =>
                  h.image.props({ src: url(name) }).style({ width: 40 }),
                ),
              ),
            ),
          ),
      { compress: true },
    ).pipe(Effect.provide(AssetsLayer)),
  );
});

describe('PdfAssets', () => {
  it.effect('loads each request once per render', () =>
    Effect.gen(function* () {
      const seen: Array<PdfAssets.AssetRequest> = [];
      const RecordingLayer = Layer.succeed(PdfAssets.Assets, {
        load: (request) => {
          seen.push(request);
          return Effect.sync(() => bytes('rgb8.png'));
        },
      });
      yield* render((h) =>
        h.document.children(
          h.page.children(
            h.image.props({ src: url('rgb8.png') }),
            h.image.props({ src: { uri: url('rgb8.png'), method: 'GET', headers: {} } }),
            h.image.props({ src: { uri: url('rgb8.png'), method: 'POST', body: 'a' } }),
            h.image.props({
              src: { uri: url('rgb8.png'), method: 'POST', body: new Uint8Array([97]) },
            }),
            h.image.props({
              src: {
                srcSet: [{ src: { uri: url('rgb8.png'), method: 'POST', body: 'a' }, width: 10 }],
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

  it.effect('fails the render on an image that cannot load or decode', () =>
    Effect.gen(function* () {
      const failure = (src: Pdf.ImageProps['src']) =>
        render((h) => h.document.children(h.page.children(h.image.props({ src })))).pipe(
          Effect.provide(AssetsLayer),
          Effect.flip,
          Effect.map(
            (error) =>
              `${error._tag === 'AssetError' ? error.reason._tag : error._tag}: ${error.message}`,
          ),
        );
      const missing = yield* failure('https://elsewhere.test/a.png');
      const truncated = yield* failure(
        new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x0a]),
      );
      const badBase64 = yield* failure('data:image/png;base64,a');
      const garbage = yield* failure(new Uint8Array([1, 2, 3]));
      const svg = yield* failure('data:image/svg+xml;base64,PHN2Zy8+');
      const mislabeled = yield* failure(`data:image/jpeg;base64,${base64('rgb8.png')}`);
      const filter = yield* failure(edge('corrupt-filter.png'));
      const zlib = yield* failure(edge('corrupt-zlib.png'));
      const colorType = yield* failure(edge('bad-color-type.png'));
      const palette = yield* failure(edge('palette-missing.png'));
      const components = yield* failure(edge('two-components.jpg'));
      assert.deepStrictEqual(
        [
          missing,
          truncated,
          badBase64.split(':')[0],
          garbage,
          svg,
          mislabeled,
          filter,
          zlib,
          colorType,
          palette,
          components,
        ],
        [
          "LoadError: Can't load https://elsewhere.test/a.png: not found",
          "CorruptError: Can't load the given bytes: the JPEG ends inside its frame header",
          'CorruptError',
          "UnsupportedError: Can't load the given bytes: it is not a PNG or JPEG image",
          "UnsupportedError: Can't load data:image/svg+xml;base64,…: svg+xml images aren't supported",
          "CorruptError: Can't load data:image/jpeg;base64,…: SOI not found in JPEG",
          "CorruptError: Can't load the given bytes: Invalid filter algorithm: 9",
          "CorruptError: Can't load the given bytes: its compressed PNG data is corrupt",
          "UnsupportedError: Can't load the given bytes: a PNG with color type 5 isn't supported",
          "CorruptError: Can't load the given bytes: A palette PNG needs a PLTE chunk",
          "UnsupportedError: Can't load the given bytes: a JPEG with 2 color components isn't supported",
        ],
      );
    }),
  );

  it.effect('draws a truecolor PNG with a suggested palette in RGB', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(h.page.children(h.image.props({ src: edge('rgb-palette.png') }))),
      );
      assert.include(pdf, '/ColorSpace /DeviceRGB');
      assert.notInclude(pdf, '/Indexed');
    }),
  );

  it.effect('fails on a file path with the default service', () =>
    Effect.gen(function* () {
      const error = yield* render((h) =>
        h.document.children(h.page.children(h.image.props({ src: './logo.png' }))),
      ).pipe(Effect.flip);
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
      const error = yield* render((h) =>
        h.document.children(h.page.children(h.image.props({ src }))),
      ).pipe(Effect.flip);
      assert.notInclude(inspect(error, { depth: null }), 'AAAA');
    }),
  );

  it.effect('may leave out its padding and hold spaces', () =>
    Effect.gen(function* () {
      const base64 = Buffer.from(bytes('rgb8.png')).toString('base64');
      const draw = (text: string) =>
        render((h) =>
          h.document
            .props({ creationDate: new Date(0) })
            .children(h.page.children(h.image.props({ src: `data:image/png;base64,${text}` }))),
        );
      const expected = yield* draw(base64);
      const loose = yield* draw(
        ` ${base64.slice(0, 20)} \n${base64.slice(20).replaceAll('=', '')}`,
      );
      assert.deepStrictEqual(loose, expected);
    }),
  );
});

describe('AssetError', () => {
  it.effect('is recovered from by reason', () =>
    Effect.gen(function* () {
      const recovered = (src: PdfAssets.AssetInput) =>
        render((h) => h.document.children(h.page.children(h.image.props({ src })))).pipe(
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
      const PlatformLayer = PdfAssets.layerPlatform.pipe(
        Layer.provide(
          Layer.mergeAll(
            FileSystem.layerNoop({
              readFile: (path) => {
                read.push(path);
                return Effect.succeed(bytes('rgb8.png'));
              },
            }),
            Path.layer,
            Layer.succeed(
              HttpClient.HttpClient,
              HttpClient.make((request) => {
                fetched.push(`${request.method} ${request.url}`);
                return Effect.succeed(
                  HttpClientResponse.fromWeb(
                    request,
                    new Response(request.url.endsWith('missing.png') ? null : bytes('rgb8.png'), {
                      status: request.url.endsWith('missing.png') ? 404 : 200,
                    }),
                  ),
                );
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
      const error = yield* render((h) =>
        h.document.children(
          h.page.children(h.image.props({ src: 'https://img.test/missing.png' })),
        ),
      ).pipe(Effect.provide(PlatformLayer), Effect.flip);
      assert(error._tag === 'AssetError');
      assert.strictEqual(error.reason._tag, 'LoadError');
      assert.match(error.message, /^Can't load https:\/\/img\.test\/missing\.png: /u);
    }),
  );
});

describe('the default PdfAssets', () => {
  it.effect('fetches http URLs with the request options', () =>
    Effect.gen(function* () {
      const calls: Array<readonly [string, RequestInit | undefined]> = [];
      vi.stubGlobal('fetch', (uri: string, init?: RequestInit) => {
        calls.push([uri, init]);
        return Promise.resolve(new Response(bytes('rgb8.png')));
      });
      yield* render((h) =>
        h.document.children(
          h.page.children(
            h.image.props({
              src: {
                uri: 'https://img.test/a.png',
                method: 'POST',
                headers: { a: '1' },
                body: 'x',
              },
            }),
          ),
        ),
      ).pipe(Effect.ensuring(Effect.sync(() => vi.unstubAllGlobals())));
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
      vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 404 })));
      const error = yield* render((h) =>
        h.document.children(h.page.children(h.image.props({ src: 'https://img.test/a.png' }))),
      ).pipe(Effect.flip, Effect.ensuring(Effect.sync(() => vi.unstubAllGlobals())));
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
      vi.stubGlobal('fetch', () => Promise.reject(refused));
      const error = yield* render((h) =>
        h.document.children(h.page.children(h.image.props({ src: 'https://img.test/a.png' }))),
      ).pipe(Effect.flip, Effect.ensuring(Effect.sync(() => vi.unstubAllGlobals())));
      assert(error._tag === 'AssetError');
      assert.strictEqual(error.reason.message, 'fetch failed');
      assert.strictEqual(error.cause, refused);
      assert.include(error.pipe(Cause.fail, Cause.pretty), 'bad port');
    }),
  );
});

describe('image elements', () => {
  it.effect('die without a source or with children, in a text too', () =>
    Effect.gen(function* () {
      yield* dies(
        render((h) => h.document.children(h.page.children(h.image as never))),
        'An image needs a src',
      );
      yield* dies(
        render((h) =>
          h.document.children(
            h.page.children(View.withContent(h.image.props({ src: url('rgb8.png') }), [h.view])),
          ),
        ),
        'An image holds no children',
      );
      yield* dies(
        render((h) => h.document.children(h.page.children(h.text.children(h.image as never)))),
        'An image needs a src',
      );
    }),
  );
});

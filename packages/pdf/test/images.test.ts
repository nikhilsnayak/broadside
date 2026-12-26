import { readdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as View from 'effect/ui/View';

import { AssetsLayer, imageUrl, img, readFixture } from './utils/assets.ts';
import { pngChunk, pngFile } from './utils/png.ts';
import {
  dies,
  drawsTheSame,
  fixed,
  largePage,
  latin1,
  matchesFixture,
  render,
  renderImage,
} from './utils/render.ts';

const pngs = readdirSync(new URL('./fixtures/images/', import.meta.url))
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

function row(h: Pdf.H<never>) {
  return h.view.style({ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' });
}

describe("react-pdf 4.9.2's images", () => {
  it.effect('every PNG color type, bit depth, transparency and interlacing', () =>
    matchesFixture('image-png', (h) =>
      h.document
        .props(fixed)
        .children(
          largePage(h).children(
            row(h).children(pngs.map((name) => img(h, name, { width: 35, margin: 2 }))),
          ),
        ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('JPEG color spaces and EXIF orientations', () =>
    matchesFixture('image-jpeg', (h) =>
      h.document
        .props(fixed)
        .children(
          largePage(h).children(
            row(h).children(jpegs.map((name) => img(h, name, { width: 40, margin: 2 }))),
          ),
        ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('object fit and position, clipping, opacity, debug and measured sizes', () =>
    matchesFixture('image-fit', (h) =>
      h.document.props(fixed).children(
        largePage(h).children(
          row(h).children(fits.map((objectFit) => img(h, 'rgb.jpg', { ...box, objectFit }))),
          row(h).children(
            fits.map((objectFit) =>
              img(h, 'orientation6.jpg', {
                ...box,
                height: 20,
                objectFit,
                objectPosition: 'left top',
              }),
            ),
          ),
          row(h).children(
            img(h, 'rgb8.png', { ...box, objectFit: 'contain', objectPosition: '10 20' }),
            img(h, 'rgb8.png', { ...box, objectFit: 'cover', objectPosition: '25% 75%' }),
            img(h, 'rgb8.png', {
              ...box,
              objectFit: 'none',
              objectPositionX: 'right',
              objectPositionY: 5,
            }),
            img(h, 'rgb8.png', { ...box, objectPosition: 'bottom' }),
          ),
          row(h).children(
            img(h, 'rgba8.png', { ...box, borderRadius: 12 }),
            h.image.props({ src: imageUrl('rgba8.png'), debug: true, id: 'pic' }).style({
              ...box,
              padding: 5,
              borderWidth: 2,
              borderColor: 'red',
              opacity: 0.5,
            }),
            img(h, 'rgb8.png', { height: 30, margin: 4 }),
            h.view.style({ opacity: 0.4 }).children(img(h, 'rgb8.png', { width: 30 })),
            img(h, 'rgb.jpg', { margin: 4 }),
          ),
          h.view
            .style({ flexDirection: 'row', height: 30 })
            .children(img(h, 'rgb8.png'), img(h, 'orientation6.jpg')),
        ),
      ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('shared URLs, repeated bytes, data URLs, image sets and requests', () =>
    matchesFixture('image-sources', (h) => {
      const small = (props: Pdf.ImageProps, style: Pdf.Style = {}) =>
        h.image.props(props).style({ width: 30, margin: 2, ...style });
      const srcSet = [
        { src: imageUrl('gray1.png'), width: 100 },
        { src: imageUrl('palette4.png'), width: 300 },
      ] as const;
      return h.document.props(fixed).children(
        h.page
          .props({ size: [400, 300] })
          .style({ padding: 20 })
          .children(
            row(h).children(
              small({ src: imageUrl('rgb8.png') }),
              small({ src: imageUrl('rgb8.png') }, { width: 40 }),
              small({ src: readFixture('images/rgba8.png') }),
              small({ src: readFixture('images/rgba8.png') }),
              small({
                src: `data:image/png;base64,${Buffer.from(readFixture('images/gray8.png')).toString('base64')}`,
              }),
              small({ src: { srcSet, sizes: '(max-width: 200px) 50px, 400px' } }),
              small({ src: { srcSet, sizes: 80 } }),
              small({ src: { srcSet } }),
              small({
                src: {
                  uri: imageUrl('gray-alpha.png'),
                  method: 'POST',
                  headers: { 'x-test': '1' },
                  body: 'x',
                },
              }),
              small({ src: imageUrl('rgb.jpg') }),
            ),
          ),
        h.page
          .props({ size: [400, 300] })
          .style({ padding: 20 })
          .children(
            row(h).children(
              small({ src: imageUrl('rgb8.png') }),
              small({ src: imageUrl('gray.jpg') }, { opacity: 0.3 }),
            ),
          ),
      );
    }).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('EXIF after other segments, and images inside links', () =>
    matchesFixture('image-exif', (h) =>
      h.document.props(fixed).children(
        largePage(h).children(
          row(h).children(
            img(h, 'exif-late.jpg', { width: 40, margin: 2 }),
            img(h, 'exif-late.jpg', { height: 30, margin: 2 }),
            h.link
              .props({ src: 'https://example.com/pic' })
              .children(img(h, 'rgb8.png', { width: 30, margin: 2 })),
            h.link
              .props({ src: 'https://example.com/pic' })
              .style({ padding: 3 })
              .children(img(h, 'orientation6.jpg', { width: 30 })),
          ),
          h.view.style({ flexDirection: 'row', height: 40 }).children(img(h, 'exif-late.jpg')),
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
          .children(img(h, 'rgb8.png', { width: 160, marginTop: '10%', marginBottom: '5%' })),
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
            largePage(h).children(
              row(h).children(
                ['palette-alpha.png', 'rgba8.png', 'rgb.jpg'].map((name) =>
                  img(h, name, { width: 40 }),
                ),
              ),
            ),
          ),
      { compress: true },
    ).pipe(Effect.provide(AssetsLayer)),
  );
});

describe('image sets', () => {
  it.effect('pick a candidate for the width their sizes give on the page', () =>
    Effect.gen(function* () {
      const srcSet = [
        { src: imageUrl('gray1.png'), width: 100 },
        { src: imageUrl('rgb8.png'), width: 200 },
        { src: imageUrl('palette4.png'), width: 300 },
      ] as const;
      const drawn = (src: Pdf.ImageProps['src']) =>
        render((h) => h.document.children(largePage(h).children(h.image.props({ src })))).pipe(
          Effect.provide(AssetsLayer),
        );
      for (const [sizes, picked] of [
        ['(min-width: 400px) 100px, 300px', 'gray1.png'],
        ['(min-width: 401px) 100px, 300px', 'palette4.png'],
        ['(min-width: 500px) 100px, (max-width: 450pt) 50vw', 'rgb8.png'],
        ['50%', 'rgb8.png'],
        ['1in', 'gray1.png'],
        [1000, 'palette4.png'],
      ] as const) {
        yield* drawsTheSame(drawn({ srcSet, sizes }), drawn(imageUrl(picked)));
      }
    }),
  );
});

describe('EXIF orientation', () => {
  it.effect('is read in either byte order', () =>
    Effect.gen(function* () {
      const bigEndianExif = '4d4d002a00000008000101120003000000010006';
      const littleEndianExif = '49492a0008000000010012010300010000000600';
      const bigEndian = readFixture('images/orientation6.jpg');
      const hex = Buffer.from(bigEndian).toString('hex');
      assert.include(hex, bigEndianExif);
      const littleEndian = Uint8Array.from(
        Buffer.from(hex.replace(bigEndianExif, littleEndianExif), 'hex'),
      );
      const expected = yield* renderImage(bigEndian);
      const actual = yield* renderImage(littleEndian);
      assert.strictEqual(
        actual.replace(latin1(littleEndian), ''),
        expected.replace(latin1(bigEndian), ''),
      );
    }),
  );
});

describe('image elements', () => {
  it.effect('draws a truecolor PNG with a suggested palette in RGB', () =>
    Effect.gen(function* () {
      const pdf = yield* renderImage(readFixture('edge/rgb-palette.png'));
      assert.include(pdf, '/ColorSpace /DeviceRGB');
      assert.notInclude(pdf, '/Indexed');
    }),
  );

  it.effect('die without a source or with children, in a text too', () =>
    Effect.gen(function* () {
      yield* dies(
        render((h) => h.document.children(h.page.children(h.image as never))),
        'An image needs a src',
      );
      yield* dies(
        render((h) =>
          h.document.children(h.page.children(View.withContent(img(h, 'rgb8.png'), [h.view]))),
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

describe('transparent PNG colors', () => {
  it.effect('use only the low bits below 16 bits', () =>
    Effect.gen(function* () {
      const header = [0, 0, 0, 1, 0, 0, 0, 1, 8, 0, 0, 0, 0];
      const pdf = yield* renderImage(pngFile(header, [pngChunk('tRNS', [1, 7])], [0, 0]));
      assert.include(pdf, '/Mask [7 7]');
    }),
  );

  it.effect.each([
    { name: 'gray', colorType: 0, key: [18, 52], others: [18, 53, 17, 52] },
    {
      name: 'RGB',
      colorType: 2,
      key: [1, 0, 2, 0, 3, 1],
      others: [1, 0, 2, 0, 3, 2, 1, 0, 2, 1, 3, 1],
    },
  ])('hide only exact matches in a 16-bit $name image', ({ colorType, key, others }) =>
    Effect.gen(function* () {
      const header = [0, 0, 0, 3, 0, 0, 0, 1, 16, colorType, 0, 0, 0];
      const png = pngFile(header, [pngChunk('tRNS', key)], [0, ...key, ...others]);
      const pdf = yield* renderImage(png);
      assert.include(pdf, latin1(deflateSync(Uint8Array.from([0, 255, 255]))));
      assert.include(pdf, '/SMask');
      assert.notInclude(pdf, '/Mask [');
    }),
  );

  it.effect('leave the palette colors past the transparency chunk opaque', () =>
    Effect.gen(function* () {
      const header = [0, 0, 0, 2, 0, 0, 0, 1, 8, 3, 0, 0, 0];
      const chunks = [pngChunk('PLTE', new Uint8Array(768)), pngChunk('tRNS', [0])];
      const pdf = yield* renderImage(pngFile(header, chunks, [0, 0, 255]));
      assert.include(pdf, latin1(deflateSync(Uint8Array.from([0, 255]))));
    }),
  );
});

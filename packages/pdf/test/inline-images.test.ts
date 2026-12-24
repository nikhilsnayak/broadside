import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { AssetsLayer, img, MissingAssetsLayer } from './utils/assets.ts';
import {
  drawsTheSame,
  fixed,
  matchesFixture,
  render,
  smallPage,
  type Template,
} from './utils/render.ts';

describe("react-pdf 4.9.2's images inside text", () => {
  it.effect('sit on the baseline, sized by their style or the font size', () =>
    matchesFixture('inline-images', (h) =>
      h.document
        .props(fixed)
        .children(
          smallPage(h).children(
            h.text.children('before ', img(h, 'rgb8.png', { width: 20, height: 15 }), ' after'),
            h.text.children('default ', img(h, 'rgb8.png'), ' size'),
            h.text
              .style({ fontSize: 14 })
              .children(
                'Lorem ipsum dolor sit amet ',
                img(h, 'gray8.png', { width: 30, height: 30 }),
                ' consectetur adipiscing elit sed do ',
                img(h, 'rgb8.png', { width: 12, height: 8 }),
                ' eiusmod tempor incididunt ut labore',
              ),
            h.text.children(
              h.link
                .props({ src: 'https://example.com' })
                .children('link ', img(h, 'rgb8.png', { width: 10, height: 10 })),
              ' tail',
            ),
            h.text
              .style({ color: 'red', textAlign: 'center' })
              .children(img(h, 'rgb8.png', { width: 40, height: 20 })),
          ),
        ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('share images with blocks, turn with EXIF, justify and align', () =>
    matchesFixture('inline-mixed', (h) =>
      h.document
        .props(fixed)
        .children(
          smallPage(h).children(
            img(h, 'rgb8.png', { width: 30 }),
            h.text
              .style({ lineHeight: 1.5 })
              .children(
                'tall ',
                img(h, 'orientation6.jpg', { width: 24, height: 24 }),
                ' and ',
                img(h, 'orientation3.jpg', { width: 16, height: 12 }),
                ' and ',
                img(h, 'rgb8.png', { width: 8, height: 8 }),
                ' wrapped across the line ',
                img(h, 'gray8.png', { height: 30 }),
                ' end',
              ),
            h.text
              .style({ textAlign: 'justify', fontSize: 12 })
              .children(
                'Justified text with an ',
                img(h, 'rgb8.png', { width: 14, height: 14 }),
                ' icon in the middle of a long sentence that wraps ',
                img(h, 'rgba8.png', { width: 18, height: 9 }),
              ),
            h.text.children(
              'super',
              h.text
                .style({ verticalAlign: 'super' })
                .children(img(h, 'rgb8.png', { width: 6, height: 6 })),
              ' in ',
              h.text
                .style({ backgroundColor: 'yellow' })
                .children('a ', img(h, 'rgb8.png', { width: 10, height: 10 }), ' span'),
            ),
          ),
        ),
    ).pipe(Effect.provide(AssetsLayer)),
  );
});

describe("react-pdf 4.9.2's images inside text across pages", () => {
  it.effect('embed once in fixed and split texts', () =>
    matchesFixture('inline-pages', (h) =>
      h.document
        .props(fixed)
        .children(
          smallPage(h).children(
            h.text
              .props({ fixed: true })
              .children('Header ', img(h, 'rgb8.png', { width: 12, height: 8 })),
            h.text
              .style({ lineHeight: 1.4 })
              .children(
                `${Array.from({ length: 14 }, (_, i) => `word ${i} `).join('')}one `,
                img(h, 'gray8.png', { width: 14, height: 14 }),
                ` ${Array.from({ length: 90 }, (_, i) => `next ${i}`).join(' ')} two `,
                img(h, 'rgb8.png', { width: 10, height: 10 }),
                ' end',
              ),
          ),
        ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('turn with every EXIF orientation', () =>
    matchesFixture('inline-orientations', (h) =>
      h.document
        .props(fixed)
        .children(
          smallPage(h).children(
            h.text.children(
              ...['2', '4', '5', '7', '8'].flatMap((n, i) => [
                `${i === 0 ? '' : ' '}o${n} `,
                img(h, `orientation${n}.jpg`, { width: 20, height: 14 }),
              ]),
            ),
          ),
        ),
    ).pipe(Effect.provide(AssetsLayer)),
  );
});

describe('images inside text', () => {
  it.effect('fail the render when they fail to load, as a block image does', () =>
    Effect.gen(function* () {
      const error = yield* render((h) =>
        h.document.children(smallPage(h).children(h.text.children('x ', img(h, 'missing.png')))),
      ).pipe(Effect.provide(MissingAssetsLayer), Effect.flip);
      assert.strictEqual(error._tag, 'AssetError');
    }),
  );

  it.effect('draw from render output as from children', () =>
    Effect.gen(function* () {
      const rendered = yield* render((h) =>
        h.document.children(
          smallPage(h).children(
            h.text.props({
              render: () => ['icon ', img(h, 'rgb8.png', { width: 10, height: 10 })],
            }),
          ),
        ),
      );
      const plain = yield* render((h) =>
        h.document.children(
          smallPage(h).children(
            h.text.children('icon ', img(h, 'rgb8.png', { width: 10, height: 10 })),
          ),
        ),
      );
      assert.strictEqual(rendered, plain);
    }).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('take the font size for a width or height unset, 0 or a percentage', () =>
    Effect.gen(function* () {
      const pdfs = yield* Effect.forEach(
        [{}, { width: 0, height: 0 }, { width: '50%', height: '50%' }] as const,
        (style) =>
          render((h) =>
            h.document.children(
              smallPage(h).children(h.text.children('a ', img(h, 'rgb8.png', style))),
            ),
          ),
        { concurrency: 1 },
      );
      assert.strictEqual(pdfs[1], pdfs[0]);
      assert.strictEqual(pdfs[2], pdfs[0]);
    }).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('add a bookmark going to their text', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          smallPage(h).children(
            h.view.style({ height: 50 }),
            h.text.children('see ', img(h, 'rgb8.png').props({ bookmark: { title: 'Icon' } })),
          ),
        ),
      );
      assert.match(pdf, /\/Dest \[\d+ 0 R \/XYZ 20 230 0\]\n\/Parent \d+ 0 R\n\/Title \(Icon\)/u);
    }).pipe(Effect.provide(AssetsLayer)),
  );
});

describe('images inside text with missingCharacter', () => {
  it.effect('are drawn, in static and dynamic texts', () => {
    const view: Template = (h) =>
      h.document.children(
        smallPage(h).children(
          h.text.children('before ', img(h, 'rgb8.png'), ' after'),
          h.text.props({ render: () => h.text.children(img(h, 'rgb8.png'), ' after') }),
        ),
      );
    return drawsTheSame(
      render(view, { compress: false, missingCharacter: '?' }),
      render(view),
    ).pipe(Effect.provide(AssetsLayer));
  });
});

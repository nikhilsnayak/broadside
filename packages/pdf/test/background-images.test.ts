import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { AssetsLayer, imageUrl, img, MissingAssetsLayer } from './utils/assets.ts';
import { dies, fixed, matchesFixture, render, smallPage } from './utils/render.ts';

function bg(h: Pdf.H<never>, name: string, style: Pdf.Style = {}) {
  return h.imageBackground.props({ src: imageUrl(name) }).style(style);
}

describe("react-pdf 4.9.2's image backgrounds", () => {
  it.effect('fill the content box over the background and borders, fitted and clipped', () =>
    matchesFixture('background-images', (h) =>
      h.document.props(fixed).children(
        smallPage(h).children(
          bg(h, 'rgb8.png', {
            height: 60,
            padding: 10,
            borderWidth: 2,
            borderColor: 'blue',
            backgroundColor: 'yellow',
          }).children(h.text.children('over the image')),
          h.view.style({ flexDirection: 'row', marginTop: 6 }).children(
            bg(h, 'rgb8.png', {
              width: 80,
              height: 40,
              objectFit: 'contain',
              borderRadius: 8,
              backgroundColor: 'gray',
            }),
            bg(h, 'orientation6.jpg', {
              width: 60,
              height: 40,
              objectFit: 'cover',
              objectPositionX: 'left',
              opacity: 0.5,
              borderTopLeftRadius: 12,
            }),
          ),
          bg(h, 'gray8.png', { marginTop: 6, padding: '5%' }).children(
            h.text.children('sized by its text'),
            img(h, 'rgb8.png', { width: 20 }),
          ),
          bg(h, 'rgba8.png', { marginTop: 6, height: 30, objectFit: 'none', objectPositionY: 0 }),
        ),
      ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('draw the whole image in each page piece', () =>
    matchesFixture('background-pages', (h) =>
      h.document.props(fixed).children(
        smallPage(h).children(
          bg(h, 'rgb8.png', { padding: 5, borderWidth: 1 }).children(
            ...Array.from({ length: 30 }, (_, i) => h.text.children(`line ${i}`)),
          ),
          bg(h, 'gray8.png', {
            height: 40,
            position: 'absolute',
            bottom: 0,
            left: 20,
            right: 20,
          }).children(h.text.props({ fixed: true }).children('footer')),
        ),
      ),
    ).pipe(Effect.provide(AssetsLayer)),
  );
});

describe('image backgrounds', () => {
  it.effect('fail the render when their image fails to load', () =>
    Effect.gen(function* () {
      const error = yield* render((h) =>
        h.document.children(
          smallPage(h).children(bg(h, 'missing.png').children(h.text.children('x'))),
        ),
      ).pipe(Effect.provide(MissingAssetsLayer), Effect.flip);
      assert.strictEqual(error._tag, 'AssetError');
    }),
  );

  it.effect("die without a src, or holding what a view can't", () =>
    Effect.gen(function* () {
      yield* dies(
        render((h) => h.document.children(smallPage(h).children(h.imageBackground as never))),
        'An imageBackground needs a src',
      );
      yield* dies(
        render((h) =>
          h.document.children(smallPage(h).children(bg(h, 'rgb8.png').children(h.page))),
        ),
        'An imageBackground holds view, text, link, image and imageBackground elements, not page',
      );
    }).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('draw from render output as from children', () =>
    Effect.gen(function* () {
      const rendered = yield* render((h) =>
        h.document.children(
          smallPage(h).children(
            bg(h, 'rgb8.png', { height: 40 }).props({
              render: ({ pageNumber }) => [h.text.children(`page ${pageNumber}`)],
            }),
          ),
        ),
      );
      const plain = yield* render((h) =>
        h.document.children(
          smallPage(h).children(
            bg(h, 'rgb8.png', { height: 40 }).children(h.text.children('page 1')),
          ),
        ),
      );
      assert.strictEqual(rendered, plain);
    }).pipe(Effect.provide(AssetsLayer)),
  );
});

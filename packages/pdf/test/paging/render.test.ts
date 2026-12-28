import { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawnIn, rowStyle, words } from '../utils/drawn.ts';
import { loremTimes } from '../utils/lorem.ts';
import { mediaBoxes, pageCount } from '../utils/read.ts';
import {
  dies,
  drawsTheSame,
  fixed,
  render,
  renderInSmallPage,
  smallPage,
} from '../utils/render.ts';

describe('render output across pages', () => {
  it.effect('grows a page without a height to fit render output', () =>
    Effect.gen(function* () {
      const tallPage = (view: (h: Pdf.H<never>) => Pdf.NoTextInput<never>) =>
        render((h) =>
          h.document.children(
            h.page
              .props({ size: [200] })
              .children(h.view.style({ height: 20 }), view(h), h.text.children('after')),
          ),
        );
      const block = (h: Pdf.H<never>) =>
        h.view.style({ height: 300 }).children(h.text.children('Page 1'));
      const drawn = yield* tallPage((h) => h.view.props({ render: () => block(h) }));
      const written = yield* tallPage((h) => h.view.children(block(h)));
      assert.strictEqual(drawn, written);
      assert.deepStrictEqual(mediaBoxes(drawn), ['0 0 200 339.799988']);
    }),
  );

  it.effect('fits a page without a height to the final render output', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          h.page.props({ size: [200] }).children(
            h.view.props({
              render: ({ _tag }) => h.view.style({ height: _tag === 'Final' ? 300 : 20 }),
            }),
          ),
        ),
      );
      assert.deepStrictEqual(mediaBoxes(pdf), ['0 0 200 300']);
    }),
  );

  it.effect('splits render output that only fits without its neighbors, or not at all', () =>
    Effect.gen(function* () {
      const long = loremTimes(8);
      const boxes = (h: Pdf.H<never>) =>
        Array.from({ length: 14 }, () => h.view.style({ height: 20, borderWidth: 1 }));
      const pageOf = (
        text: (h: Pdf.H<never>) => Pdf.NoTextInput<never>,
        view: (h: Pdf.H<never>) => Pdf.NoTextInput<never>,
      ) =>
        render((h) =>
          h.document
            .props(fixed)
            .children(
              smallPage(h).children(h.text.children('Title'), text(h), h.text.children('after')),
              smallPage(h).children(view(h)),
            ),
        );
      const pdf = yield* pageOf(
        (h) => h.text.props({ render: () => long }),
        (h) => h.view.props({ render: () => boxes(h) }),
      );
      const written = yield* pageOf(
        (h) => h.text.children(long),
        (h) => h.view.children(...boxes(h)),
      );
      assert.strictEqual(pdf, written);
      assert.strictEqual(pageCount(pdf), 4);
    }),
  );

  it.effect('makes room for a fixed header from render', () =>
    Effect.gen(function* () {
      const long = loremTimes(2);
      const pageOf = (header: (h: Pdf.H<never>) => Pdf.NoTextInput<never>) =>
        render((h) =>
          h.document
            .props(fixed)
            .children(
              smallPage(h).children(
                header(h),
                ...Array.from({ length: 4 }, () => h.text.children(loremTimes(1))),
              ),
            ),
        );
      const pdf = yield* pageOf((h) => h.text.props({ fixed: true, render: () => long }));
      const written = yield* pageOf((h) => h.text.props({ fixed: true }).children(long));
      assert.strictEqual(pdf, written);
      assert.strictEqual(pageCount(pdf), 2);
    }),
  );

  it.effect('makes room for render output around a float', () =>
    Effect.gen(function* () {
      const long = loremTimes(4);
      const beside = (h: Pdf.H<never>) => [
        h.view.style({ float: 'left', width: 60, height: 150 }),
        h.text.children(long),
      ];
      const outputs: ReadonlyArray<(h: Pdf.H<never>) => Pdf.NoTextInput<never>> = [
        (h) => h.view.props({ render: () => beside(h) }),
        (h) =>
          h.view.children(
            h.view.style({ float: 'left', width: 60, height: 150 }),
            h.text.props({ render: () => long }),
          ),
      ];
      const pages: ReadonlyArray<Pdf.PageProps> = [
        { size: [200] },
        { size: [200, 500] },
        { size: [200, 500], wrap: false },
      ];
      for (const props of pages) {
        const pageOf = (view: (h: Pdf.H<never>) => Pdf.NoTextInput<never>) =>
          render((h) =>
            h.document.props(fixed).children(
              h.page
                .props(props)
                .style({ fontSize: 10 })
                .children(view(h), h.view.style({ height: 40, backgroundColor: 'red' })),
            ),
          );
        for (const output of outputs) {
          yield* drawsTheSame(
            pageOf(output),
            pageOf((h) => h.view.children(...beside(h))),
          );
        }
      }
    }),
  );

  it.effect('draws a render inside render output', () =>
    Effect.gen(function* () {
      const nested = yield* renderInSmallPage((h) =>
        h.view.props({
          render: () =>
            h.view.props({
              render: ({ pageNumber }) => h.text.children(`inner ${pageNumber}`),
            }),
        }),
      );
      const plain = yield* renderInSmallPage((h) =>
        h.view.children(h.view.children(h.text.children('inner 1'))),
      );
      assert.strictEqual(nested, plain);
    }),
  );

  it.effect('fails with RenderError when render output fails', () =>
    Effect.gen(function* () {
      const Broken = Pdf.template({ name: 'Broken' }).make({
        view: () => {
          throw new Error('boom');
        },
      });
      const error = yield* renderInSmallPage((h) =>
        h.view.props({ render: () => Broken(h, {}) }),
      ).pipe(Effect.flip);
      assert(error._tag === 'RenderError');
      assert.match(error.message, /^\/Render\/Broken\[\] failed in view: Error: boom/u);
    }),
  );

  it.effect('die on props a fixed element ignores, render with children, or a nested render', () =>
    Effect.gen(function* () {
      const ignored: ReadonlyArray<readonly [string, Pdf.ViewProps]> = [
        ['break', { fixed: true, break: true }],
        ['wrap', { fixed: true, wrap: false }],
        ['minPresenceAhead', { fixed: true, minPresenceAhead: 10 }],
      ];
      for (const [key, props] of ignored) {
        yield* dies(
          renderInSmallPage((h) => h.view.props(props)),
          `A fixed view can't set ${key}`,
        );
      }
      yield* dies(
        renderInSmallPage((h) => h.text.props({ render: () => 'x' }).children('y')),
        'A text with render holds no children',
      );
      yield* dies(
        renderInSmallPage((h) => h.text.children(h.text.props({ render: () => 'x' }))),
        "A nested text can't have render",
      );
    }),
  );

  it.effect("die when render throws or returns what its element can't hold", () =>
    Effect.gen(function* () {
      yield* dies(
        renderInSmallPage((h) =>
          h.text.props({
            render: () => {
              throw new Error('boom');
            },
          }),
        ),
        'boom',
      );
      yield* dies(
        renderInSmallPage((h) => h.view.props({ render: () => h.page })),
        'A view holds view, text, link, image and imageBackground elements, not page',
      );
    }),
  );

  it.effect('gives page numbers in a row the width their last text needs', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style(rowStyle).children(
          h.text.props({
            render: (page) =>
              page._tag === 'Final' ? `Page ${page.pageNumber} of ${page.totalPages}` : 'Page',
          }),
        ),
      ]);
      assert.deepStrictEqual(text, [[20, 29]]);
    }),
  );

  it.effect('keeps a page number in a cut row on one line', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style(rowStyle).children(
          h.text.props({
            render: (page) =>
              page._tag === 'Splitting'
                ? 'Page'
                : `Page ${String(page.pageNumber)} of ${String(page.totalPages)}`,
          }),
          h.view.style({ width: 60 }).children(h.text.children(words(60))),
        ),
      ]);
      assert.strictEqual(text.filter(([left]) => left === 20).length, 1);
    }),
  );

  it.effect('keeps the spacing of a row that render fills on the next page', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [240, 200] }, (h) => [
        h.view.style({ height: 120 }),
        h.view.style({ flexDirection: 'row' }).children(
          h.view.style({ width: 160 }).children(
            h.text.children(words(36)),
            h.view
              .style({ flexDirection: 'row', justifyContent: 'flex-end', columnGap: 20 })
              .props({
                render: () => [
                  h.view.style({ width: 40 }).children(h.text.children('word')),
                  h.view.style({ width: 40 }).children(h.text.children('word')),
                ],
              }),
          ),
        ),
      ]);
      assert.deepStrictEqual(
        textByPage[1]?.slice(-2).map(([x]) => x),
        [80, 140],
      );
    }),
  );

  it.effect('finishes when render returns a break on a page that is a row', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn(
        { size: [240, 200] },
        (h) => [
          h.text.children('word'),
          h.view.style({ height: 474 }).props({
            render: () => [h.text.props({ break: true }).children('word')],
          }),
        ],
        { flexDirection: 'row' },
      );
      const [first, ...rest] = textByPage;
      assert.deepStrictEqual(first, [
        [20, 29],
        [42, 29],
      ]);
      assert.deepStrictEqual(rest, [[[42, 29]], [[42, 29]]]);
    }),
  );

  it.effect('finishes when what render returns never gets shorter', () =>
    Effect.gen(function* () {
      const { pages } = yield* drawnIn(
        { size: [240, 200] },
        (h) => [
          h.view.style({ width: '42%' }).props({
            render: () => [
              h.text.props({ break: true }).children('word'),
              h.text.style({ maxWidth: '50%', aspectRatio: 0.5 }).children('word'),
            ],
          }),
        ],
        { flexDirection: 'row' },
      );
      assert.isAtMost(pages, 5);
    }),
  );
});

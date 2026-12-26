import { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Logger from 'effect/Logger';

import { AssetsLayer, img } from './utils/assets.ts';
import { loremTimes } from './utils/lorem.ts';
import { filledBoxes, mediaBoxes, pageCount } from './utils/read.ts';
import {
  dies,
  drawsTheSame,
  fixed,
  matchesFixture,
  render,
  renderInSmallPage,
  smallPage,
} from './utils/render.ts';

function shown(page: Pdf.PageNumbers) {
  return page._tag === 'Final'
    ? `${page.pageNumber} / ${page.totalPages}`
    : `${page.pageNumber} / undefined`;
}

describe("react-pdf 4.9.2's page breaking", () => {
  it.effect('splits a text across pages', () =>
    matchesFixture('paging-text', (h) =>
      h.document.props(fixed).children(smallPage(h).children(h.text.children(loremTimes(8)))),
    ),
  );

  it.effect('keeps the padding of split pieces from before the split', () =>
    matchesFixture('paging-padding', (h) =>
      h.document.props(fixed).children(
        smallPage(h).children(
          h.text
            .style({ paddingTop: 12, paddingBottom: 8, marginBottom: 6, backgroundColor: 'yellow' })
            .children(loremTimes(4)),
          h.view
            .props({ debug: true })
            .style({ padding: 10, margin: 4, borderWidth: 1 })
            .children(...Array.from({ length: 12 }, (_, i) => h.text.children(`row ${i}`))),
        ),
      ),
    ),
  );

  it.effect('keeps the margins of split pieces from before the split', () =>
    matchesFixture('paging-margins', (h) =>
      h.document.props(fixed).children(
        smallPage(h).children(
          h.text
            .style({
              marginTop: 10,
              marginBottom: 14,
              paddingTop: 12,
              paddingBottom: 8,
              backgroundColor: 'yellow',
            })
            .children(loremTimes(3)),
          h.view
            .props({ debug: true })
            .style({ marginTop: 8, marginBottom: 9, marginLeft: 5, padding: 10, borderWidth: 1 })
            .children(...Array.from({ length: 50 }, (_, i) => h.text.children(`row ${i}`))),
          h.text.children('after'),
        ),
      ),
    ),
  );

  it.effect('splits views, dropping their edges where they break', () =>
    matchesFixture('paging-views', (h) =>
      h.document.props(fixed).children(
        smallPage(h).children(
          h.view.style({ height: 120, backgroundColor: '#ddd' }),
          h.view
            .style({
              padding: 8,
              borderWidth: 3,
              borderColor: 'red',
              borderRadius: 10,
              backgroundColor: '#eef',
              marginBottom: 6,
            })
            .children(
              h.text.children(loremTimes(2)),
              h.view.style({ height: 40, backgroundColor: 'green', margin: 4 }),
              h.text.children(loremTimes(2)),
            ),
          h.view
            .style({ height: 200, borderWidth: 2, borderColor: 'blue' })
            .children(h.view.style({ height: 50, backgroundColor: 'orange' })),
        ),
      ),
    ),
  );

  it.effect('repeats fixed elements and renders page numbers', () =>
    matchesFixture('paging-fixed', (h) =>
      h.document
        .props(fixed)
        .children(
          smallPage(h).children(
            h.text.props({ fixed: true }).style({ color: 'grey' }).children('Header'),
            h.text
              .props({ fixed: true, render: shown })
              .style({ position: 'absolute', bottom: 8, right: 20 }),
            h.view
              .props({ fixed: true, render: ({ pageNumber }) => h.text.children(`p${pageNumber}`) })
              .style({ position: 'absolute', top: 4, left: 4 }),
            h.text.children(loremTimes(10)),
          ),
        ),
    ),
  );

  it.effect('break, wrap, minPresenceAhead, images, orphans and widows', () =>
    matchesFixture('paging-rules', (h) =>
      h.document
        .props(fixed)
        .children(
          smallPage(h).children(
            h.text.children('first'),
            h.view.props({ break: true }).style({ height: 30, backgroundColor: 'red' }),
            h.view.style({ height: 170 }),
            h.view.props({ wrap: false }).style({ height: 60, backgroundColor: 'blue' }),
            h.view.style({ height: 120 }),
            h.text.props({ minPresenceAhead: 40 }).style({ fontSize: 14 }).children('Heading'),
            h.view.style({ height: 60, backgroundColor: 'green' }),
            h.view.style({ height: 150 }),
            img(h, 'rgb8.png', { width: 120 }),
            h.text.props({ orphans: 3, widows: 4 }).children(loremTimes(4)),
          ),
        ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('counts pages within each page element', () =>
    matchesFixture('paging-subpages', (h) =>
      h.document.props(fixed).children(
        smallPage(h).children(
          h.text.props({
            fixed: true,
            render: (p) =>
              p._tag === 'Final'
                ? `${p.pageNumber}/${p.totalPages} ${p.subPageNumber}/${p.subPageTotalPages}`
                : `${p.pageNumber}/undefined undefined/undefined`,
          }),
          h.text.children(loremTimes(6)),
        ),
        smallPage(h)
          .props({ size: [200, 200] })
          .children(
            h.text.props({
              fixed: true,
              render: (p) =>
                p._tag === 'Final'
                  ? `${p.subPageNumber} of ${p.subPageTotalPages}`
                  : 'undefined of undefined',
            }),
            h.text.children(loremTimes(4)),
          ),
      ),
    ),
  );

  it.effect('moves elements that break, keep whole or need presence ahead', () =>
    matchesFixture('paging-moves', (h) =>
      h.document.props(fixed).children(
        smallPage(h).children(
          h.view.props({ break: true }).style({ height: 30, backgroundColor: 'red' }),
          h.text.children('after'),
        ),
        smallPage(h).children(
          h.text.props({ fixed: true }).children('Header'),
          h.view
            .props({ wrap: false })
            .style({ height: 250, backgroundColor: 'blue' })
            .children(h.view.style({ height: 100, backgroundColor: 'red' })),
          h.text.children('after'),
        ),
        smallPage(h).children(
          h.view.style({ height: 230 }),
          h.text.props({ minPresenceAhead: 100 }).children('Last'),
        ),
      ),
    ),
  );

  it.effect('splits nested boxes, floats, radii, links and destinations', () =>
    matchesFixture('paging-splits', (h) =>
      h.document.props(fixed).children(
        smallPage(h).children(
          h.view
            .style({ height: 400, backgroundColor: '#ddd', padding: 5 })
            .children(
              h.view
                .style({ height: 350, backgroundColor: 'orange' })
                .children(h.text.children(loremTimes(2))),
            ),
        ),
        smallPage(h).children(
          h.view.children(
            h.text.style({ float: 'left', width: 80 }).children(loremTimes(2)),
            h.text.children(loremTimes(4)),
          ),
        ),
        smallPage(h).children(
          h.view.style({
            height: 500,
            borderRadius: '20%',
            backgroundColor: 'green',
            borderWidth: 2,
            borderColor: 'red',
          }),
        ),
        smallPage(h).children(
          h.link
            .props({ src: '#x' })
            .children(h.view.style({ height: 400, backgroundColor: 'yellow' })),
          h.view.props({ id: 'x' }).style({ height: 400, backgroundColor: 'red' }),
        ),
      ),
    ),
  );

  it.effect('renders flowing and growing render output', () =>
    matchesFixture('paging-render', (h) =>
      h.document.props(fixed).children(
        smallPage(h).children(
          h.text.children(loremTimes(4)),
          h.view.props({
            render: (p) =>
              h.text.children(
                `here ${p.pageNumber}/${p._tag === 'Final' ? p.totalPages : 'undefined'}`,
              ),
          }),
        ),
        smallPage(h).children(
          h.view.style({ height: 200 }),
          h.view.props({
            render: (p) =>
              h.view.style({ height: p._tag === 'Final' ? 100 : 10, backgroundColor: 'red' }),
          }),
          h.text.children('after'),
        ),
      ),
    ),
  );

  it.effect('overflows an element that never fits, and grows a page without a height', () =>
    matchesFixture('paging-overflow', (h) =>
      h.document.props(fixed).children(
        smallPage(h).children(
          h.view.style({ height: 100 }),
          h.view.props({ wrap: false }).style({ height: 400, backgroundColor: 'red' }),
          h.text.children('after'),
        ),
        h.page
          .props({ size: [200] })
          .style({ padding: 10 })
          .children(h.text.children(loremTimes(12))),
        smallPage(h).children(
          h.text.props({ id: 'dest' }).children(loremTimes(6)),
          h.link.props({ src: '#dest' }).children('back'),
        ),
      ),
    ),
  );
});

const withLogged = Effect.fnUntraced(function* <A, E, R>(effect: Effect.Effect<A, E, R>) {
  const logged: Array<unknown> = [];
  const logger = Logger.make(({ message }) => logged.push(message));
  const result = yield* effect.pipe(Effect.provide(Logger.layer([logger])));

  return { result, logged };
});

describe('page breaking', () => {
  it.effect('logs a warning for an element that never fits', () =>
    Effect.gen(function* () {
      const { logged } = yield* withLogged(
        renderInSmallPage((h) => h.view.props({ wrap: false }).style({ height: 400 })),
      );
      assert.deepStrictEqual(logged, [
        ["Node of type view can't wrap between pages and it's bigger than available page height"],
      ]);
    }),
  );

  it.effect('places content that would move to the next page forever', () =>
    Effect.gen(function* () {
      const lines = yield* renderInSmallPage((h) =>
        h.text.style({ lineHeight: 20 }).children(loremTimes(2)),
      );
      const margin = yield* render((h) =>
        h.document.children(
          smallPage(h).children(
            h.view.style({ marginTop: 400, height: 20 }),
            h.text.children('after'),
          ),
        ),
      );
      assert.strictEqual(pageCount(lines), 12);
      assert.strictEqual(pageCount(margin), 2);
    }),
  );

  it.effect('keeps the size of a page that never splits, and grows one without a height', () =>
    Effect.gen(function* () {
      const unwrapped = yield* render((h) =>
        h.document.children(
          smallPage(h)
            .props({ wrap: false })
            .children(h.text.children(loremTimes(8))),
        ),
      );
      const { result: grown, logged } = yield* render((h) =>
        h.document.children(
          h.page
            .props({ size: [200] })
            .children(
              img(h, 'rgb8.png', { width: 60 }),
              h.view.props({ wrap: false, break: true }).style({ height: 400 }),
              h.text.children('after'),
            ),
        ),
      ).pipe(Effect.provide(AssetsLayer), withLogged);
      assert.deepStrictEqual(mediaBoxes(unwrapped), ['0 0 200 300']);
      assert.strictEqual(pageCount(grown), 1);
      assert.deepStrictEqual(logged, []);
    }),
  );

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

  it.effect('makes room for text around a float on a page that never splits', () =>
    Effect.gen(function* () {
      const pageOf = (props: Pdf.PageProps) =>
        render((h) =>
          h.document.children(
            h.page
              .props(props)
              .children(
                h.view.style({ float: 'left', width: 60, height: 150 }),
                h.text.style({ fontSize: 10 }).children(loremTimes(4)),
                h.view.style({ height: 40, backgroundColor: 'red' }),
              ),
          ),
        );
      const split = yield* pageOf({ size: [200, 500] });
      const whole = yield* pageOf({ size: [200, 500], wrap: false });
      const grown = yield* pageOf({ size: [200] });
      assert.deepStrictEqual(filledBoxes(split), ['0 242 200 40']);
      assert.deepStrictEqual(filledBoxes(whole), filledBoxes(split));
      assert.deepStrictEqual(filledBoxes(grown), filledBoxes(split));
      assert.deepStrictEqual(mediaBoxes(grown), ['0 0 200 282']);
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

  it.effect('places elements that never fit whole, with a warning', () =>
    Effect.gen(function* () {
      const { result: pdfs, logged } = yield* Effect.forEach(
        [
          (h: Pdf.H<never>) => h.text.style({ height: 1000 }).children('x'),
          (h: Pdf.H<never>) => h.view.style({ minHeight: 1000 }),
        ],
        (element) =>
          render((h) =>
            h.document.children(smallPage(h).children(element(h), h.text.children('after'))),
          ),
        { concurrency: 1 },
      ).pipe(withLogged);
      assert.deepStrictEqual(pdfs.map(pageCount), [3, 2]);
      assert.deepStrictEqual(logged, [
        ["Node of type text can't wrap between pages and it's bigger than available page height"],
        ["Node of type view can't wrap between pages and it's bigger than available page height"],
      ]);
    }),
  );

  it.effect('repeats a fixed element that comes after the page break', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          smallPage(h).children(
            h.text.children('first'),
            h.text.props({ break: true }).children('second'),
            h.view.props({ fixed: true }).style({ height: 10, backgroundColor: 'red' }),
          ),
        ),
      );
      assert.strictEqual(filledBoxes(pdf).length, 2);
    }),
  );

  it.effect('asks for presence ahead only as far as the flowing content after it', () =>
    Effect.gen(function* () {
      const pagesWith = (after: Pdf.ViewProps) =>
        render((h) =>
          h.document.children(
            smallPage(h).children(
              h.view.style({ height: 200 }),
              h.view.props({ minPresenceAhead: 100 }).style({ height: 20 }),
              h.view.props(after).style({ height: 20 }),
            ),
          ),
        ).pipe(Effect.map(pageCount));
      const flowing = yield* pagesWith({});
      const repeated = yield* pagesWith({ fixed: true });
      assert.strictEqual(flowing, 1);
      assert.strictEqual(repeated, 2);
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
});

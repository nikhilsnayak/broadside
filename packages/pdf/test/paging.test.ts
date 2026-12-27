import { Pdf } from '@broadside/pdf';
import { List } from '@broadside/pdf/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Logger from 'effect/Logger';

import { AssetsLayer, img } from './utils/assets.ts';
import { drawnIn, words } from './utils/drawn.ts';
import { loremTimes } from './utils/lorem.ts';
import { filledBoxes, mediaBoxes, pageCount, textStarts } from './utils/read.ts';
import {
  dies,
  drawsTheSame,
  fixed,
  matchesFixture,
  render,
  renderInSmallPage,
  smallPage,
} from './utils/render.ts';

const red = { backgroundColor: 'red' };
const blue = { backgroundColor: 'blue' };
const rowStyle = { flexDirection: 'row' } as const;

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

  it.effect('splits nested boxes, radii, links and destinations', () =>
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
              h.view.style({ height: p._tag === 'Final' ? 40 : 10, backgroundColor: 'red' }),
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
      assert.strictEqual(pageCount(lines), 11);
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

  it.effect('makes room for a text that grows beside a float by as much as its border', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          h.page
            .props({ size: [200] })
            .style({ fontSize: 10, lineHeight: 1 })
            .children(
              h.view.style({ float: 'left', width: 100, height: 20 }),
              h.text.style({ borderWidth: 5 }).children('Lorem ipsum dolor sit amet'),
              h.view.style({ height: 40, backgroundColor: 'red' }),
            ),
        ),
      );
      assert.include(filledBoxes(pdf), '0 30 200 40');
    }),
  );

  it.effect('makes room for a text of automatic height beside a float', () =>
    Effect.gen(function* () {
      const boxBelow = (style: Pdf.Style) =>
        render((h) =>
          h.document.children(
            h.page
              .props({ size: [200] })
              .style({ fontSize: 10 })
              .children(
                h.view.style({ float: 'left', width: 60, height: 150 }),
                h.text.style(style).children(loremTimes(2)),
                h.view.style({ height: 40, backgroundColor: 'red' }),
              ),
          ),
        ).pipe(Effect.map(filledBoxes));
      const automatic = yield* boxBelow({ height: 'auto' });
      const unset = yield* boxBelow({});
      assert.deepStrictEqual(automatic, unset);
    }),
  );

  it.effect('keeps the width of a text it lays out again beside a float', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          h.page
            .props({ size: [200] })
            .style({ fontSize: 10, lineHeight: 1 })
            .children(
              h.view.style({ float: 'left', width: 60, height: 150 }),
              h.text
                .style({ alignSelf: 'flex-start' })
                .children('one two three four five six seven eight nine ten'),
              h.view.style({ height: 40, backgroundColor: 'red' }),
            ),
        ),
      );
      assert.deepStrictEqual(filledBoxes(pdf), ['0 20 200 40']);
    }),
  );

  it.effect('splits a page by the height of its text beside a float', () =>
    Effect.gen(function* () {
      const pdf = yield* renderInSmallPage((h) =>
        h.view.children(
          h.view.style({ float: 'left', width: 60, height: 150 }),
          h.text.children(loremTimes(4)),
          h.view.style({ height: 40, backgroundColor: 'red' }),
        ),
      );
      assert.strictEqual(pageCount(pdf), 2);
      assert.deepStrictEqual(filledBoxes(pdf), ['0 55 160 40']);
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
          (h: Pdf.H<never>) => h.text.props({ wrap: false }).style({ height: 1000 }).children('x'),
          (h: Pdf.H<never>) => h.view.props({ wrap: false }).style({ minHeight: 1000 }),
        ],
        (element) =>
          render((h) =>
            h.document.children(smallPage(h).children(element(h), h.text.children('after'))),
          ),
        { concurrency: 1 },
      ).pipe(withLogged);
      assert.deepStrictEqual(pdfs.map(pageCount), [2, 2]);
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

describe('content cut by the end of a page', () => {
  it.effect('keeps its column when the one before it ends', () =>
    Effect.gen(function* () {
      const { pages, text } = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view
          .style({ flexDirection: 'row', alignItems: 'flex-start' })
          .children(
            h.view.style({ width: 50, height: 10 }),
            h.text.style({ flex: 1 }).children(words(30)),
          ),
      ]);
      assert.strictEqual(pages, 2);
      assert.deepStrictEqual(
        text.map(([x]) => x),
        [70, 70, 70, 70, 70, 70, 70, 70],
      );
    }),
  );

  it.effect('moves what cannot wrap from inside a row or view, with what is beside it', () =>
    Effect.gen(function* () {
      const unbreakable = (h: Pdf.H<never>) =>
        h.view.props({ wrap: false }).style({ height: 30, ...red });
      const row = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view.style({ height: 40, ...blue }),
        h.view
          .style({ flexDirection: 'row' })
          .children(
            h.view.style({ flex: 1 }).children(unbreakable(h)),
            h.view.style({ flex: 1 }).children(h.text.children('word')),
          ),
      ]);
      const nested = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view.style({ height: 40, ...blue }),
        h.view.children(h.view.children(unbreakable(h))),
      ]);
      assert.deepStrictEqual(row.boxes, ['20 20 160 40', '0 0 80 30']);
      assert.deepStrictEqual(row.text, [[100, 29]]);
      assert.deepStrictEqual(nested.boxes, ['20 20 160 40', '0 0 160 30']);
    }),
  );

  it.effect('leaves no padding where a text is cut, nor a page for only its padding', () =>
    Effect.gen(function* () {
      const cut = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.text.props({ orphans: 1, widows: 1 }).style({ padding: 10 }).children(words(36)),
      ]);
      const ending = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.text.style({ paddingBottom: 30 }).children(words(24)),
      ]);
      assert.deepStrictEqual(cut.text, [
        [30, 39],
        [30, 49],
        [30, 59],
        [30, 69],
        [30, 79],
        [30, 29],
      ]);
      assert.strictEqual(ending.pages, 1);
    }),
  );

  it.effect('keeps the width its widest line gave it', () =>
    Effect.gen(function* () {
      const lines = (h: Pdf.H<never>) => [
        ...Array.from({ length: 6 }, () => h.text.children('word')),
        h.text.children(words(4)),
      ];
      const column = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view.style({ alignSelf: 'flex-end' }).children(...lines(h)),
      ]);
      const row = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view
          .style({ flexDirection: 'row' })
          .children(h.view.children(...lines(h)), h.view.style({ width: 5, height: 5, ...red })),
      ]);
      const [first] = column.text;
      assert.strictEqual(column.pages, 2);
      assert.isTrue(column.text.every(([x]) => x === first?.[0]));
      const whole = yield* drawnIn({ size: [200, 300] }, (h) => [
        h.view
          .style({ flexDirection: 'row' })
          .children(h.view.children(...lines(h)), h.view.style({ width: 5, height: 5, ...red })),
      ]);
      assert.deepStrictEqual(row.boxes, whole.boxes);
    }),
  );

  it.effect('keeps the footer after a box too tall to share its page', () =>
    Effect.gen(function* () {
      const footer = (h: Pdf.H<never>, height: number) =>
        h.view.props({ fixed: true }).style({ height, ...blue });
      const box = (h: Pdf.H<never>, height: number) =>
        h.view.props({ wrap: false }).style({ height, ...red });
      const two = yield* drawnIn({ size: [200, 200] }, (h) => [
        box(h, 145),
        box(h, 145),
        footer(h, 20),
      ]);
      const nested = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.children(box(h, 120)),
        footer(h, 50),
      ]);
      assert.strictEqual(two.pages, 2);
      assert.strictEqual(two.boxes.length, 4);
      assert.strictEqual(nested.pages, 1);
      assert.strictEqual(nested.boxes.length, 2);
    }),
  );

  it.effect('keeps the place of columns beside hidden ones, auto margins and wrapped rows', () =>
    Effect.gen(function* () {
      const column = (h: Pdf.H<never>) => h.text.style({ width: 60 }).children(words(60));
      const hidden = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, columnGap: 20 })
          .children(h.view.style({ display: 'none' }), column(h)),
      ]);
      const auto = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style(rowStyle)
          .children(h.view.style({ width: 50, height: 10, marginRight: 'auto' }), column(h)),
      ]);
      const wrapped = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, flexWrap: 'wrap' })
          .children(
            h.view.style({ width: 60, height: 10 }),
            column(h),
            h.view.style({ width: 100, height: 20, ...red }),
          ),
      ]);
      for (const [{ pages, text }, left] of [
        [hidden, 20],
        [auto, 120],
        [wrapped, 80],
      ] as const) {
        assert.strictEqual(pages, 2);
        assert.isTrue(text.every(([x]) => x === left));
      }
      assert.deepStrictEqual(
        wrapped.boxes.map((box) => box.split(' ').map(Number).map(Math.round)),
        [[0, 140, 100, 20]],
      );
    }),
  );

  it.effect('measures percentages and offsets from the whole view', () =>
    Effect.gen(function* () {
      const inside = (height: number, ...styles: ReadonlyArray<Pdf.Style>) =>
        drawnIn({ size: [200, 200] }, (h) => [
          h.view
            .style({ height })
            .children(
              ...styles.map((style) =>
                h.view.props({ wrap: style.top === undefined }).style(style),
              ),
            ),
        ]).pipe(Effect.map(({ boxes }) => boxes));
      const minimum = yield* inside(400, { minHeight: '75%', ...red });
      const maximum = yield* inside(400, { height: 390, maxHeight: '60%', ...red });
      const moved = yield* inside(300, { height: 160 }, { height: '40%', ...red });
      const absolute = yield* inside(
        300,
        { position: 'absolute', top: 180, width: 10, height: 10, ...red },
        { position: 'absolute', bottom: 180, width: 10, height: 10, ...blue },
      );
      assert.deepStrictEqual(minimum, ['0 0 160 160', '0 0 160 140']);
      assert.deepStrictEqual(maximum, ['0 0 160 160', '0 0 160 80']);
      assert.deepStrictEqual(moved, ['0 0 160 120']);
      assert.deepStrictEqual(absolute, ['0 110 10 10', '0 20 10 10']);
    }),
  );

  it.effect('leaves room for the repeated elements after it', () =>
    Effect.gen(function* () {
      const footer = (h: Pdf.H<never>) =>
        h.view.props({ fixed: true }).style({ height: 15, ...red });
      const column = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.text.children(words(60)),
        footer(h),
      ]);
      const gap = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view.style({ rowGap: 5 }).children(h.text.children(words(60)), footer(h)),
      ]);
      const tooTall = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.text.children(words(70)),
        h.view.props({ fixed: true }).style({ height: 90, flexShrink: 0 }),
      ]);
      assert.deepStrictEqual(column.boxes, ['20 60 160 15', '20 60 160 15', '20 40 160 15']);
      assert.deepStrictEqual(gap.boxes, ['0 45 160 15', '0 45 160 15', '0 25 160 15']);
      assert.strictEqual(tooTall.pages, 2);
    }),
  );

  it.effect('spreads a height, minHeight or height of a text over its pages', () =>
    Effect.gen(function* () {
      const tall: ReadonlyArray<(h: Pdf.H<never>) => Pdf.NoTextInput<never>> = [
        (h) => h.view.style({ height: 50, ...red }),
        (h) => h.view.style({ minHeight: 50, ...red }),
        (h) => h.text.style({ height: 50, ...red }).children('word'),
      ];
      for (const element of tall) {
        const { boxes } = yield* drawnIn({ size: [200, 100] }, (h) => [
          h.view.style({ height: 40, ...blue }),
          element(h),
          h.view.style({ height: 5, ...blue }),
        ]);
        assert.deepStrictEqual(boxes, [
          '20 20 160 40',
          '20 60 160 20',
          '20 20 160 30',
          '20 50 160 5',
        ]);
      }
    }),
  );

  it.effect('puts absolute boxes on the page their place falls on', () =>
    Effect.gen(function* () {
      const alone = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ height: 300 })
          .children(
            h.view.style({ position: 'absolute', bottom: 10, width: 20, height: 10, ...red }),
          ),
      ]);
      const beforeText = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ height: 300 })
          .children(
            h.view
              .props({ wrap: false })
              .style({ position: 'absolute', top: 150, width: 20, height: 30, ...red }),
            h.text.children('word'),
          ),
      ]);
      const inWrappedRow = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, flexWrap: 'wrap' })
          .children(
            h.view.style({ width: 160, height: 20 }),
            h.view.style({ position: 'absolute', bottom: 0, width: 20, height: 10, ...red }),
            h.view.style({ width: 160, height: 200, ...blue }),
          ),
      ]);
      assert.deepStrictEqual(alone.boxes, ['0 120 20 10']);
      assert.strictEqual(alone.pages, 2);
      assert.deepStrictEqual(beforeText.boxes, ['0 0 20 30']);
      assert.deepStrictEqual(beforeText.text, [[20, 29]]);
      assert.deepStrictEqual(
        inWrappedRow.boxes.map((box) => box.split(' ').map(Number).map(Math.round)),
        [
          [0, 20, 160, 140],
          [0, 50, 20, 10],
          [0, 0, 160, 60],
        ],
      );
    }),
  );

  it.effect('keeps percentage widths in a centered row', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ alignItems: 'center' })
          .children(
            h.view
              .style(rowStyle)
              .children(
                h.view.style({ width: '30%', height: 250, ...red }),
                h.view.style({ width: 80, height: 250, ...blue }),
              ),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 48 160', '48 0 80 160', '0 0 48 90', '48 0 80 90']);
    }),
  );

  it.effect('continues the border of a text whose lines fit', () =>
    Effect.gen(function* () {
      const { boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 135 }),
        h.text.style({ borderWidth: 3, padding: 9, ...red }).children('word'),
      ]);
      assert.deepStrictEqual(boxes, ['20 155 160 25', '20 20 160 12']);
      assert.strictEqual(text.length, 1);
    }),
  );

  it.effect('moves a row with a column that has no room before the page end', () =>
    Effect.gen(function* () {
      const { pages, boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view
          .style(rowStyle)
          .children(
            h.view.style({ width: 40, height: 50, ...red }).props({ wrap: false }),
            h.text.children('word'),
          ),
      ]);
      assert.strictEqual(pages, 2);
      assert.deepStrictEqual(boxes, ['0 0 40 50']);
      assert.deepStrictEqual(text, [[60, 29]]);
    }),
  );

  it.effect('keeps a column that starts just before the page end on the page after it', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, alignItems: 'flex-end', minHeight: 185 })
          .children(h.text.children('word'), h.text.children(words(12))),
      ]);
      assert.isTrue(text.every(([, top]) => top <= 180));
    }),
  );

  it.effect('moves an absolutely positioned badge with its row', () =>
    Effect.gen(function* () {
      const { pages, boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view
          .style({ ...rowStyle, ...red })
          .children(
            h.view.style({ width: 40, height: 50 }).props({ wrap: false }),
            h.text.children('word'),
            h.text.style({ position: 'absolute', top: 0, right: 0 }).children('word'),
          ),
      ]);
      assert.strictEqual(pages, 2);
      assert.deepStrictEqual(boxes, ['20 20 160 50']);
      assert.strictEqual(text.length, 2);
      assert.isTrue(text.every(([, top]) => top === 29));
    }),
  );

  it.effect('splits a row whose centered label is below the page end', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 100 }),
        h.view
          .style(rowStyle)
          .children(
            h.view.style({ width: 40, justifyContent: 'center' }).children(h.text.children('q')),
            h.text.style({ width: 40 }).children(words(16)),
          ),
      ]);
      assert.deepStrictEqual(text[0], [60, 129]);
    }),
  );

  it.effect('moves a box that cannot wrap, stretched by the long column beside it', () =>
    Effect.gen(function* () {
      const { pages, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.style(rowStyle).children(
          h.view
            .style({ width: 40 })
            .props({ wrap: false })
            .children(h.text.children(words(4))),
          h.text.style({ width: 30 }).children(words(20)),
        ),
      ]);
      assert.strictEqual(pages, 3);
      assert.deepStrictEqual(text.slice(0, 4), [
        [20, 29],
        [20, 39],
        [20, 49],
        [20, 59],
      ]);
    }),
  );

  it.effect('ignores a bottom margin that does not fit', () =>
    Effect.gen(function* () {
      const { pages } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 10 }),
        h.view.style({ height: 150, marginBottom: 12 }),
      ]);
      assert.strictEqual(pages, 1);
    }),
  );

  it.effect('keeps the marker of a list item with the start of its text', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 145 }),
        List(h, { props: { items: [h.text.children(words(20))] } }),
      ]);
      assert.deepStrictEqual(text.slice(0, 2), [
        [20, 29],
        [34, 29],
      ]);
    }),
  );

  it.effect('cuts the bottom margin of a box, not the box', () =>
    Effect.gen(function* () {
      const { boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.children(
          h.text.style({ padding: 4, marginBottom: 16, ...red }).children('word'),
          h.text.children('word'),
        ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 160 18']);
      assert.deepStrictEqual(text, [
        [24, 163],
        [20, 29],
      ]);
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

  it.effect('moves a text with fewer lines than its orphans as a whole', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 145 }),
        h.text.props({ orphans: 3 }).style({ width: 30 }).children(words(2)),
      ]);
      assert.deepStrictEqual(text, [
        [20, 29],
        [20, 39],
      ]);
    }),
  );
});

describe('sizes that depend on other boxes', () => {
  it.effect('shrinks the columns of a row beside a very long one', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 5000] }, (h) => [
        h.view
          .style({ ...rowStyle, gap: 10 })
          .children(
            h.view.style({ width: '50%', height: 10, ...red }),
            h.view.style({ width: '50%' }).children(h.view.style({ height: 101_000 })),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 75 10']);
    }),
  );

  it.effect('moves a card with a percentage height when its float does not fit', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view.style({ height: 190 }),
        h.view.style(rowStyle).children(
          h.view
            .props({ wrap: false })
            .style({ width: 120, height: '100%' })
            .children(
              h.view.style({ float: 'left', width: 60, height: 80 }),
              h.text.children('Coach'),
            ),
          h.text.style({ flex: 1 }).children(words(60)),
        ),
      ]);
      assert.deepStrictEqual(text[0], [80, 29]);
    }),
  );

  it.effect('keeps a stripe from top to bottom of its view on every page', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view.style({ height: 160 }),
        h.view.children(
          h.view.style({ position: 'absolute', top: 0, bottom: 0, left: 0, width: 4, ...red }),
          h.view.style({ height: 200 }),
        ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 4 100', '0 0 4 100']);
    }),
  );

  it.effect.each([
    { name: 'maxWidth', style: { width: 300, maxWidth: '50%' } },
    { name: 'minWidth', style: { width: 10, minWidth: '50%' } },
  ] as const)('keeps a percentage $name in a column cut by the page end', ({ style }) =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view
          .style(rowStyle)
          .children(
            h.view
              .style({ flex: 1 })
              .children(
                h.view.style({ ...style, height: 20, ...red }),
                h.view.style({ height: 300 }),
              ),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 130 20']);
    }),
  );

  it.effect('keeps columns that fill a wrapping row on one line when it is cut', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [143, 200] }, (h) => [
        h.view.style({ height: 140 }),
        h.view
          .style({ flexDirection: 'row', flexWrap: 'wrap' })
          .children(
            ...Array.from({ length: 3 }, () =>
              h.view.style({ flexBasis: (103 / 3) * 0.9, flexGrow: 1, height: 40, ...red }),
            ),
          ),
      ]);
      assert.deepStrictEqual(new Set(boxes.map((box) => box.split(' ')[1])), new Set(['0']));
    }),
  );

  it.effect('draws the box of a column on the pages before its content', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view.style({ height: 160 }),
        h.view
          .style(rowStyle)
          .children(
            h.view
              .style({ width: 60, justifyContent: 'flex-end', ...red })
              .children(h.text.children('Side')),
            h.view.style({ width: 100, height: 250 }),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 60 100', '0 0 60 150']);
    }),
  );

  it.effect('leaves room for a fixed element at the bottom of a reversed column', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 300] }, (h) => [
        h.view.style({ height: 210 }),
        h.view
          .style({ flexDirection: 'column-reverse' })
          .children(
            h.text.props({ fixed: true }).children('foot'),
            ...Array.from({ length: 8 }, () => h.text.children('line')),
          ),
      ]);
      assert.isAtMost(Math.max(...text.map(([, top]) => top)), 280);
      assert.lengthOf(text, 10);
    }),
  );

  it.effect('keeps a card that fits when only a column in the row stretches it', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view.style({ height: 150 }),
        h.view
          .style(rowStyle)
          .children(
            h.view
              .style({ width: 100 })
              .children(
                h.view.props({ wrap: false }).style({ flex: 1 }).children(h.text.children('Card')),
              ),
            h.text.style({ flex: 1 }).children(words(200)),
          ),
      ]);
      assert.deepStrictEqual(text[0], [20, 179]);
    }),
  );

  it.effect('keeps the text that fits above the one that moves in a reversed column', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 300] }, (h) => [
        h.view.style({ height: 235 }),
        h.view
          .style({ flexDirection: 'column-reverse' })
          .children(h.text.children(words(20)), h.text.children('upper')),
      ]);
      assert.deepStrictEqual(text[0], [20, 264]);
      assert.deepStrictEqual(text[1], [20, 29]);
    }),
  );

  it.effect('moves a row with a box that cannot wrap when only stretching hides its height', () =>
    Effect.gen(function* () {
      const drawn = (style: Pdf.Style, last: Pdf.Style) =>
        drawnIn({ size: [300, 300] }, (h) => [
          h.view.style({ height: 195 }),
          h.view.style(rowStyle).children(
            h.view
              .props({ wrap: false })
              .style({ width: 120, ...style })
              .children(
                h.view.style({ height: 60 }),
                h.text.children('Name'),
                h.text.style(last).children('More'),
              ),
            h.text.style({ flex: 1 }).children(words(60)),
          ),
        ]);
      const pinned = yield* drawn({}, { marginTop: 'auto' });
      const growing = yield* drawn({}, { flexGrow: 1 });
      const spread = yield* drawn({ justifyContent: 'space-between' }, {});
      assert.deepStrictEqual(
        [pinned, growing, spread].map(({ text }) => text[0]),
        [
          [20, 89],
          [20, 89],
          [20, 99],
        ],
      );
    }),
  );

  it.effect('keeps a wrapping list that cannot split on a page it fits', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view.style({ height: 150 }),
        h.view.style(rowStyle).children(
          h.view
            .props({ wrap: false })
            .style({ width: 100, flexDirection: 'row', flexWrap: 'wrap' })
            .children(
              ...['one', 'two', 'three'].map((tag) =>
                h.view.style({ width: 45, height: 14 }).children(h.text.children(tag)),
              ),
            ),
          h.text.style({ flex: 1 }).children(words(200)),
        ),
      ]);
      assert.deepStrictEqual(text[0], [20, 179]);
    }),
  );

  it.effect('shares the height an aspect ratio gives between pages', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.style({ width: 100, aspectRatio: 1, ...red }).children(h.text.children('word')),
      ]);
      assert.deepStrictEqual(boxes, ['20 150 100 30', '20 20 100 70']);
    }),
  );

  it.effect('keeps equal columns equal when their row moves to the next page', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.style(rowStyle).children(
          h.view.style({ flex: 1, ...red }).children(h.text.children(words(12))),
          h.view
            .props({ wrap: false })
            .style({ flex: 1, ...blue })
            .children(h.text.children(words(24))),
        ),
      ]);
      assert.deepStrictEqual(
        boxes.map((box) => box.split(' ')[2]),
        ['80', '80'],
      );
    }),
  );

  it.effect.each([
    { name: 'flexBasis', style: { flexBasis: '30%' } },
    { name: 'padding', style: { width: 48, paddingLeft: '10%' } },
  ] as const)(
    'keeps columns with a percentage $name in a box as wide as its content',
    ({ style }) =>
      Effect.gen(function* () {
        const column = (rows: number, top: number) =>
          drawnIn({ size: [200, 200] }, (h) => [
            h.view.style({ height: top }),
            h.view
              .style({ alignSelf: 'center' })
              .children(
                ...Array.from({ length: rows }, () =>
                  h.view
                    .style(rowStyle)
                    .children(
                      h.text.style(style).children(words(8)),
                      h.text.style(style).children(words(8)),
                    ),
                ),
              ),
          ]);
        const whole = yield* column(1, 0);
        const cut = yield* column(5, 70);
        const lefts = (text: typeof whole.text) => [...new Set(text.map(([left]) => left))];
        assert.deepStrictEqual(lefts(cut.text), lefts(whole.text));
        assert.strictEqual(cut.text.length, whole.text.length * 5);
      }),
  );

  it.effect(
    'moves a column with a break, and those after it, to the next page in their places',
    () =>
      Effect.gen(function* () {
        const { boxes, pages } = yield* drawnIn({ size: [200, 200] }, (h) => {
          const column = h.view.style({ width: 40, height: 30, ...red });
          return [
            h.view.style({ height: 140 }),
            h.view.style(rowStyle).children(column, column.props({ break: true }), column),
          ];
        });
        assert.deepStrictEqual(boxes, ['0 0 40 20', '0 0 40 10', '40 0 40 30', '80 0 40 30']);
        assert.strictEqual(pages, 2);
      }),
  );

  it.effect.each([
    { name: 'negative margins', count: 9, style: { width: 44, marginLeft: -6 } },
    { name: 'negative end margins', count: 28, style: { width: 30, marginRight: -6 } },
    { name: 'offsets', count: 8, style: { width: 44, left: -20 } },
    { name: 'wide margins', count: 9, style: { width: 40, marginLeft: 45, marginRight: 20 } },
  ] as const)('keeps the lines of a wrapping row whose items have $name', ({ count, style }) =>
    Effect.gen(function* () {
      const drawn = (height: number) =>
        drawnIn({ size: [200, height] }, (h) => [
          h.view.style({ height: 120 }),
          h.view
            .style({ ...rowStyle, flexWrap: 'wrap' })
            .children(
              ...Array.from({ length: count }, () =>
                h.view.style({ height: 22, ...style }).children(h.text.children('word')),
              ),
            ),
        ]);
      const cut = yield* drawn(200);
      const whole = yield* drawn(2000);
      assert.deepStrictEqual(
        cut.text.filter(([, bottom]) => bottom <= 180).map(([left]) => left),
        whole.text.map(([left]) => left),
      );
    }),
  );

  it.effect.each(['flex-start', 'space-between'] as const)(
    'keeps the columns of a page that is a row in place, justified by %s',
    (justifyContent) =>
      Effect.gen(function* () {
        const { text } = yield* render((h) =>
          h.document.children(
            h.page
              .props({ size: [200, 200] })
              .style({
                ...rowStyle,
                alignItems: 'flex-start',
                justifyContent,
                padding: 20,
                fontSize: 10,
                lineHeight: 1,
              })
              .children(
                h.view.style({ width: 50 }).children(h.text.children('side')),
                h.view.style({ width: 40 }).children(h.text.children(words(30))),
              ),
          ),
        ).pipe(Effect.map((pdf) => ({ text: textStarts(pdf) })));
        const main = justifyContent === 'flex-start' ? 70 : 140;
        assert.deepStrictEqual(
          text.map(([left]) => left).filter((left) => left !== main),
          [20],
        );
        assert.strictEqual(text.length, 31);
      }),
  );

  it.effect.each([{ position: 'absolute', top: 100, right: 0 }, { float: 'right' }] as const)(
    'keeps a box as wide as its content on its side with %o',
    (style) =>
      Effect.gen(function* () {
        const { pages, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view
            .style({ height: 300 })
            .children(
              h.view
                .style(style)
                .children(
                  h.text.children(words(3)),
                  ...Array.from({ length: 18 }, () => h.text.children('word')),
                ),
            ),
        ]);
        assert.strictEqual(pages, 2);
        assert.strictEqual(new Set(text.map(([left]) => left)).size, 1);
      }),
  );

  it.effect("doesn't cut what can't wrap after its row moves to the next page", () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 120 }),
        h.view.style({ ...rowStyle, flexWrap: 'wrap', alignItems: 'center' }).children(
          h.view.style({ width: 160 }).children(h.text.children('word')),
          h.view
            .props({ wrap: false })
            .style({ width: 50, ...red })
            .children(h.text.children(words(10))),
          h.view.style({ width: 40 }).children(h.text.children(words(32))),
          h.view.props({ wrap: false }).style({ width: 30, height: 50, alignSelf: 'flex-start' }),
        ),
      ]);
      assert.deepStrictEqual(
        boxes.map((box) => box.split(' ').slice(2)),
        [['50', '50']],
      );
    }),
  );

  it.effect('draws a text up to its own maxHeight in a shorter box', () =>
    Effect.gen(function* () {
      const drawn = (maxHeight: number) =>
        drawnIn({ size: [200, 200] }, (h) => [
          h.view
            .style({ height: 30 })
            .children(h.text.style({ maxHeight, flexShrink: 0 }).children(words(30))),
        ]);
      const fits = yield* drawn(100);
      const cut = yield* drawn(45);
      assert.strictEqual(fits.text.length, 5);
      assert.strictEqual(cut.text.length, 4);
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

  it.effect.each([
    { name: 'height', spacer: 110, style: { height: 80 } },
    { name: 'aspectRatio', spacer: 110, style: { aspectRatio: 2 } },
    { name: 'height in a row', spacer: 110, style: { ...rowStyle, height: 80 } },
  ] as const)('makes room for what moves early out of a box with a $name', ({ spacer, style }) =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: spacer }),
        h.view
          .style(style)
          .children(
            h.view.children(
              h.text.children('word'),
              h.view
                .props({ wrap: false })
                .children(...Array.from({ length: 6 }, () => h.text.children('word'))),
            ),
          ),
        h.text.children('word'),
      ]);
      const bottoms = text.map(([, bottom]) => bottom);
      assert.deepStrictEqual(bottoms.slice(0, 7), [139, 29, 39, 49, 59, 69, 79]);
      assert.isAtLeast(bottoms[7] ?? 0, 89);
    }),
  );

  it.effect('keeps an absolute footer below content that moves early', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => {
        const block = h.view
          .props({ wrap: false })
          .children(...Array.from({ length: 4 }, () => h.text.children('word')));
        return [
          h.view.style({ height: 70 }),
          h.view
            .style({ paddingBottom: 12 })
            .children(
              block,
              block,
              block,
              block,
              h.text.style({ position: 'absolute', bottom: 0, left: 0 }).children('word'),
            ),
        ];
      });
      const [lastLine, footer] = text.slice(-2).map(([, bottom]) => bottom);
      assert.deepStrictEqual([lastLine, footer], [99, 111]);
    }),
  );

  it.effect('keeps an absolute footer inside a row whose columns move by different amounts', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => {
        const lines = (count: number) =>
          Array.from({ length: count }, () => h.text.children('word'));
        return [
          h.view
            .style({ ...rowStyle, paddingBottom: 12 })
            .children(
              h.view
                .style({ width: 60 })
                .children(...lines(12), h.view.props({ wrap: false }).children(...lines(5))),
              h.view.style({ width: 60 }).children(...lines(18)),
              h.text.style({ position: 'absolute', bottom: 0, left: 0 }).children('word'),
            ),
          h.text.children('word'),
        ];
      });
      assert.deepStrictEqual(text.slice(-2), [
        [20, 81],
        [20, 91],
      ]);
    }),
  );

  it.effect.each([
    { justifyContent: 'center', blocks: 9 },
    { justifyContent: 'flex-end', blocks: 5 },
  ] as const)(
    'draws text at the $justifyContent of a box stretched over a cut view',
    ({ justifyContent, blocks }) =>
      Effect.gen(function* () {
        const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view.children(
            h.view
              .style({ position: 'absolute', top: 0, bottom: 0, left: 100, justifyContent })
              .children(h.text.children('word')),
            ...Array.from({ length: blocks }, () =>
              h.view.props({ wrap: false }).style({ height: 50 }).children(h.text.children('word')),
            ),
          ),
        ]);
        assert.strictEqual(text.length, blocks + 1);
        const overlay = text.filter(([left]) => left === 120);
        assert.strictEqual(overlay.length, 1);
        assert.isTrue(overlay.every(([, bottom]) => bottom <= 180));
      }),
  );

  it.effect.each([
    { name: 'top and height: 100%', style: { top: 0, height: '100%' }, expected: 100 },
    { name: 'bottom and height: 100%', style: { bottom: 0, height: '100%' }, expected: 100 },
    { name: 'height: 100% alone', style: { height: '100%' }, expected: 100 },
    { name: 'top and bottom', style: { top: 0, bottom: 0 }, expected: 100 },
    { name: 'top and height: 50%', style: { top: 0, height: '50%' }, expected: 80 },
  ] as const)('ends a box that moves whole with its parent: $name', ({ style, expected }) =>
    Effect.gen(function* () {
      const { boxes, pages, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 100 }),
        h.view.children(
          h.view
            .props({ wrap: false })
            .style({ position: 'absolute', left: 0, width: 20, ...style, ...red }),
          ...Array.from({ length: 16 }, () => h.text.children('word')),
        ),
      ]);
      assert.strictEqual(pages, 2);
      assert.strictEqual(text.length, 16);
      assert.deepStrictEqual(boxes, [`0 0 20 ${expected}`]);
    }),
  );

  it.effect('starts a column on the page its first child breaks to', () =>
    Effect.gen(function* () {
      const { pages, text } = yield* drawnIn({ size: [200, 200] }, (h) => {
        const lines = Array.from({ length: 20 }, () => h.text.children('word'));
        return [
          h.view.style({ height: 60 }),
          h.view
            .style(rowStyle)
            .children(
              h.view
                .style({ width: 60 })
                .children(h.view.props({ break: true }).children(...lines)),
              h.view.style({ width: 60 }).children(...lines),
            ),
        ];
      });
      assert.strictEqual(pages, 3);
      assert.strictEqual(text.length, 40);
    }),
  );

  it.effect('moves a whole text with the float it flows around', () =>
    Effect.gen(function* () {
      const { boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.children(
          h.view.props({ wrap: false }).style({ float: 'left', width: 60, height: 60, ...red }),
          h.text.children(words(45)),
        ),
      ]);
      const lefts = text.map(([left]) => left);
      assert.deepStrictEqual(boxes, ['0 0 60 60']);
      assert.deepStrictEqual(lefts.slice(0, 6), [80, 80, 80, 80, 80, 80]);
      assert.isTrue(lefts.slice(6).every((left) => left === 20));
    }),
  );

  it.effect.each([
    [{ top: 0, height: 30 }, 20, 50],
    [{ bottom: 0, height: 10 }, 60, 70],
    [{ top: 0, height: '50%' }, 20, 45],
    [{ top: 0, bottom: 0 }, 20, 70],
  ] as const)('sizes an absolute box %o beside a cleared float', ([style, top, bottom]) =>
    Effect.gen(function* () {
      const { layers } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.children(
          h.view.style({ float: 'left', width: 40, height: 40 }),
          h.text.children('word'),
          h.view.style({ clear: 'left' }).children(h.text.children('word')),
          h.view.style({ position: 'absolute', left: 100, width: 30, ...style, ...red }),
        ),
      ]);
      assert.deepStrictEqual(
        layers.flatMap(({ areas }) => areas.map((area) => [area.top, area.bottom])),
        [[top, bottom]],
      );
    }),
  );

  it.effect('splits a view that holds only hidden content', () =>
    Effect.gen(function* () {
      const { layers, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ height: 300, ...red })
          .children(h.view.style({ display: 'none' }).children(h.text.children('word'))),
        h.text.children('word'),
      ]);
      assert.deepStrictEqual(
        layers.flatMap(({ areas }, page) => areas.map(({ top, bottom }) => [page, top, bottom])),
        [
          [0, 20, 180],
          [1, 20, 160],
        ],
      );
      assert.deepStrictEqual(text, [[20, 169]]);
    }),
  );

  it.effect.each([{ display: 'none' }, { display: 'none', float: 'left' }] as const)(
    'splits a row beside a column with only hidden content %o',
    (hidden) =>
      Effect.gen(function* () {
        const { textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view.style({ height: 100 }),
          h.view
            .style(rowStyle)
            .children(
              h.view.style({ width: 40 }).children(h.view.style(hidden)),
              h.view.style(hidden),
              h.view.children(...Array.from({ length: 10 }, () => h.text.children('word'))),
            ),
        ]);
        assert.deepStrictEqual(
          textByPage.map((starts) => starts.length).filter((count) => count > 0),
          [6, 4],
        );
      }),
  );

  it.effect.each(['relative', 'absolute'] as const)(
    'keeps the background of a column holding a box too tall for a page (%s)',
    (position) =>
      Effect.gen(function* () {
        const { layers } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view
            .style(rowStyle)
            .children(
              h.view
                .style({ width: 70, ...red })
                .children(
                  h.text.children('word'),
                  h.view.children(
                    h.view.props({ wrap: false }).style({ position, width: 60, height: 170 }),
                  ),
                ),
              h.view.children(...Array.from({ length: 30 }, () => h.text.children('word'))),
            ),
        ]);
        const areas = layers.flatMap((layer) => layer.areas);
        assert.strictEqual(areas.length, layers.filter(({ starts }) => starts.length > 0).length);
        assert.deepStrictEqual(
          areas.slice(0, 1).map(({ top, bottom }) => [top, bottom]),
          [[20, 180]],
        );
      }),
  );

  it.effect.each(['relative', 'absolute'] as const)(
    'adds no empty page after a row ending with a box too tall for a page (%s)',
    (position) =>
      Effect.gen(function* () {
        const { pages, boxesByPage } = yield* drawnIn({ size: [200, 200] }, (h) => {
          const lines = (count: number) =>
            Array.from({ length: count }, () => h.text.children('word'));
          return [
            h.view
              .style(rowStyle)
              .children(
                h.view
                  .style({ width: 70, ...red })
                  .children(
                    ...lines(16),
                    h.view.props({ wrap: false }).style({ position, width: 60, height: 170 }),
                  ),
                h.view.style({ width: 70, ...blue }).children(...lines(20)),
                h.view.style({ position: 'absolute', top: 0, bottom: 0, width: 5, ...red }),
              ),
          ];
        });
        assert.strictEqual(pages, 2);
        assert.deepStrictEqual(
          boxesByPage.map((boxes) => boxes.length),
          [3, 3],
        );
      }),
  );

  it.effect.each([
    [{ borderBottomWidth: 3, borderBottomColor: 'red', borderBottomStyle: 'solid' }, 2],
    [{ padding: 10, ...red }, 2],
    [{ width: 60, aspectRatio: 1, ...red }, 2],
    [{}, 2],
    [{ display: 'none', padding: 10, ...red }, 1],
  ] as const)('gives an empty box %o after a box too tall for a page its place', ([style, count]) =>
    Effect.gen(function* () {
      const { pages } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.children(
          h.view.props({ wrap: false }).style({ width: 60, height: 170 }),
          h.view.style(style),
        ),
      ]);
      assert.strictEqual(pages, count);
    }),
  );

  it.effect('starts a column on the page its place falls on', () =>
    Effect.gen(function* () {
      const { layers, text } = yield* drawnIn({ size: [200, 200] }, (h) => {
        const lines = (count: number) =>
          Array.from({ length: count }, () => h.text.children('word'));
        return [
          h.view
            .style({ ...rowStyle, alignItems: 'flex-end' })
            .children(
              h.view
                .style({ width: 60, padding: 10 })
                .children(h.view.props({ wrap: false }).style({ height: 155 }), ...lines(20)),
              h.view.style({ width: 60, ...red }).children(...lines(19)),
            ),
        ];
      });
      assert.strictEqual(text.length, 39);
      assert.deepStrictEqual(
        layers.map(({ areas }) => areas.map(({ top, bottom }) => bottom - top)).slice(0, 3),
        [[], [135], [60]],
      );
      assert.isTrue(text.every(([, bottom]) => bottom > 20 && bottom <= 180));
    }),
  );

  it.effect.each([
    { above: 0, float: 90 },
    { above: 120, float: 130 },
  ])('moves an image that clears a float to the next page in full size %o', ({ above, float }) =>
    Effect.gen(function* () {
      const drawn = (pageHeight: number) =>
        drawnIn({ size: [200, pageHeight] }, (h) => [
          h.view.style({ height: above }),
          h.view.children(
            h.view.style({ float: 'left', width: 40, height: float }),
            h.text.children('word'),
            img(h, 'rgb8.png', { width: 100, clear: 'both', ...red }),
          ),
        ]).pipe(
          Effect.map(({ layers }) =>
            layers.flatMap(({ areas }) =>
              areas.map(({ top, bottom }) => ({ top, height: Math.round(bottom - top) })),
            ),
          ),
        );
      const [cut, whole] = yield* Effect.all([drawn(200), drawn(500)], { concurrency: 1 });
      assert.deepStrictEqual(cut, [{ top: 20, height: whole[0]?.height }]);
      assert.deepStrictEqual(
        whole.map(({ top }) => top),
        [20 + above + float],
      );
    }).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect.each([
    { alignItems: 'flex-end', top: 20 },
    { alignItems: 'center', top: 70 },
  ] as const)(
    'keeps an unsplittable box whole beside a column that starts with a break %o',
    ({ alignItems, top }) =>
      Effect.gen(function* () {
        const { layers } = yield* drawnIn({ size: [240, 240] }, (h) => [
          h.view
            .style({ ...rowStyle, alignItems })
            .children(
              h.view
                .style({ width: 80 })
                .children(
                  h.text.props({ break: true }).children('word'),
                  ...Array.from({ length: alignItems === 'center' ? 35 : 22 }, () =>
                    h.text.children('word'),
                  ),
                ),
              h.view.props({ wrap: false }).style({ width: 80, height: 60, ...red }),
            ),
        ]);
        assert.deepStrictEqual(
          layers.flatMap(({ areas }) => areas.map((area) => [area.top, area.bottom])),
          [[top, top + 60]],
        );
      }),
  );

  it.effect.each([{}, { wrap: false }])(
    'wraps each text again when the text above it grows beside a float %o',
    (props) =>
      Effect.gen(function* () {
        const { text } = yield* drawnIn({ size: [240, 400], ...props }, (h) => [
          h.view.children(
            h.view.style({ float: 'left', width: 51, height: 82 }),
            h.view.style({ float: 'right', width: 68, height: 58, marginTop: 90 }),
            ...[13, 1, 36, 1].map((count) => h.text.children(words(count))),
          ),
        ]);
        assert.deepStrictEqual(
          text.map(([, bottom]) => bottom),
          Array.from({ length: 12 }, (_, index) => 29 + 10 * index),
        );
      }),
  );

  it.effect('wraps the rest of a text again beside a float that moved to its page', () =>
    Effect.gen(function* () {
      const { layers } = yield* drawnIn({ size: [240, 220] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.children(
          h.view.style({ float: 'left', width: 62, height: 43 }),
          h.text.children(words(38)),
          h.view.props({ wrap: false }).style({ float: 'left', width: 48, height: 57, ...red }),
          h.text.children(words(34)),
        ),
      ]);
      const beside = layers.find(({ areas }) => areas.length > 0);
      assert.deepStrictEqual(
        beside?.areas.map(({ top, bottom }) => [top, bottom]),
        [[20, 77]],
      );
      assert.deepStrictEqual(
        beside?.starts.filter(([, bottom]) => bottom < 86).map(([left]) => left),
        [68, 68, 68, 68, 68, 68],
      );
    }),
  );

  it.effect.each([{ height: 300 }, { minHeight: 170 }, { borderBottomWidth: 160 }])(
    'draws a text beside a float once when its box goes on %o',
    (style) =>
      Effect.gen(function* () {
        const { pages, textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view.children(
            h.view.style({ float: 'left', width: 40, height: 20 }),
            h.text.style(style).children('one two three'),
          ),
        ]);
        assert.strictEqual(pages, 2);
        assert.deepStrictEqual(textByPage.flat(), [[60, 29]]);
      }),
  );

  it.effect.each([
    { parent: { justifyContent: 'flex-end' }, float: {}, top: 10 },
    { parent: { justifyContent: 'center' }, float: {}, top: 15 },
    { parent: {}, float: { bottom: 0 }, top: 10 },
    { parent: {}, float: { height: '100%' }, top: 20 },
    { parent: { height: 60, justifyContent: 'flex-end' }, float: {}, top: 50 },
  ] as const)(
    'clears a float placed from the end of its parent once %o',
    ({ parent, float, top }) =>
      Effect.gen(function* () {
        const { pages, layers } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view
            .style(parent)
            .children(
              h.view.style({ float: 'left', width: 40, height: 30, ...red, ...float }),
              h.text.children('one'),
              h.text.style({ clear: 'left' }).children('two'),
            ),
          h.text.children('after'),
        ]);
        const [page] = layers;
        const bottom = page?.areas[0]?.bottom ?? 0;
        assert.strictEqual(pages, 1);
        assert.strictEqual(page?.areas[0]?.top, top);
        assert.approximately(page?.starts[1]?.[1] ?? 0, bottom + 9, 0.1);
      }),
  );

  it.effect('wraps texts beside floats in a reversed column without overlap', () =>
    Effect.gen(function* () {
      const drawn = (pageHeight: number) =>
        drawnIn({ size: [200, pageHeight] }, (h) => [
          h.view
            .style({ flexDirection: 'column-reverse' })
            .children(
              h.view.style({ float: 'right', width: 31, height: 28 }),
              h.text.style({ width: 70 }).children(words(9)),
              h.text.style({ width: 70 }).children(words(31)),
              h.text.children(words(41)),
              h.view.style({ float: 'left', width: 39, height: 34 }),
              h.text.children(words(25)),
            ),
        ]);
      const { text } = yield* drawn(5000);
      const bottoms = text.map(([, bottom]) => bottom).toSorted((a, b) => a - b);
      assert.deepStrictEqual(
        bottoms,
        bottoms.map((_, index) => 29 + 10 * index),
      );
    }),
  );

  it.effect.each([
    { justifyContent: 'flex-start', first: 0 },
    { justifyContent: 'flex-end', first: 80 },
    { justifyContent: 'center', first: 40 },
    { justifyContent: 'space-around', first: 20 },
  ] as const)(
    'keeps the lines of a cut view in place with justifyContent $justifyContent',
    ({ justifyContent, first }) =>
      Effect.gen(function* () {
        const drawn = (height: number | undefined) =>
          drawnIn({ size: [200, 200] }, (h) => [
            h.view
              .style({ height, justifyContent })
              .children(
                h.text.children(words(60)),
                h.text.props({ orphans: 4, widows: 4 }).children(words(40)),
              ),
          ]);
        const content = yield* drawn(undefined);
        const fixed = yield* drawn(250);
        const starts = [content, fixed].map(({ textByPage }) =>
          textByPage.map((lines) => lines[0]?.[1]),
        );
        assert.deepStrictEqual(starts, [
          [29, 29],
          [29 + first, 29],
        ]);
      }),
  );

  it.effect(
    'draws nothing past the page end when clear moves a tall row in a reversed column',
    () =>
      Effect.gen(function* () {
        const { text } = yield* drawnIn({ size: [240, 240] }, (h) => [
          h.view
            .style({ flexDirection: 'column-reverse' })
            .children(
              h.view.props({ wrap: false }).style({ float: 'left', width: 57, height: 38 }),
              h.view
                .style({ ...rowStyle, clear: 'both' })
                .children(h.text.style({ width: 70, height: 386 }).children('word')),
            ),
        ]);
        assert.strictEqual(text.length, 1);
        assert.isAtMost(text[0]?.[1] ?? Infinity, 220);
      }),
  );

  it.effect('moves a padded box whole when only its padding fits above a cleared text', () =>
    Effect.gen(function* () {
      const { boxesByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 152 }),
        h.view
          .style({ paddingTop: 30, backgroundColor: 'blue' })
          .children(
            h.view.props({ wrap: false }).style({ float: 'left', width: 40, height: 31 }),
            h.text.children('word'),
            h.text.style({ clear: 'both' }).children('word'),
          ),
      ]);
      assert.deepStrictEqual(
        boxesByPage.map((boxes) => boxes.length),
        [1],
      );
    }),
  );

  it.effect('moves a low column on when its first line does not fit beside a tall one', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, alignItems: 'flex-end' })
          .children(
            h.text.style({ width: 40 }).children('word'),
            h.view
              .style({ width: 40 })
              .children(
                h.view
                  .props({ wrap: false })
                  .style({ float: 'left', width: 15, height: 52, marginTop: 110 }),
                h.text.style({ paddingTop: 5 }).children(words(16)),
              ),
          ),
      ]);
      assert.deepStrictEqual(
        text.filter(([left]) => left === 20),
        [[20, 29]],
      );
    }),
  );

  it.effect('cuts a stretched float at the page end when clear makes room', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ height: 300 })
          .children(
            h.view
              .style({ float: 'left', width: 40, height: '80%', justifyContent: 'flex-end' })
              .children(...Array.from({ length: 12 }, () => h.text.children('word'))),
            h.text.children(words(3)),
            h.text.style({ clear: 'left' }).children('word'),
          ),
      ]);
      assert.deepStrictEqual(
        textByPage.map((lines) => lines.length),
        [5, 9],
      );
      assert.isTrue(textByPage.flat().every(([, bottom]) => bottom <= 180));
    }),
  );

  it.effect.each<Pdf.Style>([{ height: '100%' }, { top: 0, bottom: 0 }])(
    'stops a stretched float from growing with a word too wide to fit beside it %o',
    (stretched) =>
      Effect.gen(function* () {
        const { text, boxesByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view.children(
            h.view.style({ float: 'left', width: 60, backgroundColor: 'red', ...stretched }),
            h.text.children('https://example.com/invoices/2026'),
          ),
        ]);
        assert.deepStrictEqual(text, [[20, 39]]);
        assert.strictEqual(boxesByPage.length, 1);
      }),
  );

  it.effect('keeps texts apart when a float moves with the height of the text beside it', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ justifyContent: 'flex-end', height: 250 })
          .children(
            h.view.style({ float: 'right', width: 43, height: 90 }),
            h.text.children(words(16)),
            h.text.children(words(26)),
          ),
      ]);
      const second = textByPage[1] ?? [];
      assert.strictEqual(second.length, 8);
      assert.strictEqual(new Set(second.map(([, bottom]) => bottom)).size, 8);
    }),
  );

  it.effect.each<Pdf.Style>([
    { justifyContent: 'center', height: 500 },
    { justifyContent: 'flex-end', minHeight: 300 },
    { paddingTop: 240 },
  ])('starts texts on the next page when a box begins with more space than a page %o', (style) =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style(style).children(h.text.children('word'), h.text.children('word')),
      ]);
      assert.deepStrictEqual(text, [
        [20, 29],
        [20, 39],
      ]);
    }),
  );

  it.effect('moves a float at the end of a tall box to the page where it fits', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 79 }),
        h.view
          .style({ justifyContent: 'flex-end', minHeight: 250 })
          .children(
            h.view.style({ float: 'left', width: 43 }).children(h.text.children('word')),
            h.text.children('word'),
            h.text.style({ marginTop: 'auto' }).children('word'),
          ),
      ]);
      assert.strictEqual(text.length, 3);
      assert.isTrue(text.every(([, bottom]) => bottom <= 180));
    }),
  );

  it.effect('keeps the end of the last section on the page when sections share the height', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [240, 200] }, (h) => [
        h.view.style({ flex: 1 }).children(h.text.children(words(180))),
        h.view.style({ flex: 1 }).children(h.text.children(words(64))),
      ]);
      const bottoms = textByPage.map((starts) => Math.max(...starts.map(([, y]) => y ?? 0)));
      assert.strictEqual(textByPage.length, 2);
      assert.isAtMost(Math.max(...bottoms), 180);
    }),
  );

  it.effect('ends the rest of a space-between box at its bottom', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [240, 200] }, (h) => [
        h.view.style({ height: 20 }),
        h.view
          .style({ height: 300, justifyContent: 'space-between' })
          .children(
            h.text.children('word'),
            h.text.children(words(24)),
            h.text.children('word'),
            h.text.children('word'),
          ),
      ]);
      assert.deepStrictEqual(textByPage[1], [
        [20, 29],
        [20, 179],
      ]);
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

  it.effect('keeps the size of a box with an aspectRatio when a row is cut', () =>
    Effect.gen(function* () {
      const { pages } = yield* drawnIn(
        { size: [240, 150] },
        (h) => [
          h.view
            .style({ flexDirection: 'row', flexShrink: 0, borderWidth: 3 })
            .children(
              h.text.props({ render: () => 'word' }),
              h.text.style({ width: '42%' }).children('word'),
            ),
          h.view
            .style({ flexShrink: 0, marginTop: 19, aspectRatio: 1 })
            .children(
              h.view.props({ break: true }).children(h.text.children('word')),
              h.view
                .style({ aspectRatio: 1 })
                .children(
                  h.view
                    .style({ padding: 3 })
                    .children(
                      h.text.children('word'),
                      h.text.style({ minHeight: 62 }).props({ render: () => 'word' }),
                      h.text.style({ marginTop: '5%' }).children('word'),
                    ),
                ),
            ),
        ],
        { flexDirection: 'row' },
      );
      assert.isAtMost(pages, 3);
    }),
  );

  it.effect('measures a percentage rowGap from the whole view on each page', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ height: 300, rowGap: '10%' })
          .children(...Array.from({ length: 7 }, () => h.text.children('word'))),
      ]);
      assert.deepStrictEqual(
        textByPage[0]?.map(([, bottom]) => bottom),
        [29, 69, 109, 149],
      );
    }),
  );

  it.effect('makes a row grow below a float that hangs from its end', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, alignItems: 'flex-end' })
          .children(
            h.view.style({ float: 'left', width: 53, height: 20 }),
            h.text.style({ clear: 'both' }).children('word'),
            h.view.style({ width: 70 }).children(h.text.children(words(4))),
          ),
        h.text.children('after'),
      ]);
      assert.deepStrictEqual(
        text.map(([, bottom]) => bottom),
        [49, 39, 49, 59],
      );
    }),
  );

  it.effect('moves a text that clears a float in a reversed column to the next page', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [200, 240] }, (h) => [
        h.view
          .style({ flexDirection: 'column-reverse' })
          .children(
            h.view.style({ float: 'right', width: 52, height: 21 }),
            h.text.style({ clear: 'both', width: 75 }).children(words(60)),
          ),
      ]);
      assert.deepStrictEqual(
        textByPage.map((lines) => lines.length),
        [20],
      );
      assert.isTrue(textByPage.flat().every(([, bottom]) => bottom <= 220));
    }),
  );

  it.effect.each(['text', 'render'] as const)(
    'keeps %s beside the second float when the first moves on',
    (kind) =>
      Effect.gen(function* () {
        const { textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => {
          const float = h.view.style({ float: 'left', width: 40, height: 30 });
          return [
            h.view.style({ height: 110 }),
            h.view.children(
              float.style({ marginTop: 60 }),
              kind === 'render'
                ? h.text.props({ render: () => 'one two three' })
                : h.text.children('one two three'),
              float.props({ wrap: false }),
              h.view.style({ height: 80 }),
            ),
          ];
        });
        assert.deepStrictEqual(textByPage.flat(), [[60, 139]]);
      }),
  );

  it.effect('uses up the top margin of an absolute box at a page end', () =>
    Effect.gen(function* () {
      const { layers } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 120 }),
        h.view.children(
          h.view.style({ position: 'absolute', marginTop: 50, width: 40, height: 40, ...red }),
          h.text.props({ orphans: 1, widows: 1 }).children(words(60)),
        ),
      ]);
      assert.deepStrictEqual(
        layers.flatMap(({ areas }) => areas.map(({ top, bottom }) => [top, bottom])),
        [[30, 70]],
      );
    }),
  );

  it.effect('makes room below the lines of a row that clear a float', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 400] }, (h) => {
        const half = () => h.text.style({ width: '50%', clear: 'both' }).children('word');
        return [
          h.view
            .style({ ...rowStyle, flexWrap: 'wrap' })
            .children(
              h.view.style({ float: 'left', width: 40, height: 50 }),
              half(),
              half(),
              half(),
              half(),
            ),
          h.text.children('word'),
        ];
      });
      assert.deepStrictEqual(text, [
        [20, 79],
        [100, 79],
        [20, 89],
        [100, 89],
        [20, 99],
      ]);
    }),
  );

  it.effect('makes room in every parent for a box that clears a float', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.children(
          h.view.children(
            h.view.style({ float: 'left', width: 40, height: 100 }),
            h.view
              .style({ clear: 'left' })
              .children(...Array.from({ length: 10 }, () => h.text.children('word'))),
          ),
        ),
        h.text.style({ marginLeft: 50 }).children('word'),
      ]);
      assert.deepStrictEqual(text.slice(5), [
        [20, 179],
        [20, 29],
        [20, 39],
        [20, 49],
        [20, 59],
        [70, 69],
      ]);
    }),
  );

  it.effect('lines columns up by their baselines past a hidden element', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, alignItems: 'baseline' })
          .children(
            h.text.style({ width: 80 }).children('word'),
            h.view
              .style({ width: 80 })
              .children(
                h.text.style({ display: 'none' }).children('word'),
                h.text.children('word'),
              ),
          ),
      ]);
      assert.deepStrictEqual(text, [
        [20, 29],
        [100, 29],
      ]);
    }),
  );

  it.effect.each([0, 100])(
    'keeps text beside a float that starts too low for any page, after %i points',
    (above) =>
      Effect.gen(function* () {
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [200, pageHeight] }, (h) => [
            h.view.style({ height: above }),
            h.view
              .style({ paddingTop: 30 })
              .children(
                h.view
                  .props({ wrap: false })
                  .style({ float: 'left', width: 60, height: 150, ...red }),
                h.text.children(words(80)),
              ),
          ]);
        const { layers, letters } = yield* drawn(200);
        const whole = yield* drawn(2000);
        const float = layers.flatMap(({ areas, starts }) =>
          areas.map(({ top, bottom }) => ({ top, bottom, starts })),
        );
        assert.strictEqual(letters, whole.letters);
        assert.deepStrictEqual(
          float.map(({ top, bottom }) => [top, bottom]),
          [[50, 200]],
        );
        assert.isTrue(float.every(({ starts }) => starts.every(([left]) => left >= 80)));
      }),
  );

  it.effect('draws an absolute box taller than a page where it starts', () =>
    Effect.gen(function* () {
      const { layers } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ paddingLeft: 70 })
          .children(
            h.view
              .props({ wrap: false })
              .style({ position: 'absolute', top: 0, left: 0, width: 60, height: 170, ...red }),
            h.text.children(words(150)),
          ),
      ]);
      assert.deepStrictEqual(
        layers.flatMap(({ areas }, page) => areas.map(({ top, bottom }) => [page, top, bottom])),
        [[0, 20, 190]],
      );
    }),
  );

  it.effect('counts the room of a repeated header inside a cut view', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => {
        const header = h.view.props({ fixed: true }).style({ height: 20 });
        const lines = (count: number) =>
          Array.from({ length: count }, () => h.text.children('word'));
        return [
          h.view
            .style({ height: 200 })
            .children(
              header,
              ...lines(18),
              h.text.style({ position: 'absolute', left: 80, top: 160 }).children('word'),
            ),
          h.text.children('word'),
        ];
      });
      assert.deepStrictEqual(text.slice(14), [
        [20, 49],
        [20, 59],
        [20, 69],
        [20, 79],
        [100, 49],
        [20, 89],
      ]);
    }),
  );

  it.effect.each([3, 14])(
    'keeps absolute boxes where they are when a sibling clears a float, with %i lines',
    (count) =>
      Effect.gen(function* () {
        const { text } = yield* drawnIn({ size: [200, 200] }, (h) => {
          const label = (style: Pdf.Style) =>
            h.text.style({ position: 'absolute', left: 100, ...style }).children('word');
          return [
            h.view.style({ height: 60 }),
            h.view.children(
              h.view.style({ float: 'left', width: 40, height: 40 }),
              h.text.children('word'),
              h.view.style({ clear: 'left' }).children(h.text.children('word')),
              label({ top: 10 }),
              ...Array.from({ length: count }, () => h.text.children('word')),
            ),
          ];
        });
        assert.deepStrictEqual(
          text.filter(([left]) => left === 120),
          [[120, 99]],
        );
      }),
  );

  it.effect('moves a float to the next page with the text beside it', () =>
    Effect.gen(function* () {
      const { boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 145 }),
        h.view.children(
          h.view.style({ float: 'left', width: 80, height: 40, ...red }),
          h.text.children(words(8)),
        ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 80 40']);
      assert.deepStrictEqual(text, [
        [100, 29],
        [100, 39],
        [100, 49],
      ]);
    }),
  );

  it.effect('keeps the background of a column whose only line sits on the page end', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style(rowStyle)
          .children(
            h.view
              .style({ width: 60 })
              .children(...Array.from({ length: 32 }, () => h.text.children('word'))),
            h.view.style({ width: 60, paddingTop: 155, ...red }).children(h.text.children('word')),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['60 0 60 160', '60 0 60 160']);
    }),
  );

  it.effect('continues a stretched text cell beside a longer one', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style(rowStyle)
          .children(
            h.text.style({ width: 60, ...red }).children('word'),
            h.view
              .style({ width: 60 })
              .children(...Array.from({ length: 32 }, () => h.text.children('word'))),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 60 160', '0 0 60 160']);
    }),
  );

  it.effect('stretches an absolute bar beside content that moves early', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 100 }),
        h.view.children(
          h.view.style({ position: 'absolute', top: 0, bottom: 0, left: 0, width: 6, ...red }),
          ...Array.from({ length: 7 }, () => h.view.props({ wrap: false }).style({ height: 70 })),
        ),
      ]);
      assert.deepStrictEqual(
        boxes.map((box) => Math.round(Number(box.split(' ')[3]))),
        [160, 160, 160, 70],
      );
    }),
  );

  it.effect('continues an absolute text at the top of the next page', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 70 }),
        h.view.children(
          ...Array.from({ length: 4 }, () => h.view.props({ wrap: false }).style({ height: 40 })),
          h.text
            .props({ orphans: 1, widows: 1 })
            .style({ position: 'absolute', top: 60, left: 100, width: 25 })
            .children(words(5)),
        ),
      ]);
      assert.deepStrictEqual(
        text.map(([, bottom]) => bottom),
        [159, 169, 179, 29, 39],
      );
    }),
  );

  it.effect.each([
    { name: 'a height', style: { height: 200 } },
    { name: 'a minHeight', style: { minHeight: 200 } },
  ] as const)('keeps the size of a row with $name when a column ends early', ({ style }) =>
    Effect.gen(function* () {
      const { pages, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, alignItems: 'flex-start', ...style })
          .children(
            h.view.style({ width: 60 }).children(h.text.children('word')),
            h.view
              .style({ width: 60 })
              .children(
                ...Array.from({ length: 5 }, () =>
                  h.view
                    .props({ wrap: false })
                    .style({ height: 40 })
                    .children(h.text.children('word')),
                ),
              ),
          ),
        h.text.children('word'),
      ]);
      assert.strictEqual(pages, 2);
      assert.deepStrictEqual(text.at(-1), [20, 69]);
    }),
  );

  it.effect('makes room for the lines that move early out of a text with a height', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 125 }),
        h.text.style({ height: 40, width: 25 }).children(words(4)),
        h.text.children('word'),
      ]);
      assert.deepStrictEqual(
        text.map(([, bottom]) => bottom),
        [154, 164, 29, 39, 49],
      );
    }),
  );

  it.effect.each(['center', 'flex-end', 'space-around'] as const)(
    'keeps an absolute box a row places by %s where it was',
    (justifyContent) =>
      Effect.gen(function* () {
        const lefts = (height: number) =>
          drawnIn({ size: [200, height] }, (h) => [
            h.view.style({ height: 100 }),
            h.view
              .style({ ...rowStyle, justifyContent })
              .children(
                h.view.style({ position: 'absolute', top: 0 }).children(h.text.children('word')),
                h.view
                  .style({ width: 60 })
                  .children(...Array.from({ length: 12 }, () => h.text.children('word'))),
              ),
          ]).pipe(Effect.map(({ text }) => text.map(([left]) => left)));
        const cut = yield* lefts(200);
        const whole = yield* lefts(2000);
        assert.deepStrictEqual(cut, whole);
      }),
  );

  it.effect('leaves no empty page before a break that starts at the page end', () =>
    Effect.gen(function* () {
      const { pages } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 160 }),
        h.text.props({ break: true }).children('word'),
      ]);
      assert.strictEqual(pages, 2);
    }),
  );

  it.effect('makes room for a percentage minHeight', () =>
    Effect.gen(function* () {
      const onPage = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ minHeight: '50%', ...red }),
        h.view.style({ height: 100, ...blue }),
      ]);
      assert.deepStrictEqual(onPage.boxes, ['20 20 160 80', '20 100 160 80', '20 20 160 20']);
    }),
  );

  it.effect('sizes an absolute text in a row by its words', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, height: 30 })
          .children(h.text.style({ position: 'absolute', left: 0, ...red }).children(words(2))),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 45.919998 10']);
    }),
  );
});

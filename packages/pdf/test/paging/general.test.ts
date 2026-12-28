import { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Logger from 'effect/Logger';

import { AssetsLayer, img } from '../utils/assets.ts';
import { blue, drawnIn, red, words } from '../utils/drawn.ts';
import { loremTimes } from '../utils/lorem.ts';
import { filledBoxes, mediaBoxes, pageCount } from '../utils/read.ts';
import { fixed, matchesFixture, render, renderInSmallPage, smallPage } from '../utils/render.ts';

const withLogged = Effect.fnUntraced(function* <A, E, R>(effect: Effect.Effect<A, E, R>) {
  const logged: Array<unknown> = [];
  const logger = Logger.make(({ message }) => logged.push(message));
  const result = yield* effect.pipe(Effect.provide(Logger.layer([logger])));

  return { result, logged };
});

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

  it.effect('leaves no empty page before a break that starts at the page end', () =>
    Effect.gen(function* () {
      const { pages } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 160 }),
        h.text.props({ break: true }).children('word'),
      ]);
      assert.strictEqual(pages, 2);
    }),
  );
});

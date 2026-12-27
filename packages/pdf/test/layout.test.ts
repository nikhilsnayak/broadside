import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { filledBoxes, mediaBoxes } from './utils/read.ts';
import { dies, fixed, matchesFixture, render, renderInPage } from './utils/render.ts';

function pageOf(size: Pdf.PageSize) {
  return render((h) => h.document.children(h.page.props({ size })));
}

function twoBoxesIn(container: Pdf.Style, box: Pdf.Style = {}) {
  return render((h) =>
    h.document.children(
      h.page
        .props({ size: [200, 100] })
        .children(
          h.view
            .style(container)
            .children(
              h.view.style({ width: 30, height: 10, backgroundColor: 'red', ...box }),
              h.view.style({ width: 40, height: 20, backgroundColor: 'blue', ...box }),
            ),
        ),
    ),
  );
}

describe("react-pdf 4.9.2's layout", () => {
  it.effect('padding, margins, flex, gaps, wrapping, absolute positions and overflow', () =>
    matchesFixture('layout-boxes', (h) =>
      h.document.props(fixed).children(
        h.page.style({ padding: 20 }).children(
          h.view
            .style({ height: 100, margin: 10, padding: '5 10' })
            .children(h.view.style({ flex: 1, marginHorizontal: 'auto', width: '50%' })),
          h.view
            .style({ flexDirection: 'row', gap: 8, height: 50 })
            .children(
              h.view.style({ flex: 1 }),
              h.view.style({ flex: 2 }),
              h.view.style({ width: 30 }),
            ),
          h.view
            .style({
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              rowGap: 4,
              width: 200,
            })
            .children(
              h.view.style({ width: 90, height: 20 }),
              h.view.style({ width: 90, height: 30 }),
              h.view.style({ width: 90, height: 10 }),
            ),
          h.view.style({ position: 'absolute', top: 10, right: '10%', width: 50, height: 50 }),
          h.view
            .style({ height: '25%', overflow: 'hidden' })
            .children(h.view.style({ height: 500 })),
        ),
      ),
    ),
  );

  it.effect('units, percentages of the page, landscape and flex keywords', () =>
    matchesFixture('layout-units', (h) =>
      h.document.props(fixed).children(
        h.page
          .props({ size: 'letter', orientation: 'landscape' })
          .style({ paddingTop: '5%', paddingLeft: '1in' })
          .children(
            h.view.style({ width: '2cm', height: '10mm', marginTop: '1rem' }),
            h.view.style({ width: '10vw', height: '5vh', marginLeft: '12px', flexBasis: 'auto' }),
            h.view.style({ flex: 'none', height: 20, minWidth: 30, maxWidth: '40%' }),
            h.view.style({ flex: '1 0 auto', aspectRatio: 2, alignSelf: 'flex-end', width: 40 }),
          ),
      ),
    ),
  );

  it.effect('a page without a height, as tall as its content', () =>
    matchesFixture('layout-auto', (h) =>
      h.document.props(fixed).children(
        h.page
          .props({ size: [300] })
          .style({ padding: 10 })
          .children(h.view.style({ height: 40 }), h.view.style({ height: 50, margin: 5 })),
      ),
    ),
  );

  it.effect('pixels at a page dpi', () =>
    matchesFixture('layout-dpi', (h) =>
      h.document
        .props(fixed)
        .children(
          h.page
            .props({ size: ['400px', '300px'], dpi: 144 })
            .children(h.view.style({ width: '100px', height: '50px', margin: '10px' })),
        ),
    ),
  );
});

describe('layout styles', () => {
  it.effect('place children by direction, wrapping, spacing and gap', () =>
    Effect.gen(function* () {
      const placed: ReadonlyArray<readonly [Pdf.Style, ReadonlyArray<string>]> = [
        [{ flexDirection: 'row-reverse' }, ['170 0 30 10', '130 0 40 20']],
        [{ flexDirection: 'column-reverse', height: 100 }, ['0 90 30 10', '0 70 40 20']],
        [
          { flexDirection: 'row', flexWrap: 'wrap-reverse', width: 60 },
          ['0 20 30 10', '0 0 40 20'],
        ],
        [
          { flexDirection: 'row', justifyContent: 'space-around' },
          ['32.5 0 30 10', '127.5 0 40 20'],
        ],
        [
          { flexDirection: 'row', justifyContent: 'space-evenly', width: 100 },
          ['10 0 30 10', '50 0 40 20'],
        ],
        [{ flexDirection: 'row', columnGap: 15 }, ['0 0 30 10', '45 0 40 20']],
        [
          {
            flexDirection: 'row',
            flexWrap: 'wrap',
            width: 60,
            height: 100,
            alignContent: 'flex-end',
          },
          ['0 70 30 10', '0 80 40 20'],
        ],
      ];
      for (const [container, expected] of placed) {
        const pdf = yield* twoBoxesIn(container);
        assert.deepStrictEqual(filledBoxes(pdf), expected);
      }
    }),
  );

  it.effect('shrink children by flexShrink, and cap them at maxHeight', () =>
    Effect.gen(function* () {
      const whole = yield* twoBoxesIn({ flexDirection: 'row', width: 50 }, { flexShrink: 0 });
      const shrunk = yield* twoBoxesIn({ flexDirection: 'row', width: 35 }, { flexShrink: 1 });
      const capped = yield* twoBoxesIn({}, { maxHeight: 15 });
      assert.deepStrictEqual(filledBoxes(whole), ['0 0 30 10', '30 0 40 20']);
      assert.deepStrictEqual(filledBoxes(shrunk), ['0 0 15 10', '15 0 20 20']);
      assert.deepStrictEqual(filledBoxes(capped), ['0 0 30 10', '0 10 40 15']);
    }),
  );

  it.effect('grow children with flex auto, and not with flex initial', () =>
    Effect.gen(function* () {
      const auto = yield* twoBoxesIn({ height: 100 }, { flex: 'auto' });
      const initial = yield* twoBoxesIn({ height: 100 }, { flexGrow: 1, flex: 'initial' });
      assert.deepStrictEqual(filledBoxes(auto), ['0 0 30 45', '0 45 40 55']);
      assert.deepStrictEqual(filledBoxes(initial), ['0 0 30 10', '0 10 40 20']);
    }),
  );

  it.effect('take margin and padding of several values clockwise from the top', () =>
    Effect.gen(function* () {
      const margin = yield* twoBoxesIn({ flexDirection: 'row' }, { margin: '1 2 3 4' });
      const fromTopLeft = yield* twoBoxesIn({
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: '1 2 3 4',
      });
      const fromBottomLeft = yield* twoBoxesIn({
        flexDirection: 'column-reverse',
        height: 100,
        padding: '1 2 3 4',
      });
      assert.deepStrictEqual(filledBoxes(margin), ['4 1 30 10', '40 1 40 20']);
      assert.deepStrictEqual(filledBoxes(fromTopLeft), ['4 1 30 10', '158 1 40 20']);
      assert.deepStrictEqual(filledBoxes(fromBottomLeft), ['4 87 30 10', '4 67 40 20']);
    }),
  );

  it.effect('die on a border width, border radius or transform origin in an unknown unit', () =>
    Effect.gen(function* () {
      for (const [style, message] of [
        [{ borderWidth: '5em' }, 'Invalid border width: 5em'],
        [{ borderRadius: '5em' }, 'Invalid border radius: 5em'],
        [{ transformOriginX: '1em' }, 'Invalid origin offsetX: 1em'],
      ] as const) {
        yield* dies(
          renderInPage((h) => h.view.style(style)),
          message,
        );
      }
    }),
  );
});

describe('page size', () => {
  it.effect('is a name, a number, a pair or an object, in any unit', () =>
    Effect.gen(function* () {
      const sizes: ReadonlyArray<readonly [Pdf.PageSize, string]> = [
        ['A6', '0 0 297.640015 419.529999'],
        [150, '0 0 150 150'],
        [['4in', '50mm'], '0 0 288 141.732285'],
        [['10cm', '144pt'], '0 0 283.464569 144'],
        [{ width: 100, height: 50 }, '0 0 100 50'],
      ];
      for (const [size, expected] of sizes) {
        const pdf = yield* pageOf(size);
        assert.deepStrictEqual(mediaBoxes(pdf), [expected]);
      }
    }),
  );

  it.effect('dies in an unknown unit', () => dies(pageOf(['4em', 10]), 'Invalid page size: 4em'));
});

describe('zIndex', () => {
  it.effect('draws higher elements over lower ones, and negative ones under all others', () =>
    Effect.gen(function* () {
      const box = (h: Pdf.H<never>, height: number, zIndex?: number) =>
        h.view.style({
          height,
          backgroundColor: 'red',
          ...(zIndex === undefined ? {} : { zIndex }),
        });
      const pdf = yield* render((h) =>
        h.document.children(
          h.page
            .props({ size: [100, 100] })
            .children(box(h, 1, 2), box(h, 2), box(h, 3, 1), box(h, 4, -1), box(h, 5)),
        ),
      );
      const heights = filledBoxes(pdf).map((each) => Number(each.split(' ')[3]));
      assert.deepStrictEqual(heights, [4, 2, 5, 3, 1]);
    }),
  );
});

it.effect('nothing inside a hidden view is drawn', () =>
  Effect.gen(function* () {
    const pdf = yield* render((h) =>
      h.document.children(
        h.page
          .props({ size: [100, 100] })
          .children(h.view.style({ display: 'none' }).children(h.text.children('hidden'))),
      ),
    );
    assert.notInclude(pdf, 'BT\n');
  }),
);

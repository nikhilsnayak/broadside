import type { Pdf } from '@broadside/pdf';
import { PageNumber, Table } from '@broadside/pdf/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { loremTimes } from './utils/lorem.ts';
import { filledBoxes, glyphCodes, pageCount } from './utils/read.ts';
import { drawsTheSame, fixed, render, smallPage } from './utils/render.ts';

type Children = ReadonlyArray<Pdf.NoTextInput<never>>;

function drawsAsLaidOutWhole(children: (h: Pdf.H<never>) => Children, style: Pdf.Style = {}) {
  const document = (first: Pdf.Style) =>
    render((h) =>
      h.document.props(fixed).children(
        smallPage(h)
          .style({ padding: 20, fontSize: 10, ...style })
          .children(h.view.style(first), ...children(h)),
      ),
    );
  return drawsTheSame(document({}), document({ minHeight: 0 }));
}

function rows(h: Pdf.H<never>, count: number, style: Pdf.Style = {}): Children {
  return Array.from({ length: count }, (_, index) =>
    h.text.style({ ...style, fontSize: 8 + (index % 5) }).children(`row ${index}`),
  );
}

describe('laying out only what the next page needs', () => {
  it.effect('draws rows, nested rows and tables as a page laid out whole', () =>
    Effect.gen(function* () {
      yield* drawsAsLaidOutWhole((h) => rows(h, 120, { marginBottom: 3 }), { gap: 2.5 });
      yield* drawsAsLaidOutWhole((h) => [
        h.text.children(loremTimes(3)),
        h.view.children(h.view.children(...rows(h, 60)), ...rows(h, 60)),
        ...rows(h, 30),
      ]);
      yield* drawsAsLaidOutWhole((h) => [
        Table(h, {
          props: {
            columns: [{ header: 'Row', width: 40 }, { header: 'Text' }],
            rows: Array.from({ length: 80 }, (_, index) => [`${index}`, loremTimes(index % 2)]),
          },
        }),
        h.text.children('after'),
      ]);
    }),
  );

  it.effect('flows text around floats as a page laid out whole', () =>
    drawsAsLaidOutWhole((h) =>
      Array.from({ length: 12 }, (_, index) => [
        h.view
          .style({ padding: index % 4 })
          .children(
            h.view.style({ float: 'left', width: 40, height: 30 + index * 5 }),
            h.text.children(loremTimes(2)),
          ),
        h.view.style({ float: 'right', width: 50, height: 60 }),
        h.text.children(loremTimes(1)),
      ]).flat(),
    ),
  );

  it.effect('reads the content after a page to break it', () =>
    Effect.gen(function* () {
      yield* drawsAsLaidOutWhole((h) =>
        rows(h, 60).flatMap((row, index) => [
          row,
          h.text.props({ minPresenceAhead: 40 + index }).children('Heading'),
          h.view.props({ wrap: false }).style({ height: 10 + index * 3 }),
        ]),
      );
      yield* drawsAsLaidOutWhole((h) => [
        ...rows(h, 30),
        h.view.props({ break: true }).children(...rows(h, 40)),
        h.view.style({ height: 1000, backgroundColor: 'red' }),
        h.text.props({ orphans: 3, widows: 4 }).children(loremTimes(20)),
        h.view.props({ wrap: false }).children(...rows(h, 40)),
        ...rows(h, 30),
      ]);
    }),
  );

  it.effect('keeps fixed and absolute elements that come after a page', () =>
    drawsAsLaidOutWhole((h) => [
      ...rows(h, 60),
      h.text.props({ fixed: true }).children('Footer'),
      h.view.style({ position: 'absolute', top: 30, left: 5, width: 9, height: 400 }),
      ...rows(h, 60),
      h.text.props({ fixed: true }).style({ position: 'absolute', bottom: 4 }).children('Bottom'),
    ]),
  );

  it.effect('lays out the whole page when later content can move earlier content', () =>
    Effect.gen(function* () {
      const bars = (h: Pdf.H<never>, count: number) =>
        Array.from({ length: count }, () => h.view.style({ height: 20 }));
      const drawn = (last: Pdf.Style) =>
        render((h) =>
          h.document.children(
            smallPage(h).children(
              h.view.children(
                ...bars(h, 30),
                h.view.style({ height: 20, backgroundColor: 'red' }),
                ...bars(h, 30),
                h.view.style(last).children(...bars(h, 6)),
              ),
            ),
          ),
        );
      const shrunk: ReadonlyArray<readonly [Pdf.Style, string]> = [
        [{ minHeight: 118, height: 27 }, '0 24.864241 160 17.30438'],
        [{ height: '50%' }, '0 229.41806 160 20'],
        [{ rowGap: '3%' }, '0 66.419861 160 19.589149'],
      ];
      for (const [last, box] of shrunk) {
        const pdf = yield* drawn(last);
        assert.deepStrictEqual(filledBoxes(pdf), [box]);
      }
      const raised = yield* drawn({ top: -300 });
      assert.strictEqual(pageCount(raised), 5);
    }),
  );

  it.effect('splits content beside page numbers as a page laid out whole', () =>
    Effect.gen(function* () {
      const panels = (h: Pdf.H<never>): Children =>
        Array.from({ length: 14 }, () =>
          h.view
            .style({ backgroundColor: 'red', padding: 4.7, marginBottom: 5.1 })
            .children(...rows(h, 9, { marginBottom: 1.3 })),
        );
      const numbers = [
        (h: Pdf.H<never>) => PageNumber(h).style({ position: 'absolute', bottom: 8 }),
        (h: Pdf.H<never>) => PageNumber(h).style({ marginBottom: 3.3 }),
        (h: Pdf.H<never>) =>
          h.text.props({
            fixed: true,
            render: ({ pageNumber }) => (pageNumber > 2 ? loremTimes(1) : 'short'),
          }),
      ];
      for (const number of numbers) {
        for (const content of [panels, (h: Pdf.H<never>) => rows(h, 120, { marginBottom: 3.3 })]) {
          yield* drawsAsLaidOutWhole((h) => [number(h), ...content(h)], { padding: 20.3 });
          yield* drawsAsLaidOutWhole((h) => [...content(h), number(h)], { padding: 20.3 });
        }
      }
    }),
  );

  it.effect('writes page numbers over content laid out page by page', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          smallPage(h).children(
            ...Array.from({ length: 50 }, () => h.view.style({ height: 26 })),
            PageNumber(h).style({ position: 'absolute', bottom: 8 }),
          ),
        ),
      );
      const codes = Array.from('5 / 5', (character) => character.charCodeAt(0).toString(16));
      assert.strictEqual(pageCount(pdf), 5);
      assert.include(glyphCodes(pdf), codes.join(''));
    }),
  );
});

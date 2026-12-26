import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Logger from 'effect/Logger';

import { loremTimes } from './utils/lorem.ts';
import { glyphCodes, pageCount } from './utils/read.ts';
import { drawsTheSame, fixed, render, smallPage } from './utils/render.ts';

type Elements = (h: Pdf.H<never>) => ReadonlyArray<Pdf.NoTextInput<never>>;

function renderElements(elements: Elements) {
  return render((h) => h.document.props(fixed).children(smallPage(h).children(...elements(h))));
}

function limited<A>(output: (page: Pdf.PageNumbers) => A) {
  let calls = 0;
  return (page: Pdf.PageNumbers) => {
    calls += 1;
    if (calls > 30) {
      throw new Error('render is called forever');
    }
    return output(page);
  };
}

describe('render output', () => {
  it.effect('splits as the same content without render', () =>
    Effect.gen(function* () {
      const long = loremTimes(6);
      const rows = (h: Pdf.H<never>) =>
        Array.from({ length: 40 }, (_, row) => h.text.children(`row ${row}`));
      const tooTall = (h: Pdf.H<never>) => [
        h.text.children('beside'),
        h.view.props({ wrap: false }).style({ height: 400 }).children(h.text.children('tall')),
      ];
      const pairs: ReadonlyArray<readonly [Elements, Elements]> = [
        [
          (h) => [h.text.props({ render: limited(() => long) }), h.text.children(long)],
          (h) => [h.text.children(long), h.text.children(long)],
        ],
        [
          (h) => [h.view.props({ render: limited(() => rows(h)) }), h.text.children(long)],
          (h) => [h.view.children(...rows(h)), h.text.children(long)],
        ],
        [
          (h) => [
            h.text.props({ render: limited(() => long) }),
            h.text.children(long),
            h.view.props({ render: limited(() => rows(h)) }),
            h.text.children(long),
          ],
          (h) => [
            h.text.children(long),
            h.text.children(long),
            h.view.children(...rows(h)),
            h.text.children(long),
          ],
        ],
        [
          (h) => [
            h.text.props({ fixed: true, render: limited(() => 'Header') }),
            h.text.props({ render: limited(() => long) }),
            h.text.children(long),
          ],
          (h) => [
            h.text.props({ fixed: true }).children('Header'),
            h.text.children(long),
            h.text.children(long),
          ],
        ],
        [
          (h) => [
            h.text.props({
              render: limited(({ _tag, pageNumber }) =>
                _tag === 'Final' ? 'short' : `${pageNumber} ${long}`,
              ),
            }),
            h.text.children(long),
          ],
          (h) => [h.text.children(`1 ${long}`), h.text.children(long)],
        ],
        [
          (h) => [
            h.view.style({ height: 210 }),
            h.view.style({ padding: 10 }).props({ render: limited(() => rows(h).slice(0, 3)) }),
            h.text.children(long),
          ],
          (h) => [
            h.view.style({ height: 210 }),
            h.view.style({ padding: 10 }).children(...rows(h).slice(0, 3)),
            h.text.children(long),
          ],
        ],
        [
          (h) => [
            h.text.children('before'),
            h.view.props({ render: limited(() => tooTall(h)) }),
            h.text.children(long),
          ],
          (h) => [h.text.children('before'), h.view.children(...tooTall(h)), h.text.children(long)],
        ],
      ];
      for (const [drawn, written] of pairs) {
        yield* drawsTheSame(renderElements(drawn), renderElements(written));
      }
    }),
  );

  it.effect('is placed as the same content when only a bottom margin crosses the page end', () =>
    Effect.gen(function* () {
      const footer = { position: 'absolute', bottom: 0, marginBottom: 45 } as const;
      const spacer = (h: Pdf.H<never>, height: number) => h.view.style({ height });
      const card = (h: Pdf.H<never>) => [spacer(h, 235), h.text.children('card')];
      const overlapping = (h: Pdf.H<never>) =>
        h.text.style({ marginTop: -30 }).children(loremTimes(9));
      yield* drawsTheSame(
        renderElements((h) => [
          h.text.style(footer).props({ render: limited(() => 'footer') }),
          spacer(h, 250),
        ]),
        renderElements((h) => [h.text.style(footer).children('footer'), spacer(h, 250)]),
      );
      yield* drawsTheSame(
        renderElements((h) => [
          h.view.style({ marginBottom: 20 }).props({ render: limited(() => card(h)) }),
          overlapping(h),
        ]),
        renderElements((h) => [
          h.view.style({ marginBottom: 20 }).children(...card(h)),
          overlapping(h),
        ]),
      );
    }),
  );

  it.effect('ends when it holds itself again on every later page', () =>
    Effect.gen(function* () {
      const count = limited(() => undefined);
      const again = (h: Pdf.H<never>, asked: number): Pdf.NoTextInput<never> =>
        h.view.props({
          render: (page) => {
            count(page);
            return page.pageNumber > asked
              ? h.view.children(h.text.children(loremTimes(6)), again(h, page.pageNumber))
              : h.text.children('end');
          },
        });
      const pdf = yield* renderElements((h) => [again(h, 0), h.text.children(loremTimes(6))]);
      assert.strictEqual(pageCount(pdf), 3);
    }),
  );

  it.effect('gives page numbers beside or inside output that splits', () =>
    Effect.gen(function* () {
      const long = loremTimes(6);
      const total = (page: Pdf.PageNumbers) => (page._tag === 'Final' ? page.totalPages : 0);
      const drawn: Elements = (h) => [
        h.view.style({ height: 255 }),
        h.text.props({ render: limited((page) => `of ${total(page)}`) }),
        h.view.props({
          render: limited(() => [
            h.text.children(long),
            h.text.props({ render: limited((page) => `${page.pageNumber}/${total(page)}`) }),
          ]),
        }),
        h.text.children(long),
      ];
      const written: Elements = (h) => [
        h.view.style({ height: 255 }),
        h.text.children('of 4'),
        h.view.children(h.text.children(long), h.text.children('3/4')),
        h.text.children(long),
      ];
      yield* drawsTheSame(renderElements(drawn), renderElements(written));
    }),
  );

  it.effect('calls render on each page a tall view is on, and places one that never ends', () =>
    Effect.gen(function* () {
      const numbered = (style: Pdf.Style) =>
        renderElements((h) => [
          h.view
            .style(style)
            .props({ render: limited(({ pageNumber }) => h.text.children(`${pageNumber}`)) }),
          h.text.props({ render: limited(() => `after ${loremTimes(9)}`) }),
        ]);
      const pdfs = yield* Effect.all([numbered({ height: 600 }), numbered({ minHeight: 600 })], {
        concurrency: 1,
      }).pipe(Effect.provide(Logger.layer([])));
      assert.deepStrictEqual(pdfs.map(pageCount), [5, 4]);
      const [repeated = '', placed = ''] = pdfs.map(glyphCodes);
      assert.isTrue(repeated.startsWith('3132336166746572'));
      assert.isTrue(placed.startsWith('316166746572'));
    }),
  );
});

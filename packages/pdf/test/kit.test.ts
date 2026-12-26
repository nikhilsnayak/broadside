import { Pdf, PdfRender } from '@broadside/pdf';
import { List, PageNumber, Table, Watermark } from '@broadside/pdf/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import * as Component from 'effect/ui/Component';
import * as Feature from 'effect/ui/Feature';
import type * as View from 'effect/ui/View';

import { fixed, latin1, render } from './utils/render.ts';

function textOfPages(pdf: string) {
  return Array.from(pdf.matchAll(/\nstream\n([\s\S]*?)\nendstream/gu), ([, content = '']) =>
    Array.from(content.matchAll(/<([0-9a-f]+)>/gu), ([, hex = '']) =>
      Buffer.from(hex, 'hex').toString('latin1'),
    ).join(''),
  );
}

type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

class Amount extends Feature.Service<Amount>()('Amount', {
  props: Schema.Struct({}),
  events: Schema.Never,
}) {}

class Status extends Feature.Service<Status>()('Status', {
  props: Schema.Struct({}),
  events: Schema.Never,
}) {}

const Lines = Pdf.template({ name: 'Lines' }).make({
  view: (h) => {
    const columns = [{ header: 'Item' }, { header: 'Amount' }] as const;
    const amount = Amount.render(h, { key: 'amount', props: {}, fallback: () => h.view });
    const status = Status.render(h, { key: 'status', props: {}, fallback: () => h.view });

    const table = Table(h, { props: { columns, rows: [['Hosting', amount]] } });
    const mixed = Table(h, { props: { columns, rows: [[status, amount]] } });
    const list = List(h, { props: { items: ['Paid', amount, status] } });
    const plain = Table(h, { props: { columns, rows: [1, 2].map((n) => [`${n}`, null]) } });
    const services: [
      Same<View.Requirements<typeof table>, Amount>,
      Same<View.Requirements<typeof mixed>, Amount | Status>,
      Same<View.Requirements<typeof list>, Amount | Status>,
      Same<View.Requirements<typeof plain>, never>,
    ] = [true, true, true, true];
    assert.lengthOf(services, 4);

    // @ts-expect-error a cell is missing
    Table(h, { props: { columns, rows: [['a']] } });
    // @ts-expect-error there is no third column
    Table(h, { props: { columns, rows: [['a', 'b', 'c']] } });

    return h.document.children(h.page.children(table));
  },
});

const AmountLive = Pdf.template({ name: 'AmountLive' }).make({
  view: (h) => h.text('$40'),
});

describe('kit types', () => {
  it.effect('carry the services of cells and items, and ask for one cell per column', () =>
    Effect.gen(function* () {
      const bytes = yield* PdfRender.render(
        Component.provide(Lines, Amount.toLayer(AmountLive)),
        {},
        { compress: false },
      );
      assert.deepStrictEqual(textOfPages(latin1(bytes)), ['ItemAmountHosting$40']);
    }),
  );
});

describe('kit', () => {
  it.effect('Watermark is drawn on a page shorter than its text', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document
          .props(fixed)
          .children(
            h.page
              .style({ padding: 20 })
              .children(Watermark(h, { props: { text: 'DRAFT' } }), h.text('one line')),
          ),
      );
      assert.deepStrictEqual(textOfPages(pdf), ['DRAFTone line']);
    }),
  );

  it.effect("List keeps a string item's marker on the page of its text", () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.props(fixed).children(
          h.page
            .props({ size: [200, 100] })
            .style({ fontSize: 10 })
            .children(
              h.view.style({ height: 85 }),
              List(h, {
                props: { marker: '#', items: ['one two three four five six seven eight nine ten'] },
              }),
            ),
        ),
      );
      const pages = textOfPages(pdf);
      assert.strictEqual(pages.length, 2);
      assert.strictEqual(pages[0], '');
      assert.match(pages[1] ?? '', /^#one two/u);
    }),
  );

  it.effect('PageNumber writes each page over the total, or a format', () =>
    Effect.gen(function* () {
      const pages = (h: Pdf.H<never>) => [
        h.page.children(h.text('one')),
        h.page.children(h.text('two')),
      ];
      const kit = yield* render((h) =>
        h.document.props(fixed).children(
          ...pages(h).map((page) =>
            page.children(
              PageNumber(h),
              PageNumber(h, {
                props: { format: (n) => `Page ${n.pageNumber} of ${n.totalPages}` },
              }),
            ),
          ),
        ),
      );
      const plain = yield* render((h) =>
        h.document.props(fixed).children(
          ...pages(h).map((page) =>
            page.children(
              h.text.props({
                fixed: true,
                render: (n) => (n._tag === 'Final' ? `${n.pageNumber} / ${n.totalPages}` : ''),
              }),
              h.text.props({
                fixed: true,
                render: (n) =>
                  n._tag === 'Final' ? `Page ${n.pageNumber} of ${n.totalPages}` : '',
              }),
            ),
          ),
        ),
      );
      assert.strictEqual(kit, plain);
    }),
  );

  it.effect('Table without headers has no header row', () =>
    Effect.gen(function* () {
      const kit = yield* render((h) =>
        h.document.props(fixed).children(
          h.page.children(
            Table(h, {
              props: {
                columns: [{ width: 50 }, { flex: 2 }],
                rows: [
                  ['a', ''],
                  ['b', 'c'],
                ],
              },
            }),
          ),
        ),
      );
      const plain = yield* render((h) => {
        const row = (first: string, second: string) =>
          h.view
            .props({ wrap: false })
            .style({ flexDirection: 'row' })
            .children(
              h.view.style({ width: 50 }).children(h.text(first)),
              h.view.style({ flex: 2 }).children(h.text(second)),
            );
        return h.document
          .props(fixed)
          .children(h.page.children(h.view.children(row('a', ''), row('b', 'c'))));
      });
      assert.strictEqual(kit, plain);
    }),
  );

  it.effect('Watermark covers each page with a gray text, unless styled', () =>
    Effect.gen(function* () {
      const kit = yield* render((h) =>
        h.document
          .props(fixed)
          .children(
            ...[1, 2].map(() =>
              h.page.children(
                Watermark(h, { props: { text: 'DRAFT' } }),
                Watermark(h, { props: { text: 'COPY' } }).style({ fontSize: 20, color: 'red' }),
              ),
            ),
          ),
      );
      const plain = yield* render((h) => {
        const mark = (text: string, fontSize: number, color: string) =>
          h.view
            .props({ fixed: true })
            .style({
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize,
              color,
              opacity: 0.2,
            })
            .children(h.text.style({ transform: 'rotate(-45deg)' }).children(text));
        return h.document
          .props(fixed)
          .children(
            ...[1, 2].map(() =>
              h.page.children(mark('DRAFT', 72, '#888888'), mark('COPY', 20, 'red')),
            ),
          );
      });
      assert.strictEqual(kit, plain);
    }),
  );

  it.effect('List skips an item that is a hole, and its number', () =>
    Effect.gen(function* () {
      const list = (items: ReadonlyArray<string | false | null | undefined>) =>
        render((h) =>
          h.document
            .props(fixed)
            .children(
              h.page.children(List(h, { props: { marker: (index) => `${index + 1}.`, items } })),
            ),
        );
      const holed = yield* list([false, 'Sign', null, undefined, 'Pay']);
      const filled = yield* list(['Sign', 'Pay']);
      assert.strictEqual(holed, filled);
      assert.deepStrictEqual(textOfPages(filled), ['1.Sign2.Pay']);
    }),
  );

  it.effect('List repeats a string marker', () =>
    Effect.gen(function* () {
      const kit = yield* render((h) =>
        h.document
          .props(fixed)
          .children(
            h.page.children(
              List(h, { props: { marker: '-', markerWidth: 20, items: ['a', 'b'] } }),
            ),
          ),
      );
      const plain = yield* render((h) => {
        const item = (text: string) =>
          h.view
            .props({ wrap: false })
            .style({ flexDirection: 'row' })
            .children(
              h.text.style({ width: 20 }).children('-'),
              h.text.style({ flex: 1 }).children(text),
            );
        return h.document
          .props(fixed)
          .children(h.page.children(h.view.children(item('a'), item('b'))));
      });
      assert.strictEqual(kit, plain);
    }),
  );
});

import { readFileSync } from 'node:fs';

import { Pdf, PdfAssets } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Layer from 'effect/Layer';
import * as Logger from 'effect/Logger';
import * as Schema from 'effect/Schema';

import { dies, fixed, matchesFixture, render } from './utils/render.ts';

const one =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.';
const lorem = `${one} ${one}`;
const texts = (count: number) => Array.from({ length: count }, () => lorem).join(' ');

const assets = Layer.succeed(PdfAssets.Assets, {
  load: ({ uri }) =>
    Effect.sync(() =>
      readFileSync(
        new URL(`./fixtures/images/${uri.slice('https://img.test/'.length)}`, import.meta.url),
      ),
    ),
});

const page = (h: Pdf.H<never>, size: Pdf.PageSize = [200, 300]) =>
  h.page.props({ size }).style({ padding: 20, fontSize: 10 });

const shown = (page: Pdf.PageNumbers) =>
  page._tag === 'Final'
    ? `${page.pageNumber} / ${page.totalPages}`
    : `${page.pageNumber} / undefined`;

describe("react-pdf 4.9.2's page breaking", () => {
  it.effect('splits a text across pages', () =>
    matchesFixture('paging-text', (h) =>
      h.document.props(fixed).children(page(h).children(h.text.children(texts(4)))),
    ),
  );

  it.effect('keeps the padding of split pieces from before the split', () =>
    matchesFixture('paging-padding', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.text
            .style({ paddingTop: 12, paddingBottom: 8, marginBottom: 6, backgroundColor: 'yellow' })
            .children(texts(2)),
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
        page(h).children(
          h.text
            .style({
              marginTop: 10,
              marginBottom: 14,
              paddingTop: 12,
              paddingBottom: 8,
              backgroundColor: 'yellow',
            })
            .children(`${one} ${one} ${one}`),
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
        page(h).children(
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
              h.text.children(lorem),
              h.view.style({ height: 40, backgroundColor: 'green', margin: 4 }),
              h.text.children(lorem),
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
          page(h).children(
            h.text.props({ fixed: true }).style({ color: 'grey' }).children('Header'),
            h.text
              .props({ fixed: true, render: shown })
              .style({ position: 'absolute', bottom: 8, right: 20 }),
            h.view
              .props({ fixed: true, render: ({ pageNumber }) => h.text.children(`p${pageNumber}`) })
              .style({ position: 'absolute', top: 4, left: 4 }),
            h.text.children(texts(5)),
          ),
        ),
    ),
  );

  it.effect('break, wrap, minPresenceAhead, images, orphans and widows', () =>
    matchesFixture('paging-rules', (h) =>
      h.document
        .props(fixed)
        .children(
          page(h).children(
            h.text.children('first'),
            h.view.props({ break: true }).style({ height: 30, backgroundColor: 'red' }),
            h.view.style({ height: 170 }),
            h.view.props({ wrap: false }).style({ height: 60, backgroundColor: 'blue' }),
            h.view.style({ height: 120 }),
            h.text.props({ minPresenceAhead: 40 }).style({ fontSize: 14 }).children('Heading'),
            h.view.style({ height: 60, backgroundColor: 'green' }),
            h.view.style({ height: 150 }),
            h.image.props({ src: 'https://img.test/rgb8.png' }).style({ width: 120 }),
            h.text.props({ orphans: 3, widows: 4 }).children(texts(2)),
          ),
        ),
    ).pipe(Effect.provide(assets)),
  );

  it.effect('counts pages within each page element', () =>
    matchesFixture('paging-subpages', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.text.props({
            fixed: true,
            render: (p) =>
              p._tag === 'Final'
                ? `${p.pageNumber}/${p.totalPages} ${p.subPageNumber}/${p.subPageTotalPages}`
                : `${p.pageNumber}/undefined undefined/undefined`,
          }),
          h.text.children(texts(3)),
        ),
        page(h, [200, 200]).children(
          h.text.props({
            fixed: true,
            render: (p) =>
              p._tag === 'Final'
                ? `${p.subPageNumber} of ${p.subPageTotalPages}`
                : 'undefined of undefined',
          }),
          h.text.children(texts(2)),
        ),
      ),
    ),
  );

  it.effect('moves elements that break, keep whole or need presence ahead', () =>
    matchesFixture('paging-moves', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.view.props({ break: true }).style({ height: 30, backgroundColor: 'red' }),
          h.text.children('after'),
        ),
        page(h).children(
          h.text.props({ fixed: true }).children('Header'),
          h.view
            .props({ wrap: false })
            .style({ height: 250, backgroundColor: 'blue' })
            .children(h.view.style({ height: 100, backgroundColor: 'red' })),
          h.text.children('after'),
        ),
        page(h).children(
          h.view.style({ height: 230 }),
          h.text.props({ minPresenceAhead: 100 }).children('Last'),
        ),
      ),
    ),
  );

  it.effect('splits nested boxes, floats, radii, links and destinations', () =>
    matchesFixture('paging-splits', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.view
            .style({ height: 400, backgroundColor: '#ddd', padding: 5 })
            .children(
              h.view
                .style({ height: 350, backgroundColor: 'orange' })
                .children(h.text.children(texts(1))),
            ),
        ),
        page(h).children(
          h.view.children(
            h.text.style({ float: 'left', width: 80 }).children(texts(1)),
            h.text.children(texts(2)),
          ),
        ),
        page(h).children(
          h.view.style({
            height: 500,
            borderRadius: '20%',
            backgroundColor: 'green',
            borderWidth: 2,
            borderColor: 'red',
          }),
        ),
        page(h).children(
          h.link
            .props({ src: '#x' })
            .children(h.view.style({ height: 400, backgroundColor: 'yellow' })),
          h.view.props({ id: 'x' }).style({ height: 400, backgroundColor: 'red' }),
        ),
      ),
    ),
  );

  it.effect('renders flowing, growing and tall render output', () =>
    matchesFixture('paging-render', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.text.children(texts(2)),
          h.view.props({
            render: (p) =>
              h.text.children(
                `here ${p.pageNumber}/${p._tag === 'Final' ? p.totalPages : 'undefined'}`,
              ),
          }),
        ),
        page(h).children(
          h.view.style({ height: 200 }),
          h.view.props({
            render: (p) =>
              h.view.style({ height: p._tag === 'Final' ? 100 : 10, backgroundColor: 'red' }),
          }),
          h.text.children('after'),
        ),
        page(h).children(
          h.view.props({
            render: () =>
              Array.from({ length: 14 }, () => h.view.style({ height: 20, borderWidth: 1 })),
          }),
        ),
      ),
    ),
  );

  it.effect('overflows an element that never fits, and grows a page without a height', () =>
    matchesFixture('paging-overflow', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.view.style({ height: 100 }),
          h.view.props({ wrap: false }).style({ height: 400, backgroundColor: 'red' }),
          h.text.children('after'),
        ),
        h.page
          .props({ size: [200] })
          .style({ padding: 10 })
          .children(h.text.children(texts(6))),
        page(h).children(
          h.text.props({ id: 'dest' }).children(texts(3)),
          h.link.props({ src: '#dest' }).children('back'),
        ),
      ),
    ),
  );
});

const pages = (pdf: string) => pdf.match(/\/Type \/Page\n/g)?.length ?? 0;

describe('page breaking', () => {
  it.effect('logs a warning for an element that never fits', () =>
    Effect.gen(function* () {
      const logged: Array<unknown> = [];
      const logger = Logger.make(({ message }) => logged.push(message));
      yield* render((h) =>
        h.document.children(page(h).children(h.view.props({ wrap: false }).style({ height: 400 }))),
      ).pipe(Effect.provide(Logger.layer([logger])));
      assert.deepStrictEqual(logged, [
        ["Node of type view can't wrap between pages and it's bigger than available page height"],
      ]);
    }),
  );

  it.effect('places content that would move to the next page forever', () =>
    Effect.gen(function* () {
      const lines = yield* render((h) =>
        h.document.children(page(h).children(h.text.style({ lineHeight: 20 }).children(lorem))),
      );
      const margin = yield* render((h) =>
        h.document.children(
          page(h).children(h.view.style({ marginTop: 400, height: 20 }), h.text.children('after')),
        ),
      );
      assert.strictEqual(pages(lines), 12);
      assert.strictEqual(pages(margin), 2);
    }),
  );

  it.effect('keeps the size of a page that never splits, and grows one without a height', () =>
    Effect.gen(function* () {
      const logged: Array<unknown> = [];
      const logger = Logger.make(({ message }) => logged.push(message));
      const unwrapped = yield* render((h) =>
        h.document.children(
          page(h)
            .props({ wrap: false })
            .children(h.text.children(texts(4))),
        ),
      );
      const grown = yield* render((h) =>
        h.document.children(
          h.page
            .props({ size: [200] })
            .children(
              h.image.props({ src: 'https://img.test/rgb8.png' }).style({ width: 60 }),
              h.view.props({ wrap: false, break: true }).style({ height: 400 }),
              h.text.children('after'),
            ),
        ),
      ).pipe(Effect.provide([assets, Logger.layer([logger])]));
      assert.deepStrictEqual(unwrapped.match(/MediaBox [^\]]*\]/g), ['MediaBox [0 0 200 300]']);
      assert.strictEqual(pages(grown), 1);
      assert.deepStrictEqual(logged, []);
    }),
  );

  it.effect('places elements that never fit whole, with a warning', () =>
    Effect.gen(function* () {
      const logged: Array<unknown> = [];
      const logger = Logger.make(({ message }) => logged.push(message));
      const pdfs = yield* Effect.forEach(
        [
          (h: Pdf.H<never>) => h.text.style({ height: 1000 }).children('x'),
          (h: Pdf.H<never>) => h.view.style({ minHeight: 1000 }),
        ],
        (element) =>
          render((h) =>
            h.document.children(page(h).children(element(h), h.text.children('after'))),
          ),
      ).pipe(Effect.provide(Logger.layer([logger])));
      assert.deepStrictEqual(pdfs.map(pages), [3, 2]);
      assert.deepStrictEqual(logged, [
        ["Node of type text can't wrap between pages and it's bigger than available page height"],
        ["Node of type view can't wrap between pages and it's bigger than available page height"],
      ]);
    }),
  );

  it.effect('draws a render inside render output', () =>
    Effect.gen(function* () {
      const nested = yield* render((h) =>
        h.document.children(
          page(h).children(
            h.view.props({
              render: () =>
                h.view.props({
                  render: ({ pageNumber }) => h.text.children(`inner ${pageNumber}`),
                }),
            }),
          ),
        ),
      );
      const plain = yield* render((h) =>
        h.document.children(
          page(h).children(h.view.children(h.view.children(h.text.children('inner 1')))),
        ),
      );
      assert.strictEqual(nested, plain);
    }),
  );

  it.effect('fails with RenderError when render output fails', () =>
    Effect.gen(function* () {
      const Broken = Pdf.component({
        name: 'Broken',
        model: Schema.Struct({}),
        message: Schema.Never,
      }).make({
        init: () => ({}),
        update: {},
        view: () => {
          throw new Error('boom');
        },
      });
      const error = yield* Effect.flip(
        render((h) =>
          h.document.children(page(h).children(h.view.props({ render: () => Broken(h, {}) }))),
        ),
      );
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
          render((h) => h.document.children(page(h).children(h.view.props(props)))),
          `A fixed view can't set ${key}`,
        );
      }
      yield* dies(
        render((h) =>
          h.document.children(page(h).children(h.text.props({ render: () => 'x' }).children('y'))),
        ),
        'A text with render holds no children',
      );
      yield* dies(
        render((h) =>
          h.document.children(
            page(h).children(h.text.children(h.text.props({ render: () => 'x' }))),
          ),
        ),
        "A nested text can't have render",
      );
    }),
  );

  it.effect("die when render throws or returns what its element can't hold", () =>
    Effect.gen(function* () {
      yield* dies(
        render((h) =>
          h.document.children(
            page(h).children(
              h.text.props({
                render: () => {
                  throw new Error('boom');
                },
              }),
            ),
          ),
        ),
        'boom',
      );
      yield* dies(
        render((h) =>
          h.document.children(page(h).children(h.view.props({ render: () => h.page }))),
        ),
        'A view holds view, text, link, image and imageBackground elements, not page',
      );
    }),
  );
});

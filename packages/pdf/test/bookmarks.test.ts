import { readFileSync } from 'node:fs';

import { type Pdf, PdfAssets } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Layer from 'effect/Layer';

import { dies, fixed, matchesFixture, render } from './utils/render.ts';

const AssetsLayer = Layer.succeed(PdfAssets.Assets, {
  load: ({ uri }) =>
    Effect.sync(() =>
      readFileSync(
        new URL(`./fixtures/images/${uri.slice('https://img.test/'.length)}`, import.meta.url),
      ),
    ),
});

function page(h: Pdf.H<never>) {
  return h.page.props({ size: [200, 300] }).style({ padding: 20, fontSize: 10 });
}

describe("react-pdf 4.9.2's bookmarks", () => {
  it.effect('nest entries by their elements, going to them or where they say', () =>
    matchesFixture('bookmarks-tree', (h) =>
      h.document.props(fixed).children(
        page(h)
          .props({ bookmark: { title: 'Chapter 1', expanded: true } })
          .children(
            h.view
              .props({ bookmark: { title: 'Section A', expanded: true } })
              .style({ marginTop: 30, padding: 10 })
              .children(
                h.text.props({ bookmark: { title: 'Intro é' } }).children('Intro'),
                h.image
                  .props({ bookmark: { title: 'Figure' }, src: 'https://img.test/rgb8.png' })
                  .style({ width: 40 }),
              ),
            h.link
              .props({ bookmark: { title: 'Link' }, src: 'https://example.com' })
              .children('go'),
            h.view
              .props({ bookmark: { title: 'Placed', top: 50, left: 30, zoom: 2 } })
              .style({ height: 20 }),
            h.view.props({ bookmark: { title: 'Fit', fit: true } }).style({ height: 20 }),
          ),
        page(h)
          .props({ bookmark: { title: 'Chapter 2' } })
          .children(
            h.text.props({ bookmark: { title: 'Closed', expanded: false } }).children('two'),
          ),
      ),
    ).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect('add an entry once, on the first page its element is on', () =>
    matchesFixture('bookmarks-pages', (h) =>
      h.document.props({ ...fixed, pageMode: 'useThumbs' }).children(
        page(h)
          .props({ bookmark: { title: 'Long' } })
          .children(
            h.view.style({ height: 200 }),
            h.view
              .props({ bookmark: { title: 'Split' } })
              .style({ height: 300, backgroundColor: 'red' })
              .children(
                h.view.props({ bookmark: { title: 'Inside' } }).style({ height: 50 }),
                h.view.style({ height: 200 }),
                h.view.props({ bookmark: { title: 'Later' } }).style({ height: 20 }),
              ),
          ),
        page(h).children(
          h.text.children('no page bookmark'),
          h.view.props({ bookmark: { title: 'Orphan' } }),
        ),
      ),
    ),
  );
});

interface Entry {
  readonly title: string;
  readonly dest: string;
  readonly children: ReadonlyArray<Entry>;
}

function outline(pdf: string): ReadonlyArray<Entry> {
  const objects = new Map(
    Array.from(pdf.matchAll(/(\d+) 0 obj\n<<\n([\s\S]*?)\n>>\nendobj/gu), (m) => [
      m[1],
      m[2] ?? '',
    ]),
  );
  const field = (body: string | undefined, key: string) =>
    body?.match(new RegExp(`/${key} (\\d+) 0 R`, 'u'))?.[1];
  const items = (first: string | undefined): ReadonlyArray<Entry> => {
    const body = first === undefined ? undefined : objects.get(first);
    if (body === undefined) {
      return [];
    }
    return [
      {
        title: body.match(/\/Title \((.*)\)/u)?.[1] ?? '',
        dest: destOf(body),
        children: items(field(body, 'First')),
      },
      ...items(field(body, 'Next')),
    ];
  };
  const kids = Array.from(
    [...objects.values()]
      .find((body) => body.includes('/Type /Pages'))
      ?.match(/\/Kids \[(.*)\]/u)?.[1]
      ?.matchAll(/(\d+) 0 R/gu) ?? [],
    (m) => m[1],
  );
  const destOf = (body: string) => {
    const [, id, rest] = body.match(/\/Dest \[(\d+) 0 R (.*)\]/u) ?? [];
    return `p${kids.indexOf(id)} ${rest}`;
  };
  const catalog = [...objects.values()].find((body) => body.includes('/Type /Catalog'));
  return items(field(objects.get(field(catalog, 'Outlines') ?? ''), 'First'));
}

describe('bookmarks', () => {
  it.effect('go to a nested text, honor a zero top, and add a split or fixed element once', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          page(h).children(
            h.text.props({ fixed: true, bookmark: { title: 'Header' } }).children('header'),
            h.view
              .style({ padding: 10 })
              .children(
                h.text.children(
                  'see ',
                  h.text.props({ bookmark: { title: 'Nested' } }).children('nested'),
                ),
              ),
            h.view.props({ bookmark: { title: 'Top', top: 0, left: 0 } }),
            h.text
              .props({ bookmark: { title: 'Long' } })
              .children(Array.from({ length: 60 }, () => 'words that wrap').join(' ')),
          ),
        ),
      );
      assert.isAbove(pdf.match(/\/Type \/Page\n/gu)?.length ?? 0, 1);
      assert.deepStrictEqual(outline(pdf), [
        { title: 'Header', dest: 'p0 /XYZ 20 280 0', children: [] },
        { title: 'Nested', dest: 'p0 /XYZ 10 290 0', children: [] },
        { title: 'Top', dest: 'p0 /XYZ 0 300 0', children: [] },
        { title: 'Long', dest: 'p0 /XYZ 20 238 0', children: [] },
      ]);
    }),
  );

  it.effect('nest render output under the bookmark around it', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          page(h)
            .props({ bookmark: { title: 'Page' } })
            .children(
              h.view.props({
                render: ({ pageNumber }) =>
                  h.text.props({ bookmark: { title: `Page ${pageNumber}` } }).children('x'),
              }),
            ),
        ),
      );
      assert.deepStrictEqual(
        outline(pdf).map(({ title, children }) => [title, children.map((child) => child.title)]),
        [['Page', ['Page 1']]],
      );
    }),
  );

  it.effect('nest under inline links, links holding elements and render texts', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          page(h).children(
            h.text.children(
              'see ',
              h.link.props({ src: '#a', bookmark: { title: 'Inline' } }).children('here'),
            ),
            h.link
              .props({ src: 'https://example.com', bookmark: { title: 'Outer' } })
              .children(h.view.props({ bookmark: { title: 'Inner' } }).style({ height: 10 })),
            h.view.props({ bookmark: { title: 'Around' } }).children(
              h.text.props({
                render: () => [
                  'a ',
                  h.text.props({ bookmark: { title: 'Rendered' } }).children('b'),
                ],
              }),
            ),
          ),
        ),
      );
      assert.deepStrictEqual(
        outline(pdf).map(({ title, children }) => [title, children.map((child) => child.title)]),
        [
          ['Inline', []],
          ['Outer', ['Inner']],
          ['Around', ['Rendered']],
        ],
      );
    }),
  );

  it.effect('add render output entries on each page, as siblings', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          page(h).children(
            h.view.props({
              fixed: true,
              render: ({ pageNumber }) =>
                h.text.props({ bookmark: { title: `Page ${pageNumber}` } }).children('x'),
            }),
            h.view.style({ height: 600 }),
          ),
        ),
      );
      assert.deepStrictEqual(
        outline(pdf).map(({ title, dest }) => [title, dest.slice(0, 2)]),
        [
          ['Page 1', 'p0'],
          ['Page 2', 'p1'],
          ['Page 3', 'p2'],
        ],
      );
    }),
  );

  it.effect('skip a bookmark that is false or null, as react-pdf does', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          page(h).children(
            h.view.props({ bookmark: false as unknown as Pdf.Bookmark }),
            h.view.props({ bookmark: null as unknown as Pdf.Bookmark }),
          ),
        ),
      );
      assert.notInclude(pdf, '/Outlines');
    }),
  );

  it.effect('leave the outline out without bookmarks', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) => h.document.children(page(h).children(h.text.children('x'))));
      assert.notInclude(pdf, '/Outlines');
      assert.notInclude(pdf, '/PageMode');
    }),
  );

  it.effect('die when a bookmark that fits the page sets a position', () =>
    dies(
      render((h) =>
        h.document.children(
          page(h).children(
            h.view.props({
              bookmark: { title: 'x', fit: true, top: 1 } as unknown as Pdf.Bookmark,
            }),
          ),
        ),
      ),
      "A bookmark that fits the page can't set top",
    ),
  );

  it.effect('die on a bookmark without a title', () =>
    Effect.gen(function* () {
      for (const bookmark of ['Intro', {}]) {
        yield* dies(
          render((h) =>
            h.document.children(
              page(h).children(h.view.props({ bookmark: bookmark as Pdf.Bookmark })),
            ),
          ),
          'A bookmark needs a title',
        );
      }
    }),
  );
});

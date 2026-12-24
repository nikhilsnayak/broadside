import type { Pdf } from '@broadside/pdf';
import { describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { dies, fixed, matchesFixture, render } from './utils/render.ts';

function page(h: Pdf.H<never>) {
  return h.page.props({ size: [400, 600] }).style({ padding: 20 });
}

describe("react-pdf 4.9.2's links", () => {
  it.effect('link boxes, hit slop, strings wrapped in text, transforms and default styles', () =>
    matchesFixture('link-boxes', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.link
            .props({ src: 'https://example.com/a' })
            .children(h.view.style({ width: 100, height: 30, backgroundColor: 'tomato' })),
          h.link
            .props({ src: 'https://example.com/b', hitSlop: 6 })
            .style({ marginTop: 10 })
            .children('Plain string link'),
          h.link
            .props({ src: 'https://example.com/c', hitSlop: { top: 2, left: 8 }, debug: true })
            .style({ margin: 12 })
            .children(h.text.style({ fontSize: 10 }).children('Text in a link')),
          h.view
            .style({ transform: 'rotate(30deg)', marginTop: 20 })
            .children(
              h.link
                .props({ src: 'https://example.com/d' })
                .children(h.view.style({ width: 60, height: 20, backgroundColor: 'teal' })),
            ),
          h.link
            .props({ src: 'https://example.com/e' })
            .style({ color: 'green', textDecoration: 'none' })
            .children('Mixed ', h.text.style({ fontWeight: 'bold' }).children('bold'), ' string'),
          h.link.props({ src: '' }).children('No target'),
        ),
      ),
    ),
  );

  it.effect('links inside text, nested and wrapping across lines', () =>
    matchesFixture('link-inline', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.text.style({ fontSize: 12 }).children(
            'Read ',
            h.link.props({ src: 'https://example.com/docs' }).children('the documentation'),
            ' or ',
            h.link
              .props({ src: 'https://example.com/x' })
              .style({ color: 'red' })
              .children('this ', h.text.style({ fontStyle: 'italic' }).children('nested'), ' link'),
            ' for more.',
          ),
          h.text
            .style({ fontSize: 10, color: 'gray', textDecoration: 'line-through' })
            .children(
              'Struck parent with ',
              h.link.props({ src: 'https://example.com/s' }).children('a link'),
              '.',
            ),
          h.text
            .style({ fontSize: 12, marginTop: 10 })
            .children(
              'Long ',
              h.link
                .props({ src: 'https://example.com/long' })
                .children(
                  'linked text that wraps across more than one line of the page width here and again',
                ),
            ),
        ),
      ),
    ),
  );

  it.effect('named destinations on pages, views and texts, and links to them', () =>
    matchesFixture('link-dests', (h) =>
      h.document.props(fixed).children(
        h.page
          .props({ size: [300, 300], id: 'first' })
          .style({ padding: 20 })
          .children(
            h.link.props({ src: '#second' }).children('Go to second page'),
            h.text.children('Jump to ', h.link.props({ src: '#box' }).children('the box')),
            h.view
              .props({ id: 'top' })
              .style({ marginTop: 30, height: 20, backgroundColor: 'gold' }),
          ),
        h.page
          .props({ size: [300, 300], id: 'second' })
          .style({ padding: 30 })
          .children(
            h.view
              .style({ padding: 10 })
              .children(h.view.props({ id: 'box' }).style({ height: 40, backgroundColor: 'teal' })),
            h.text.props({ id: 'para' }).children('A text with an id'),
            h.link.props({ src: '#first' }).children('Back'),
          ),
      ),
    ),
  );

  it.effect('inline link backgrounds, nested links, empty src, ids that react-pdf ignores', () =>
    matchesFixture('link-edges', (h) =>
      h.document.props(fixed).children(
        page(h)
          .props({ id: 'dup' })
          .children(
            h.text
              .style({ fontSize: 12, backgroundColor: 'yellow' })
              .children('a ', h.link.props({ src: 'https://example.com/1' }).children('b'), ' c'),
            h.text
              .style({ fontSize: 12 })
              .children(
                'x ',
                h.link
                  .props({ src: 'https://example.com/2' })
                  .style({ backgroundColor: 'yellow' })
                  .children('c'),
                ' z',
              ),
            h.text
              .style({ fontSize: 12 })
              .children(
                'y ',
                h.link
                  .props({ src: 'https://example.com/3' })
                  .style({ backgroundColor: 'yellow' })
                  .children(h.text.children('d')),
              ),
            h.text
              .style({ fontSize: 12 })
              .children(
                'w ',
                h.link
                  .props({ src: 'https://example.com/4' })
                  .children(h.text.style({ backgroundColor: 'pink' }).children('e')),
              ),
            h.link
              .props({ src: 'https://example.com/outer' })
              .style({ padding: 4 })
              .children(
                h.link
                  .props({ src: 'https://example.com/inner' })
                  .children(h.view.style({ width: 50, height: 10, backgroundColor: 'teal' })),
              ),
            h.link.props({ src: '' }).children('Empty src block'),
            h.text.children('Inline ', h.link.props({ src: '' }).children('empty src')),
            h.text
              .props({ id: 'outer-text' })
              .children(
                'Has ',
                h.text.props({ id: 'nested' }).children('nested id'),
                ' and ',
                h.link.props({ id: 'inline-link', src: '#dup' }).children('link id'),
              ),
            h.link
              .props({ src: 'https://example.com/zero', hitSlop: 0, debug: true })
              .children(h.view.style({ width: 40, height: 10, backgroundColor: 'gray' })),
            h.view.props({ id: 'dup' }).style({ height: 10, marginTop: 15 }),
          ),
      ),
    ),
  );

  it.effect('dies on a link without a src', () =>
    dies(
      render((h) => h.document.children(h.page.children(h.link as never))),
      'A link needs a src',
    ),
  );

  it.effect('dies on a link mixing strings with views, or holding a view inside a text', () =>
    Effect.gen(function* () {
      yield* dies(
        render((h) =>
          h.document.children(h.page.children(h.link.props({ src: '#a' }).children('a', h.view))),
        ),
        'A link holds strings only alongside text elements',
      );
      yield* dies(
        render((h) =>
          h.document.children(
            h.page.children(h.text.children(h.link.props({ src: '#a' }).children(h.view))),
          ),
        ),
        'A link inside a text holds strings, text, link and image elements, not view',
      );
    }),
  );
});

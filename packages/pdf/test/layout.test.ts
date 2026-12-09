import { describe, it } from '@effect/vitest';

import { fixed, matchesFixture } from './utils/render.ts';

describe("react-pdf 4.9.2's layout", () => {
  it.effect(
    'padding, margins, flex, gaps, wrapping, absolute positions, overflow and display',
    () =>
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
            h.view.style({ display: 'none', height: 40 }),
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

  it.effect('children drawn in zIndex order', () =>
    matchesFixture('layout-zindex', (h) =>
      h.document
        .props(fixed)
        .children(
          h.page
            .props({ size: [300, 300] })
            .children(
              h.view.style({ height: 10 }),
              h.view.style({ height: 20, zIndex: 1 }),
              h.view.style({ height: 30, zIndex: 3 }),
              h.view.style({ height: 40 }),
              h.view.style({ height: 50, zIndex: 2 }),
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

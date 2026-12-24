import type { Pdf } from '@broadside/pdf';
import { describe, it } from '@effect/vitest';

import { fixed, matchesFixture } from './utils/render.ts';

function page(h: Pdf.H<never>) {
  return h.page.props({ size: [400, 600] }).style({ padding: 20 });
}

describe("react-pdf 4.9.2's debug", () => {
  it.effect('views and a text with their box model, size and origin', () =>
    matchesFixture('debug-boxes', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.view
            .props({ debug: true })
            .style({ margin: 10, padding: 8, borderWidth: 2, height: 60 }),
          h.view
            .props({ debug: true })
            .style({
              flexDirection: 'row',
              marginHorizontal: '5%',
              paddingTop: 4,
              transform: 'rotate(5deg)',
            })
            .children(
              h.view.props({ debug: true }).style({ flex: 1, height: 30, marginRight: 3.5 }),
              h.view.props({ debug: true }).style({ width: 47.3, height: 22.6 }),
            ),
          h.text
            .props({ debug: true })
            .style({ fontFamily: 'Times-Roman', fontSize: 12, padding: 3 })
            .children('Debugged text'),
          h.view.props({ debug: true }).style({ height: 20 }),
        ),
      ),
    ),
  );

  it.effect('pages, labelled in the last font used', () =>
    matchesFixture('debug-page', (h) =>
      h.document.props(fixed).children(
        h.page
          .props({ debug: true, size: [200, 150] })
          .style({ padding: 10 })
          .children(h.text.style({ fontFamily: 'Courier' }).children('Courier text')),
        h.page
          .props({ debug: true, size: [200, 150] })
          .children(
            h.view
              .props({ debug: true })
              .style({ position: 'absolute', top: 0, left: 0, width: 50, height: 20 }),
          ),
      ),
    ),
  );
});

import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { fixed, matchesFixture, render } from './utils/render.ts';

const lorem =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.';

function page(h: Pdf.H<never>) {
  return h.page.props({ size: [400, 600] }).style({ padding: 20 });
}

describe("react-pdf 4.9.2's floats", () => {
  it.effect('left and right floats with text flowing around them', () =>
    matchesFixture('float-sides', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.view.style({
            float: 'left',
            width: 80,
            height: 60,
            margin: 6,
            backgroundColor: 'tomato',
          }),
          h.text.style({ fontSize: 11 }).children(lorem),
          h.view.style({
            float: 'right',
            width: 60,
            height: 90,
            marginLeft: 10,
            backgroundColor: 'teal',
          }),
          h.text.style({ fontSize: 11, textAlign: 'justify' }).children(`${lorem} ${lorem}`),
        ),
      ),
    ),
  );

  it.effect('clear below the floats on one side or both', () =>
    matchesFixture('float-clear', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.view.style({
            float: 'left',
            width: 50,
            height: 50,
            backgroundColor: 'tomato',
            marginBottom: 4,
          }),
          h.view.style({ float: 'right', width: 70, height: 80, backgroundColor: 'teal' }),
          h.view.style({ clear: 'left', height: 20, backgroundColor: 'gold' }),
          h.view.style({ clear: 'both', height: 20, backgroundColor: 'navy' }),
          h.text.style({ fontSize: 10 }).children(lorem),
        ),
      ),
    ),
  );

  it.effect('circle, ellipse and polygon shapes', () =>
    matchesFixture('float-shapes', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.view.style({
            float: 'left',
            width: 100,
            height: 100,
            borderRadius: 50,
            backgroundColor: 'tomato',
            shapeOutside: 'circle(50%)',
          }),
          h.text.style({ fontSize: 10 }).children(`${lorem} ${lorem}`),
          h.view.style({
            float: 'right',
            width: 120,
            height: 80,
            backgroundColor: 'teal',
            shapeOutside: 'ellipse(closest-side farthest-side at 60% center)',
          }),
          h.text.style({ fontSize: 10 }).children(`${lorem} ${lorem}`),
          h.view.style({
            float: 'left',
            width: 90,
            height: 90,
            backgroundColor: 'gold',
            shapeOutside: 'polygon(0 0, 100% 0, 0 100%)',
          }),
          h.text.style({ fontSize: 10 }).children(lorem),
        ),
      ),
    ),
  );

  it.effect('rounded parents grown by clearance, and percentage radii from the first layout', () =>
    matchesFixture('float-radii', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.view
            .style({ width: 300, borderRadius: 100, backgroundColor: 'teal' })
            .children(
              h.view.style({ float: 'left', width: 40, height: 80, backgroundColor: 'tomato' }),
              h.view.style({ clear: 'both', height: 20, backgroundColor: 'gold' }),
            ),
          h.view
            .style({
              width: 300,
              marginTop: 10,
              borderRadius: '50%',
              backgroundColor: 'ivory',
              padding: 4,
            })
            .children(
              h.view.style({ float: 'left', width: 60, height: 60, backgroundColor: 'tomato' }),
              h.text.style({ fontSize: 9 }).children(lorem),
            ),
        ),
      ),
    ),
  );

  it.effect('lays out an empty text after a float, where react-pdf hangs', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          page(h).children(
            h.view.style({ float: 'left', width: 40, height: 40 }),
            h.text,
            h.text.children('After'),
          ),
        ),
      );
      assert.include(pdf, '%%EOF');
    }),
  );

  it.effect('floats inside padded and narrow views, with an inset shape', () =>
    matchesFixture('float-nested', (h) =>
      h.document.props(fixed).children(
        page(h).children(
          h.view.style({ padding: 15, backgroundColor: 'ivory', marginTop: 10 }).children(
            h.view.style({
              float: 'right',
              width: 40,
              height: 40,
              backgroundColor: 'tomato',
              shapeOutside: 'inset(5 10 5pt 1in)',
            }),
            h.text.style({ fontSize: 9 }).children(lorem),
          ),
          h.view
            .style({ flexDirection: 'row', height: 120 })
            .children(
              h.view
                .style({ width: 150 })
                .children(
                  h.view.style({ float: 'left', width: 30, height: 30, backgroundColor: 'teal' }),
                  h.text.style({ fontSize: 9 }).children(lorem),
                ),
            ),
        ),
      ),
    ),
  );
});

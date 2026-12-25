import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { lorem, loremTimes } from './utils/lorem.ts';
import { fixed, largePage, matchesFixture, render } from './utils/render.ts';

describe("react-pdf 4.9.2's floats", () => {
  it.effect('left and right floats with text flowing around them', () =>
    matchesFixture('float-sides', (h) =>
      h.document.props(fixed).children(
        largePage(h).children(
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
          h.text.style({ fontSize: 11, textAlign: 'justify' }).children(loremTimes(2)),
        ),
      ),
    ),
  );

  it.effect('clear below the floats on one side or both', () =>
    matchesFixture('float-clear', (h) =>
      h.document.props(fixed).children(
        largePage(h).children(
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
        largePage(h).children(
          h.view.style({
            float: 'left',
            width: 100,
            height: 100,
            borderRadius: 50,
            backgroundColor: 'tomato',
            shapeOutside: 'circle(50%)',
          }),
          h.text.style({ fontSize: 10 }).children(loremTimes(2)),
          h.view.style({
            float: 'right',
            width: 120,
            height: 80,
            backgroundColor: 'teal',
            shapeOutside: 'ellipse(closest-side farthest-side at 60% center)',
          }),
          h.text.style({ fontSize: 10 }).children(loremTimes(2)),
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
        largePage(h).children(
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

  it.effect('floats inside padded and narrow views, with an inset shape', () =>
    matchesFixture('float-nested', (h) =>
      h.document.props(fixed).children(
        largePage(h).children(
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

describe('floats react-pdf hangs on', () => {
  it.effect('lays out an empty text after a float', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          largePage(h).children(
            h.view.style({ float: 'left', width: 40, height: 40 }),
            h.text,
            h.text.children('After'),
          ),
        ),
      );
      assert.include(pdf, '%%EOF');
    }),
  );

  it.effect('lays out a text billions of points above the bottom of a float', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          largePage(h).children(
            h.view
              .style({ flexDirection: 'column-reverse', height: 100 })
              .children(
                h.view.style({ float: 'left', width: 40, height: 40, flexShrink: 0 }),
                h.view.style({ flexBasis: 200, flexShrink: 0 }),
                ...[29.8, 75.4, 41.1].map((flexBasis) => h.view.style({ flexBasis })),
                h.text.style({ flexShrink: 0 }).children('After'),
              ),
          ),
        ),
      );
      assert.include(pdf, '%%EOF');
    }),
  );
});

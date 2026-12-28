import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawnIn, words } from '../utils/drawn.ts';
import { documents, overlaps, pick, randomFrom, several } from '../utils/random.ts';

describe('a page break', () => {
  it.effect.each(documents(100))(
    'draws no text over floats and repeated headers in random document %i',
    (seed) =>
      Effect.gen(function* () {
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [200, pageHeight] }, (h) => {
            const random = randomFrom(seed);
            const paragraph = () =>
              h.text
                .props({ orphans: pick(random, [1, 2]), widows: pick(random, [1, 2]) })
                .children(words(1 + Math.floor(random() * 50)));
            const beside = () => {
              const float = h.view.props({ wrap: random() < 0.3 }).style({
                float: pick<'left' | 'right'>(random, ['left', 'right']),
                width: 40,
                height: 20 + Math.floor(random() * pick(random, [50, 50, 140])),
                backgroundColor: 'red',
              });
              const other = h.view.props({ wrap: random() < 0.3 }).style({
                float: pick<'left' | 'right'>(random, ['left', 'right']),
                marginTop: Math.floor(random() * 100),
                width: 50,
                height: 20 + Math.floor(random() * 60),
                backgroundColor: 'red',
              });
              const late = h.view.props({ wrap: false }).style({
                float: 'left',
                width: 45,
                height: 20 + Math.floor(random() * 60),
                backgroundColor: 'red',
              });
              const after = [
                ...several(random, paragraph),
                ...pick(random, [[], [late, paragraph()]]),
              ];
              const hidden = h.view.style({
                display: 'none',
                float: pick(random, ['left', 'none']),
              });
              return h.view.style({ paddingTop: pick(random, [0, 0, 30]) }).children(
                ...pick(random, [[], [hidden]]),
                float,
                ...pick(random, [[], [other]]),
                ...after,
                pick(random, [
                  h.view.style({ clear: 'both', height: 10 }),
                  h.view
                    .props({ wrap: false })
                    .style({ clear: 'both' })
                    .children(...Array.from({ length: 8 }, () => h.text.children('word'))),
                  h.text.style({ clear: 'both' }).children(words(1 + Math.floor(random() * 20))),
                  h.view
                    .style({ flexDirection: 'row', flexWrap: 'wrap', clear: 'both' })
                    .children(
                      ...Array.from({ length: 4 }, () =>
                        h.text.style({ width: '50%' }).children('word'),
                      ),
                    ),
                ]),
              );
            };
            const lines = (count: number) =>
              Array.from({ length: count }, () => h.text.children('word'));
            const underHeader = () => {
              const count = 1 + Math.floor(random() * 40);
              return h.view.children(
                h.view.props({ fixed: true }).style({ height: 20, backgroundColor: 'red' }),
                ...lines(count),
                h.text
                  .style({
                    position: 'absolute',
                    left: 80,
                    top: 20 + 10 * Math.floor(random() * count),
                  })
                  .children('word'),
              );
            };
            return [
              h.view.style({ height: Math.floor(random() * 150) }),
              ...several(random, () => (random() < 0.7 ? beside() : underHeader())),
            ];
          }).pipe(
            Effect.map(({ layers, letters, text: starts, textByPage }) => ({
              letters,
              overlaps: overlaps(textByPage),
              end: Math.max(...starts.map(([, bottom]) => bottom)),
              covered: layers.flatMap(({ areas, starts: lines }) =>
                lines.filter(([x, bottom]) =>
                  areas.some(
                    (area) =>
                      x + 20 > area.left &&
                      x < area.right &&
                      bottom > area.top + 1 &&
                      bottom - 9 < area.bottom - 1,
                  ),
                ),
              ),
            })),
          );
        const cut = yield* drawn(200);
        const whole = yield* drawn(20_000);
        assert.deepStrictEqual(whole.covered, []);
        assert.deepStrictEqual(cut.covered, []);
        assert.strictEqual(whole.overlaps, 0);
        assert.strictEqual(cut.overlaps, 0);
        assert.isAtMost(cut.end, 180);
        assert.strictEqual(cut.letters, whole.letters);
      }),
  );
});

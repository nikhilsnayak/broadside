import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawnIn, words } from '../utils/drawn.ts';
import { documents, overlaps, pick, randomFrom, several } from '../utils/random.ts';

describe('a page break', () => {
  it.effect.each(documents(200))(
    'draws each line once beside floats in any kind of parent in random document %i',
    (seed) =>
      Effect.gen(function* () {
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [200, pageHeight] }, (h) => {
            const random = randomFrom(seed);
            const float = () =>
              h.view.props({ wrap: random() < 0.5 }).style({
                float: pick<'left' | 'right'>(random, ['left', 'right']),
                width: 25 + Math.floor(random() * 30),
                height: 15 + Math.floor(random() * 60),
                ...pick(random, [{}, {}, { bottom: 0 }, { top: '50%' }]),
              });
            const text = (width?: number) =>
              h.text
                .props({ orphans: 1, widows: 1 })
                .style({
                  width,
                  clear: pick(random, [undefined, undefined, 'both'] as const),
                  ...pick(random, [
                    {},
                    {},
                    { minHeight: 60 + Math.floor(random() * 150) },
                    { borderBottomWidth: 6 },
                    { paddingBottom: 12 },
                  ]),
                })
                .children(words(1 + Math.floor(random() * 40)));
            const column = () => {
              const placed = pick(random, [
                'flex-start',
                'flex-end',
                'center',
                'reversed',
              ] as const);
              return h.view
                .style(
                  placed === 'reversed'
                    ? { flexDirection: 'column-reverse' }
                    : { justifyContent: placed },
                )
                .children(
                  float(),
                  ...pick(random, [[], [float()]]),
                  ...several(random, () => text()),
                );
            };
            const row = () =>
              h.view
                .style({
                  flexDirection: 'row',
                  alignItems: pick(random, ['stretch', 'center', 'flex-end'] as const),
                })
                .children(float(), text(70), h.view.style({ width: 70 }).children(float(), text()));
            return [
              h.view.style({ height: Math.floor(random() * 150) }),
              ...several(random, () => pick(random, [column, column, row])()),
            ];
          });
        const cut = yield* drawn(200);
        const whole = yield* drawn(20_000);
        assert.strictEqual(overlaps(whole.textByPage), 0);
        assert.strictEqual(overlaps(cut.textByPage), 0);
        assert.isAtMost(Math.max(...cut.text.map(([, bottom]) => bottom)), 180);
        assert.isAtLeast(Math.min(...cut.text.map(([, bottom]) => bottom)), 28);
        assert.strictEqual(cut.letters, whole.letters);
      }),
  );
});

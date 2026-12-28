import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawnIn, words } from '../utils/drawn.ts';
import { documents, overlaps, pick, randomFrom, several } from '../utils/random.ts';

describe('a page break', () => {
  it.effect.each(documents(200))(
    'keeps stretched floats, wide words and tall spread boxes on the page in random document %i',
    (seed) =>
      Effect.gen(function* () {
        let tallest = 0;
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [200, pageHeight] }, (h) => {
            tallest = 0;
            const random = randomFrom(seed);
            const between = (low: number, high: number) => {
              const length = low + Math.floor(random() * (high - low));
              tallest += length;
              return length;
            };
            const float = () => {
              const height = between(15, 75);
              return h.view.props({ wrap: random() < 0.7 }).style({
                float: pick<'left' | 'right'>(random, ['left', 'right']),
                width: 25 + Math.floor(random() * 40),
                ...pick<Pdf.Style>(random, [
                  { height },
                  { height, bottom: 0 },
                  { height: '100%' },
                  { height: '50%' },
                  { top: 0, bottom: 0 },
                ]),
              });
            };
            const text = () => {
              const count = between(1, 30);
              const wide = pick(random, ['', '', 'https://example.com/invoices/2026']);
              return h.text
                .props({ orphans: 1, widows: 1 })
                .style({
                  flexShrink: 0,
                  clear: pick(random, [undefined, undefined, 'both'] as const),
                })
                .children(`${words(count)} ${wide} ${words(count)}`);
            };
            const box = () =>
              h.view
                .style({
                  justifyContent: pick(random, [
                    'flex-start',
                    'flex-end',
                    'center',
                    'space-between',
                    'space-around',
                  ] as const),
                  ...pick<Pdf.Style>(random, [
                    {},
                    {},
                    { minHeight: between(300, 900) },
                    { minHeight: between(100, 600) },
                    { paddingTop: between(0, 300) },
                  ]),
                })
                .children(
                  ...pick(random, [[], [float()], [float(), float()]]),
                  ...several(random, text),
                );
            return [h.view.style({ height: between(0, 150) }), ...several(random, box)];
          });
        const cut = yield* drawn(200);
        const whole = yield* drawn(20_000);
        const bottoms = cut.text.map(([, bottom]) => bottom);
        assert.strictEqual(overlaps(whole.textByPage), 0);
        assert.strictEqual(overlaps(cut.textByPage), 0);
        assert.isAtMost(Math.max(...bottoms), 180);
        assert.isAtLeast(Math.min(...bottoms), 28);
        assert.strictEqual(cut.letters, whole.letters);
        assert.isAtMost(Math.max(...whole.text.map(([, bottom]) => bottom)), 3 * tallest + 300);
      }),
  );
});

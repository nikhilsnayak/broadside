import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawnIn, words } from '../utils/drawn.ts';
import { documents, pick, randomFrom, several } from '../utils/random.ts';

describe('a page break', () => {
  it.effect.each(documents(200))(
    'fills every column and stretched box beside a cut in random document %i',
    (seed) =>
      Effect.gen(function* () {
        const random = randomFrom(seed);
        const count = 1 + Math.floor(random() * 2);
        const lines = Array.from({ length: count + 1 }, () => Math.floor(random() * 40) + 1);
        const { boxesByPage, text: starts } = yield* drawnIn({ size: [200, 200] }, (h) => {
          const tooTall = () =>
            h.view.children(
              h.view
                .props({ wrap: false })
                .style({ position: pick(random, ['relative', 'absolute']), height: 170 }),
            );
          const column = (length: number) => {
            const style = { width: 40, marginLeft: 4, backgroundColor: 'red' } as const;
            const kind = random();
            if (kind < 0.4) {
              return h.text
                .style({ ...style, width: 25 })
                .props({ orphans: 1, widows: 1 })
                .children(words(length));
            }
            const height = kind < 0.7 ? 10 : 40;
            return h.view
              .style(style)
              .children(
                ...Array.from({ length: Math.ceil((length * 10) / height) }, () =>
                  h.view.props({ wrap: false }).style({ height }),
                ),
                ...pick(random, [[], [], [tooTall()], [h.view.style({ display: 'none' })]]),
              );
          };
          const edges = pick<Pdf.Style>(random, [
            { top: 0, bottom: 0 },
            { top: 0, height: '100%' },
            { bottom: 0, height: '100%' },
            { height: '100%' },
          ]);
          const bar = { position: 'absolute', left: 0, width: 25, ...edges } as const;
          return [
            h.view.style({ height: Math.floor(random() * 150) }),
            h.view
              .style({ flexDirection: 'row', paddingLeft: 30, backgroundColor: 'blue' })
              .children(
                h.view
                  .style({
                    ...bar,
                    backgroundColor: 'red',
                    justifyContent: pick(random, ['flex-start', 'center', 'flex-end']),
                  })
                  .children(h.text.style({ position: 'relative' }).children('word')),
                ...lines.map(column),
              ),
          ];
        });
        for (const boxes of boxesByPage) {
          const heights = boxes.map((box) => Math.round(Number(box.split(' ')[3])));
          assert.deepStrictEqual(
            heights,
            Array.from({ length: count + 3 }, () => heights[0]),
          );
        }
        assert.isAtLeast(starts.filter(([left]) => left === 20).length, 1);
        assert.isTrue(starts.every(([, bottom]) => bottom <= 180));
      }),
  );

  it.effect.each(documents(200))(
    'draws every box and word around boxes too tall for a page in random document %i',
    (seed) =>
      Effect.gen(function* () {
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [200, pageHeight] }, (h) => {
            const random = randomFrom(seed);
            let count = 0;
            const color = () => {
              count += 1;
              return { backgroundColor: `rgb(${count}, 0, 0)` };
            };
            const lines = () =>
              h.view
                .style(color())
                .children(
                  ...Array.from({ length: 1 + Math.floor(random() * 25) }, () =>
                    h.text.children('word'),
                  ),
                );
            const tall = () =>
              h.view.props({ wrap: false }).style({ width: 30, height: 170, ...color() });
            const empty = () =>
              h.view.style({
                ...pick<Pdf.Style>(random, [
                  { padding: 5 },
                  { height: 10 },
                  { width: 20, aspectRatio: 1 },
                  { paddingBottom: 5, flexGrow: 1 },
                ]),
                ...color(),
              });
            const content = (depth: number): Pdf.NoTextInput<never> => {
              const kind = random();
              if (depth === 0 || kind < 0.5) {
                return pick(random, [lines, tall, empty, empty])();
              }
              const children = several(random, () => content(depth - 1));
              if (kind < 0.7) {
                return h.view.style(color()).children(...children);
              }
              const columns = children.map((child) => h.view.style({ width: 50 }).children(child));
              return h.view
                .style({
                  flexDirection: 'row',
                  alignItems: pick(random, ['stretch', 'flex-start', 'flex-end']),
                })
                .children(...columns);
            };
            return [
              h.view.style({ height: Math.floor(random() * 150) }),
              ...several(random, () => content(2)),
            ];
          });
        const cut = yield* drawn(200);
        const whole = yield* drawn(20_000);
        assert.deepStrictEqual(
          [...whole.colors].filter((color) => !cut.colors.has(color)),
          [],
        );
        assert.strictEqual(cut.letters, whole.letters);
      }),
  );
});

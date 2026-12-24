import { Email, EmailRender } from '@broadside/email';
import { Text } from '@broadside/email/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import type { View } from 'effect/ui';

function bodyOf(view: (h: Email.H<never>) => View.Content<never, never>) {
  return EmailRender.render(Email.template({ name: 'Probe' }).make({ view }), {}).pipe(
    Effect.map((html) => html.slice(html.indexOf('<body'), html.indexOf('</html>'))),
  );
}

describe('Text', () => {
  it.effect('is 14px on a 24px line, 16px above and below', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Text(h).children('x'));
      assert.strictEqual(
        html,
        '<body><p style="font-size:14px;line-height:24px;margin-top:16px;margin-bottom:16px">x</p></body>',
      );
    }),
  );

  it.effect('expands a margin shorthand into longhands after it', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Text(h).style({ margin: 0 }).children('x'));
      assert.strictEqual(
        html,
        '<body><p style="font-size:14px;line-height:24px;margin:0;margin-top:0;margin-bottom:0;margin-left:0;margin-right:0">x</p></body>',
      );
    }),
  );

  it.effect('works the margins out in the order the style sets them', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Text(h).style({ marginBottom: '1rem', margin: 0 }).children('x'),
      );
      assert.strictEqual(
        html,
        '<body><p style="font-size:14px;line-height:24px;margin-bottom:0;margin:0;margin-top:0;margin-left:0;margin-right:0">x</p></body>',
      );
    }),
  );

  it.effect('keeps a longhand in place, overrides a default, and writes the style last', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Text(h)
          .class('t')
          .style({ color: 'red', marginTop: 4, fontSize: 18 })
          .attr('title', 'x')
          .children('x'),
      );
      assert.strictEqual(
        html,
        '<body><p class="t" title="x" style="font-size:18px;line-height:24px;color:red;margin-top:4px;margin-bottom:16px">x</p></body>',
      );
    }),
  );

  it.effect('reads a two-value margin, and removes a default the style unsets', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Text(h).style({ margin: '1px 2px', lineHeight: undefined }).children('x'),
      );
      assert.strictEqual(
        html,
        '<body><p style="font-size:14px;margin:1px 2px;margin-top:1px;margin-right:2px;margin-bottom:1px;margin-left:2px">x</p></body>',
      );
    }),
  );

  it.effect("drops the longhands a margin it can't read leaves unset", () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Text(h).style({ marginTop: '1px', margin: '1px 2px 3px 4px 5px' }).children('x'),
      );
      assert.strictEqual(
        html,
        '<body><p style="font-size:14px;line-height:24px;margin:1px 2px 3px 4px 5px">x</p></body>',
      );
    }),
  );

  it.effect('reads a three-value margin', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Text(h).style({ margin: '1px 2px 3px' }).children('x'));
      assert.strictEqual(
        html,
        '<body><p style="font-size:14px;line-height:24px;margin:1px 2px 3px;margin-top:1px;margin-right:2px;margin-bottom:3px;margin-left:2px">x</p></body>',
      );
    }),
  );

  it.effect('gives a numeric margin px', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Text(h).style({ margin: 8 }).children('x'));
      assert.strictEqual(
        html,
        '<body><p style="font-size:14px;line-height:24px;margin:8px;margin-top:8px;margin-bottom:8px;margin-left:8px;margin-right:8px">x</p></body>',
      );
    }),
  );

  it.effect('writes a removed top margin as 16px again', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Text(h).style({ marginTop: undefined }).children('x'));
      assert.strictEqual(
        html,
        '<body><p style="font-size:14px;line-height:24px;margin-top:16px;margin-bottom:16px">x</p></body>',
      );
    }),
  );

  it.effect('works the margins out from a style set with attr', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Text(h).attr('style', 'color:red').children('x'));
      assert.strictEqual(
        html,
        '<body><p style="color:red;margin-top:16px;margin-bottom:16px">x</p></body>',
      );
    }),
  );

  it.effect('keeps CSS functions in a margin whole', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Text(h)
          .style({ margin: '0 calc(var(--gap) * 2)  4px\tclamp(1px, 2vw, 3px)' })
          .children('x'),
      );
      assert.include(
        html,
        'margin-top:0;margin-right:calc(var(--gap) * 2);margin-bottom:4px;margin-left:clamp(1px, 2vw, 3px)"',
      );
    }),
  );
});

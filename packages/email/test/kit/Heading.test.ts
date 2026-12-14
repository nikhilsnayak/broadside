import { Email, EmailRender } from '@broadside/email';
import { Heading } from '@broadside/email/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import type { View } from 'effect/ui';

const bodyOf = (view: (h: Email.H<never>) => View.Content<never, never>) =>
  EmailRender.render(
    Email.component({ name: 'Probe', model: Schema.Struct({}), message: Schema.Never }).make({
      init: () => ({}),
      update: {},
      view,
    }),
    {},
  ).pipe(Effect.map((html) => html.slice(html.indexOf('<body'), html.indexOf('</html>'))));

describe('Heading', () => {
  it.effect('is an h1 without a style', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Heading(h).children('x'));
      assert.strictEqual(html, '<body><h1>x</h1></body>');
    }),
  );

  it.effect('takes its tag from as, and margins from the shorthands in order', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Heading(h, { props: { as: 'h2', m: 10, mx: 'auto', mt: '2rem' } })
          .class('h')
          .children('x'),
      );
      assert.strictEqual(
        html,
        '<body><h2 class="h" style="margin:10px;margin-left:auto;margin-right:auto;margin-top:2rem">x</h2></body>',
      );
    }),
  );

  it.effect('lets the style override the margins in place, and add after them', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Heading(h, { props: { as: 'h3', my: 4 } })
          .style({ marginTop: 8, color: 'red' })
          .children('x'),
      );
      assert.strictEqual(
        html,
        '<body><h3 style="margin-top:8px;margin-bottom:4px;color:red">x</h3></body>',
      );
    }),
  );

  it.effect("ignores a shorthand that isn't a length, and gives a bare number px", () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Heading(h, { props: { m: 'foo', mb: '1px 2px', ml: 0 } }).children('x'),
      );
      assert.strictEqual(html, '<body><h1 style="margin-left:0px">x</h1></body>');
    }),
  );

  it.effect('reads numeric strings, negatives and bare decimals', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Heading(h, { props: { as: 'h6', mt: '10', mb: -5, ml: '.5' } }).children('x'),
      );
      assert.strictEqual(
        html,
        '<body><h6 style="margin-top:10px;margin-bottom:-5px;margin-left:.5px">x</h6></body>',
      );
    }),
  );
});

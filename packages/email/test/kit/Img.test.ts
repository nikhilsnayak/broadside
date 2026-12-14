import { Email, EmailRender } from '@broadside/email';
import { Img } from '@broadside/email/kit';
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

describe('Img', () => {
  it.effect('is a block without a border, with an empty alt', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Img(h).attr('src', 'https://example.com/a.png'));
      assert.strictEqual(
        html,
        '<body><img alt="" src="https://example.com/a.png" style="display:block;outline:none;border:none;text-decoration:none"/></body>',
      );
    }),
  );

  it.effect('writes alt, height, src, style and width last, in that order', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Img(h)
          .attr('title', 't')
          .attr('src', 'https://example.com/a.png')
          .attr('width', '100')
          .attr('height', '50')
          .attr('alt', 'Logo')
          .style({ borderRadius: 4, display: 'inline' })
          .class('i'),
      );
      assert.strictEqual(
        html,
        '<body><img title="t" class="i" alt="Logo" height="50" src="https://example.com/a.png" style="display:inline;outline:none;border:none;text-decoration:none;border-radius:4px" width="100"/></body>',
      );
    }),
  );

  it.effect('removes a default the style unsets', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Img(h).attr('src', 'https://example.com/a.png').style({ display: '' }),
      );
      assert.strictEqual(
        html,
        '<body><img alt="" src="https://example.com/a.png" style="outline:none;border:none;text-decoration:none"/></body>',
      );
    }),
  );

  it.effect('keeps an empty alt, and writes no src without one', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Img(h).attr('alt', ''));
      assert.strictEqual(
        html,
        '<body><img alt="" style="display:block;outline:none;border:none;text-decoration:none"/></body>',
      );
    }),
  );
});

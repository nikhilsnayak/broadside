import { Email, EmailRender } from '@broadside/email';
import { Link } from '@broadside/email/kit';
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

describe('Link', () => {
  it.effect('is blue, without an underline, and opens in a new tab', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Link(h).attr('href', 'https://example.com').children('x'));
      assert.strictEqual(
        html,
        '<body><a href="https://example.com" style="color:#067df7;text-decoration-line:none" target="_blank">x</a></body>',
      );
    }),
  );

  it.effect('lets the style and target override their defaults, written last', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Link(h)
          .attr('href', 'https://example.com')
          .attr('target', '_self')
          .style({ fontSize: 12, color: 'red' })
          .class('l')
          .attr('title', 't')
          .children('x'),
      );
      assert.strictEqual(
        html,
        '<body><a href="https://example.com" class="l" title="t" style="color:red;text-decoration-line:none;font-size:12px" target="_self">x</a></body>',
      );
    }),
  );

  it.effect('removes a default the style unsets', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Link(h).attr('href', 'https://example.com').style({ color: undefined }).children('x'),
      );
      assert.strictEqual(
        html,
        '<body><a href="https://example.com" style="text-decoration-line:none" target="_blank">x</a></body>',
      );
    }),
  );
});

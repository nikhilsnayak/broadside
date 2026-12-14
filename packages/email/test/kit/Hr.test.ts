import { Email, EmailRender } from '@broadside/email';
import { Hr } from '@broadside/email/kit';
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

describe('Hr', () => {
  it.effect('is a full-width grey top border', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Hr(h));
      assert.strictEqual(
        html,
        '<body><hr style="width:100%;border:none;border-color:transparent;border-top:1px solid #eaeaea"/></body>',
      );
    }),
  );

  it.effect('lets the style override its defaults in place, and writes it last', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Hr(h).style({ borderTop: '2px solid red', margin: 0 }).class('h').id('i'),
      );
      assert.strictEqual(
        html,
        '<body><hr class="h" id="i" style="width:100%;border:none;border-color:transparent;border-top:2px solid red;margin:0"/></body>',
      );
    }),
  );

  it.effect('removes a default the style unsets', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Hr(h).style({ borderTop: undefined, borderColor: false }));
      assert.strictEqual(html, '<body><hr style="width:100%;border:none"/></body>');
    }),
  );
});

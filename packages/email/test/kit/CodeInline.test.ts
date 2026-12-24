import { Email, EmailRender } from '@broadside/email';
import { CodeInline } from '@broadside/email/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import type { View } from 'effect/ui';

function bodyOf(view: (h: Email.H<never>) => View.Content<never, never>) {
  return EmailRender.render(Email.template({ name: 'Probe' }).make({ view }), {}).pipe(
    Effect.map((html) => html.slice(html.indexOf('<body'), html.indexOf('</html>'))),
  );
}

describe('CodeInline', () => {
  it.effect('is a code element', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => CodeInline(h).class('c').children('x'));
      assert.strictEqual(html, '<body><code class="c">x</code></body>');
    }),
  );
});

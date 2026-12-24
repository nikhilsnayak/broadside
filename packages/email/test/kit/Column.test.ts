import { Email, EmailRender } from '@broadside/email';
import { Column, Row } from '@broadside/email/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import type { View } from 'effect/ui';

function bodyOf(view: (h: Email.H<never>) => View.Content<never, never>) {
  return EmailRender.render(Email.template({ name: 'Probe' }).make({ view }), {}).pipe(
    Effect.map((html) => html.slice(html.indexOf('<body'), html.indexOf('</html>'))),
  );
}

describe('Column', () => {
  it.effect("writes a column's style after its other attributes", () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Row(h).children(
          Column(h).style({ padding: 2 }).attr('title', 't').attr('align', 'right').children('a'),
        ),
      );
      assert.strictEqual(
        html,
        '<body><table align="center" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation"><tbody style="width:100%"><tr style="width:100%"><td title="t" align="right" style="padding:2px">a</td></tr></tbody></table></body>',
      );
    }),
  );
  it.effect('is a cell on its own', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Column(h).children('a'));
      assert.strictEqual(html, '<body><td>a</td></body>');
    }),
  );
});

import { Email, EmailRender } from '@broadside/email';
import { Column, Row } from '@broadside/email/kit';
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

describe('Row', () => {
  it.effect('puts the columns in one full-width row', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Row(h).children(Column(h).children('a')));
      assert.strictEqual(
        html,
        '<body><table align="center" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation"><tbody style="width:100%"><tr style="width:100%"><td>a</td></tr></tbody></table></body>',
      );
    }),
  );

  it.effect('gives the table the whole style, and lets attributes override the defaults', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Row(h)
          .style({ color: 'red', padding: 4 })
          .class('r')
          .attr('align', 'left')
          .children(
            Column(h).style({ width: '50%' }).class('c').children('a'),
            Column(h).children('b'),
          ),
      );
      assert.strictEqual(
        html,
        '<body><table align="left" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation" class="r" style="color:red;padding:4px"><tbody style="width:100%"><tr style="width:100%"><td class="c" style="width:50%">a</td><td>b</td></tr></tbody></table></body>',
      );
    }),
  );

  it.effect('writes a row without columns', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Row(h));
      assert.strictEqual(
        html,
        '<body><table align="center" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation"><tbody style="width:100%"><tr style="width:100%"></tr></tbody></table></body>',
      );
    }),
  );
});

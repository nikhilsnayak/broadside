import { Email, EmailRender } from '@broadside/email';
import { Container } from '@broadside/email/kit';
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

describe('Container', () => {
  it.effect('is a centred presentation table, 37.5em wide at most', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Container(h).children('x'));
      assert.strictEqual(
        html,
        '<body><table align="center" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation" style="max-width:37.5em"><tbody><tr style="width:100%"><td>x</td></tr></tbody></table></body>',
      );
    }),
  );

  it.effect('gives the cell the padding, and the table the rest of the style', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Container(h)
          .style({ color: 'red', paddingTop: 10, maxWidth: 600, padding: 4 })
          .class('c')
          .id('i')
          .children('x'),
      );
      assert.strictEqual(
        html,
        '<body><table align="center" width="100%" class="c" id="i" border="0" cellPadding="0" cellSpacing="0" role="presentation" style="max-width:600px;color:red"><tbody><tr style="width:100%"><td style="padding-top:10px;padding:4px">x</td></tr></tbody></table></body>',
      );
    }),
  );

  it.effect('takes the cell class, and attributes over its defaults, in place', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Container(h, { props: { tdClassName: 'inner' } })
          .attr('width', '50%')
          .attr('border', '1')
          .children('x'),
      );
      assert.strictEqual(
        html,
        '<body><table align="center" width="50%" border="0" cellPadding="0" cellSpacing="0" role="presentation" style="max-width:37.5em"><tbody><tr style="width:100%"><td class="inner">x</td></tr></tbody></table></body>',
      );
    }),
  );

  it.effect('removes the max-width the style unsets', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Container(h).style({ maxWidth: undefined }).children('x'));
      assert.strictEqual(
        html,
        '<body><table align="center" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation"><tbody><tr style="width:100%"><td>x</td></tr></tbody></table></body>',
      );
    }),
  );
});

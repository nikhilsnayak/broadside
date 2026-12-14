import { Email, EmailRender } from '@broadside/email';
import { Section } from '@broadside/email/kit';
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

describe('Section', () => {
  it.effect('is a centred presentation table with one cell', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Section(h).children('x'));
      assert.strictEqual(
        html,
        '<body><table align="center" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation"><tbody><tr><td>x</td></tr></tbody></table></body>',
      );
    }),
  );

  it.effect(
    'gives the cell the padding and its class, and lets attributes override the defaults',
    () =>
      Effect.gen(function* () {
        const html = yield* bodyOf((h) =>
          Section(h, { props: { tdClassName: 'inner' } })
            .style({ color: 'red', paddingTop: 10, padding: 4 })
            .class('s')
            .id('i')
            .attr('border', '1')
            .children('x'),
        );
        assert.strictEqual(
          html,
          '<body><table align="center" width="100%" border="1" cellPadding="0" cellSpacing="0" role="presentation" class="s" id="i" style="color:red"><tbody><tr><td class="inner" style="padding-top:10px;padding:4px">x</td></tr></tbody></table></body>',
        );
      }),
  );

  it.effect('keeps vendor padding properties on the table', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Section(h)
          .style({
            maxWidth: '600px',
            msoPaddingAlt: '0',
            paddingLeft: 3,
            margin: '0 auto',
            WebkitPaddingStart: 1,
          })
          .children('x'),
      );
      assert.strictEqual(
        html,
        '<body><table align="center" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation" style="max-width:600px;mso-padding-alt:0;margin:0 auto;-webkit-padding-start:1px"><tbody><tr><td style="padding-left:3px">x</td></tr></tbody></table></body>',
      );
    }),
  );
});

import { Email, EmailRender } from '@broadside/email';
import { Body } from '@broadside/email/kit';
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

describe('Body', () => {
  it.effect('puts the children in a full-width cell, with ltr and en by default', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => Body(h).children('x'));
      assert.strictEqual(
        html,
        '<body dir="ltr" lang="en"><table border="0" width="100%" cellPadding="0" cellSpacing="0" role="presentation" align="center"><tbody><tr><td dir="ltr" lang="en">x</td></tr></tbody></table></body>',
      );
    }),
  );

  it.effect('gives the cell the style, and the body its background and spacing reset', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Body(h)
          .style({
            backgroundColor: '#fff',
            color: 'red',
            margin: 10,
            paddingTop: 4,
            fontFamily: 'Arial',
          })
          .class('b')
          .id('i')
          .children('x'),
      );
      assert.strictEqual(
        html,
        '<body class="b" id="i" dir="ltr" lang="en" style="background-color:#fff;margin:0;padding-top:0"><table border="0" width="100%" cellPadding="0" cellSpacing="0" role="presentation" align="center"><tbody><tr><td dir="ltr" lang="en" style="background-color:#fff;color:red;margin:10px;padding-top:4px;font-family:Arial">x</td></tr></tbody></table></body>',
      );
    }),
  );

  it.effect('takes dir and lang, in place', () =>
    Effect.gen(function* () {
      const rtl = yield* bodyOf((h) =>
        Body(h).attr('dir', 'rtl').attr('lang', 'ar').style({ background: 'blue' }).children('x'),
      );
      assert.strictEqual(
        rtl,
        '<body dir="rtl" lang="ar" style="background:blue"><table border="0" width="100%" cellPadding="0" cellSpacing="0" role="presentation" align="center"><tbody><tr><td dir="rtl" lang="ar" style="background:blue">x</td></tr></tbody></table></body>',
      );
      const ordered = yield* bodyOf((h) =>
        Body(h).id('first').attr('dir', 'rtl').class('c').children('x'),
      );
      assert.strictEqual(
        ordered,
        '<body id="first" dir="rtl" class="c" lang="en"><table border="0" width="100%" cellPadding="0" cellSpacing="0" role="presentation" align="center"><tbody><tr><td dir="rtl" lang="en">x</td></tr></tbody></table></body>',
      );
    }),
  );

  it.effect("writes the body style in a fixed order, not the caller's", () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Body(h)
          .attr('title', 't')
          .style({
            marginTop: 5,
            backgroundColor: '#fff',
            background: 'red',
            paddingLeft: 1,
            margin: 2,
          })
          .children('x'),
      );
      assert.strictEqual(
        html,
        '<body title="t" dir="ltr" lang="en" style="background:red;background-color:#fff;margin:0;margin-top:0;padding-left:0"><table border="0" width="100%" cellPadding="0" cellSpacing="0" role="presentation" align="center"><tbody><tr><td dir="ltr" lang="en" style="margin-top:5px;background-color:#fff;background:red;padding-left:1px;margin:2px">x</td></tr></tbody></table></body>',
      );
    }),
  );
});

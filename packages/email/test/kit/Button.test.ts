import { Email, EmailRender } from '@broadside/email';
import { Button } from '@broadside/email/kit';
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

describe('Button', () => {
  it.effect('is an inline-block link with empty Outlook spacing', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Button(h).attr('href', 'https://example.com').children('Go'),
      );
      assert.strictEqual(
        html,
        '<body><a href="https://example.com" style="line-height:100%;text-decoration:none;display:inline-block;max-width:100%;mso-padding-alt:0px" target="_blank"><span><!--[if mso]><i style="mso-font-width:0%;mso-text-raise:0px" hidden=""></i><![endif]--></span><span style="max-width:100%;display:inline-block;line-height:120%;mso-padding-alt:0px">Go</span><span><!--[if mso]><i style="mso-font-width:0%" hidden="">\u200B</i><![endif]--></span></a></body>',
      );
    }),
  );

  it.effect('writes the padding as longhands, and sizes the Outlook spacing from it', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Button(h)
          .attr('href', 'https://example.com')
          .style({ padding: '12px 20px', backgroundColor: '#000', color: '#fff' })
          .class('b')
          .children('Go'),
      );
      assert.strictEqual(
        html,
        '<body><a href="https://example.com" class="b" style="line-height:100%;text-decoration:none;display:inline-block;max-width:100%;mso-padding-alt:0px;padding:12px 20px;background-color:#000;color:#fff;padding-top:12px;padding-right:20px;padding-bottom:12px;padding-left:20px" target="_blank"><span><!--[if mso]><i style="mso-font-width:500%;mso-text-raise:18px" hidden="">\u200A\u200A</i><![endif]--></span><span style="max-width:100%;display:inline-block;line-height:120%;mso-padding-alt:0px;mso-text-raise:9px">Go</span><span><!--[if mso]><i style="mso-font-width:500%" hidden="">\u200A\u200A\u200B</i><![endif]--></span></a></body>',
      );
    }),
  );

  it.effect('converts em and pt longhands to px, and keeps a set target', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Button(h)
          .attr('href', 'https://example.com')
          .attr('target', '_self')
          .style({ paddingTop: '1em', paddingLeft: 30, paddingBottom: '9pt', lineHeight: 2 })
          .children('Go'),
      );
      assert.strictEqual(
        html,
        '<body><a href="https://example.com" style="line-height:2;text-decoration:none;display:inline-block;max-width:100%;mso-padding-alt:0px;padding-top:16px;padding-left:30px;padding-bottom:12px" target="_self"><span><!--[if mso]><i style="mso-font-width:500%;mso-text-raise:21px" hidden="">\u200A\u200A\u200A</i><![endif]--></span><span style="max-width:100%;display:inline-block;line-height:120%;mso-padding-alt:0px;mso-text-raise:9px">Go</span><span><!--[if mso]><i style="mso-font-width:0%" hidden="">\u200B</i><![endif]--></span></a></body>',
      );
    }),
  );

  it.effect("leaves a side it can't read, and takes a percentage of 600px", () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Button(h)
          .attr('href', 'https://example.com')
          .style({ padding: 'calc(1px + 2px) 10%' })
          .children('Go'),
      );
      assert.strictEqual(
        html,
        '<body><a href="https://example.com" style="line-height:100%;text-decoration:none;display:inline-block;max-width:100%;mso-padding-alt:0px;padding:calc(1px + 2px) 10%;padding-right:60px;padding-left:60px" target="_blank"><span><!--[if mso]><i style="mso-font-width:500%;mso-text-raise:0px" hidden="">\u200A\u200A\u200A\u200A\u200A\u200A</i><![endif]--></span><span style="max-width:100%;display:inline-block;line-height:120%;mso-padding-alt:0px">Go</span><span><!--[if mso]><i style="mso-font-width:500%" hidden="">\u200A\u200A\u200A\u200A\u200A\u200A\u200B</i><![endif]--></span></a></body>',
      );
    }),
  );

  it.effect('reads the padding in the order the style sets it', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Button(h)
          .attr('href', 'https://example.com')
          .style({ paddingLeft: 5, padding: 8 })
          .children('Go'),
      );
      assert.strictEqual(
        html,
        '<body><a href="https://example.com" style="line-height:100%;text-decoration:none;display:inline-block;max-width:100%;mso-padding-alt:0px;padding-left:8px;padding:8px;padding-top:8px;padding-right:8px;padding-bottom:8px" target="_blank"><span><!--[if mso]><i style="mso-font-width:400%;mso-text-raise:12px" hidden="">\u200A</i><![endif]--></span><span style="max-width:100%;display:inline-block;line-height:120%;mso-padding-alt:0px;mso-text-raise:6px">Go</span><span><!--[if mso]><i style="mso-font-width:400%" hidden="">\u200A\u200B</i><![endif]--></span></a></body>',
      );
    }),
  );

  it.effect('leaves the sides an unreadable value repeats to', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Button(h)
          .attr('href', 'https://example.com')
          .style({ padding: '4px var(--x)' })
          .children('Go'),
      );
      assert.strictEqual(
        html,
        '<body><a href="https://example.com" style="line-height:100%;text-decoration:none;display:inline-block;max-width:100%;mso-padding-alt:0px;padding:4px var(--x);padding-top:4px;padding-bottom:4px" target="_blank"><span><!--[if mso]><i style="mso-font-width:0%;mso-text-raise:6px" hidden=""></i><![endif]--></span><span style="max-width:100%;display:inline-block;line-height:120%;mso-padding-alt:0px;mso-text-raise:3px">Go</span><span><!--[if mso]><i style="mso-font-width:0%" hidden="">\u200B</i><![endif]--></span></a></body>',
      );
    }),
  );

  it.effect('leaves an unreadable side after readable ones', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) =>
        Button(h)
          .attr('href', 'https://example.com')
          .style({ padding: '1px 2px calc(1px + 1px)' })
          .children('Go'),
      );
      assert.strictEqual(
        html,
        '<body><a href="https://example.com" style="line-height:100%;text-decoration:none;display:inline-block;max-width:100%;mso-padding-alt:0px;padding:1px 2px calc(1px + 1px);padding-top:1px;padding-right:2px;padding-left:2px" target="_blank"><span><!--[if mso]><i style="mso-font-width:100%;mso-text-raise:0.75px" hidden="">\u200A</i><![endif]--></span><span style="max-width:100%;display:inline-block;line-height:120%;mso-padding-alt:0px">Go</span><span><!--[if mso]><i style="mso-font-width:100%" hidden="">\u200A\u200B</i><![endif]--></span></a></body>',
      );
    }),
  );
});

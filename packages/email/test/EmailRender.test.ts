import { Email, EmailHead, EmailRender } from '@broadside/email';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Layer from 'effect/Layer';
import * as Schema from 'effect/Schema';
import * as Component from 'effect/ui/Component';
import * as Feature from 'effect/ui/Feature';
import * as Head from 'effect/ui/Head';
import * as UiSchema from 'effect/ui/UiSchema';

import { template } from './utils/render.ts';

function pad(count: number) {
  return ' ‌​‍﻿'.repeat(count);
}

const reactEmail = {
  minimal: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/></head><body><p>x</p></body></html>`,
  previewTitle: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/><meta name="description" content="d"/><title>Your order has shipped</title><style>
    @font-face {
      font-family: 'Roboto';
      font-style: normal;
      font-weight: 700;
      mso-font-alt: 'Arial';
      src: url(https://example.com/r.woff2) format('woff2');
    }

    * {
      font-family: 'Roboto', Arial, sans-serif;
    }
  </style><style>.a{color:red}</style></head><body style="background-color:#fff"><div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0" data-skip-in-text="true">Your order has shipped<div>${pad(178)}</div></div><p>Tom &amp; &quot;Jerry&quot; said it&#x27;s 5 &lt; 6 &gt; 4</p></body></html>`,
  titleNoPreviewTitle: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="rtl" lang="fr"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/><title>Order</title><style>
    @font-face {
      font-family: 'Inter';
      font-style: normal;
      font-weight: 400;
      mso-font-alt: 'Verdana';
      
    }

    * {
      font-family: 'Inter', Verdana;
    }
  </style></head><body><div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0" data-skip-in-text="true">Hidden<div>${pad(194)}</div></div><p>x</p></body></html>`,
  longPreview: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/><title>yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy</title></head><body><div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0" data-skip-in-text="true">yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy</div><p>x</p></body></html>`,
  elements: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/></head><body><table align="center" width="100%" cellPadding="0" cellSpacing="0" role="presentation" style="max-width:600px;margin:0 auto"><tbody><tr><td valign="top" style="padding:0;line-height:1.5;font-size:14px;opacity:0.5;-webkit-text-size-adjust:100%;mso-padding-alt:0px;color:red"><a href="https://example.com?a=1&amp;b=2" target="_blank" style="text-decoration:none">Link</a><br/><img alt="Logo" src="https://example.com/l.png" width="48" height="48"/><hr style="border:none"/></td></tr></tbody></table></body></html>`,
  titleAndMeta: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/><title>Tom &amp; Jerry&#x27;s &quot;show&quot;</title><meta name="description" content="a &quot;b&quot; &amp; c&#x27;s"/><meta property="og:title" content="OG"/></head><body><p>x</p></body></html>`,
  attributeRules: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/></head><body><a href="" title="a &quot;b&quot; &amp; c&#x27;s &lt;d&gt;">a</a><img alt="none"/><p data-ok="y">p</p></body></html>`,
};

function rendered(...args: Parameters<typeof template>) {
  return EmailRender.render(template(...args), {});
}

describe("react-email's output", () => {
  it.effect('a bare email', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) => h.body(h.p('x')));
      assert.strictEqual(html, reactEmail.minimal);
    }),
  );

  it.effect('meta, a web font, a style, the preview as title, and escaped text', () =>
    Effect.gen(function* () {
      const html = yield* rendered(
        (h) =>
          h.body
            .style({ backgroundColor: '#fff' })
            .children(h.p(`Tom & "Jerry" said it's 5 < 6 > 4`)),
        () => [
          EmailHead.meta({ name: 'description', content: 'd' }),
          EmailHead.font({
            fontFamily: 'Roboto',
            fallbackFontFamily: ['Arial', 'sans-serif'],
            webFont: { url: 'https://example.com/r.woff2', format: 'woff2' },
            fontWeight: 700,
          }),
          EmailHead.style('.a{color:red}'),
          EmailHead.preview('Your order has shipped'),
        ],
      );
      assert.strictEqual(html, reactEmail.previewTitle);
    }),
  );

  it.effect('a title, lang and dir, a font without a web font, and a preview off the title', () =>
    Effect.gen(function* () {
      const html = yield* rendered(
        (h) => h.body(h.p('x')),
        () => [
          EmailHead.lang('fr'),
          EmailHead.dir('rtl'),
          Head.title('Order'),
          EmailHead.font({ fontFamily: 'Inter', fallbackFontFamily: 'Verdana' }),
          EmailHead.preview('Hidden', { useTitleTag: false }),
        ],
      );
      assert.strictEqual(html, reactEmail.titleNoPreviewTitle);
    }),
  );

  it.effect('a preview of 200 characters or more, without padding', () =>
    Effect.gen(function* () {
      const html = yield* rendered(
        (h) => h.body(h.p('x')),
        () => [EmailHead.preview('y'.repeat(205))],
      );
      assert.strictEqual(html, reactEmail.longPreview);
    }),
  );

  it.effect('attributes in order, styles as React writes them, and void tags', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) =>
        h.body(
          h.table
            .attr('align', 'center')
            .attr('width', '100%')
            .attr('cellPadding', '0')
            .attr('cellSpacing', '0')
            .attr('role', 'presentation')
            .style({ maxWidth: 600, margin: '0 auto' })
            .children(
              h.tbody(
                h.tr(
                  h.td
                    .attr('valign', 'top')
                    .style({
                      padding: 0,
                      lineHeight: 1.5,
                      fontSize: 14,
                      opacity: 0.5,
                      WebkitTextSizeAdjust: '100%',
                      msoPaddingAlt: '0px',
                      color: ' red ',
                    })
                    .children(
                      h.a
                        .attr('href', 'https://example.com?a=1&b=2')
                        .attr('target', '_blank')
                        .style({ textDecoration: 'none' })
                        .children('Link'),
                      h.br,
                      h.img
                        .attr('alt', 'Logo')
                        .attr('src', 'https://example.com/l.png')
                        .attr('width', '48')
                        .attr('height', '48'),
                      h.hr.style({ border: 'none' }),
                    ),
                ),
              ),
            ),
        ),
      );
      assert.strictEqual(html, reactEmail.elements);
    }),
  );

  it.effect('the title before meta, a property meta, and escaped head text', () =>
    Effect.gen(function* () {
      const html = yield* rendered(
        (h) => h.body(h.p('x')),
        () => [
          EmailHead.meta({ name: 'description', content: `a "b" & c's` }),
          Head.title(`Tom & Jerry's "show"`),
          EmailHead.meta({ property: 'og:title', content: 'OG' }),
        ],
      );
      assert.strictEqual(html, reactEmail.titleAndMeta);
    }),
  );

  it.effect('escaped attribute values, and the attributes React leaves out', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) =>
        h.body(
          h.a.attr('href', '').attr('title', `a "b" & c's <d>`).children('a'),
          h.img.attr('src', '').attr('alt', 'none'),
          h.p.attr('onclick', 'x').attr('x"><img', 'y').attr('data-ok', 'y').children('p'),
        ),
      );
      assert.strictEqual(html, reactEmail.attributeRules);
    }),
  );
});

function documentOf(body: string) {
  return `${reactEmail.minimal.split('<body>')[0]}${body}</html>`;
}

describe('render', () => {
  it.effect('puts a root that is not a body in a body', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) => h.p('x'));
      assert.strictEqual(html, documentOf('<body><p>x</p></body>'));
    }),
  );

  it.effect('omits javascript: and vbscript: URLs, as Html does', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) =>
        h.body(
          h.a.attr('href', ' JavaScript:alert(1)').children('a'),
          h.img.attr('src', 'vbscript:x'),
          h.a.attr('href', 'https://example.com').children('b'),
        ),
      );
      assert.strictEqual(
        html,
        documentOf('<body><a>a</a><img/><a href="https://example.com">b</a></body>'),
      );
    }),
  );

  it.effect('omits a blocked URL from every attribute that takes one, whatever its case', () =>
    Effect.gen(function* () {
      for (const name of ['href', 'src', 'action', 'formaction', 'xlink:href', 'data']) {
        for (const written of [name, name.toUpperCase()]) {
          const html = yield* rendered((h) =>
            h.body(h.p.attr(written, 'javascript:alert(1)').children('a')),
          );
          assert.strictEqual(html, documentOf('<body><p>a</p></body>'));
        }
      }
    }),
  );

  it.effect('omits a script URL whose scheme hides control characters or spaces', () =>
    Effect.gen(function* () {
      for (const url of [
        'java\nscript:alert(1)',
        'java\tscript:alert(1)',
        'java\rscript:alert(1)',
        '\u{0}javascript:alert(1)',
        '\u{1} java script\u{1F}:alert(1)',
        'v\nbscript:x',
      ]) {
        const html = yield* rendered((h) => h.body(h.a.attr('href', url).children('a')));
        assert.strictEqual(html, documentOf('<body><a>a</a></body>'));
      }
    }),
  );

  it.effect('keeps a URL that only mentions a script scheme', () =>
    Effect.gen(function* () {
      for (const url of ['/javascript:x', 'javascript%3Ax', 'mailto:javascript:x']) {
        const html = yield* rendered((h) => h.body(h.a.attr('href', url).children('a')));
        assert.strictEqual(html, documentOf(`<body><a href="${url}">a</a></body>`));
      }
    }),
  );

  it.effect('writes mso children inside an Outlook conditional comment', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) => h.body(h.mso(h.i('x')), h.p('y')));
      assert.strictEqual(
        html,
        documentOf('<body><!--[if mso]><i>x</i><![endif]--><p>y</p></body>'),
      );
    }),
  );

  it.effect('writes one conditional comment around nested mso', () =>
    Effect.gen(function* () {
      const Note = Email.template({ name: 'Note' }).make({ view: (h) => h.p(h.mso(h.b('note'))) });
      const html = yield* rendered((h) =>
        h.body(h.mso(h.div(h.mso(h.i('x'))), Note(h, {})), h.mso(h.u('z'))),
      );
      assert.strictEqual(
        html,
        documentOf(
          '<body><!--[if mso]><div><i>x</i></div><p><b>note</b></p><![endif]--><!--[if mso]><u>z</u><![endif]--></body>',
        ),
      );
    }),
  );

  it.effect("writes a child template's markup in place", () =>
    Effect.gen(function* () {
      const Footer = Email.template({ name: 'Footer' }).make({
        view: (h) => h.p('Unsubscribe'),
      });
      const html = yield* rendered((h) => h.body(h.p('Hi'), Footer(h, {}), h.p('Bye')));
      assert.strictEqual(html, documentOf('<body><p>Hi</p><p>Unsubscribe</p><p>Bye</p></body>'));
    }),
  );
});

describe('raw text', () => {
  it.effect('writes style and script text unescaped, breaking their end tags as React does', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) =>
        h.body(
          h.el('style', 'a>b{content:"&"}</style><img src=x><STYLE'),
          h.el('script', 'if (a < b && c) {} </script><b>x</b><Script'),
        ),
      );
      assert.strictEqual(
        html,
        documentOf(
          '<body><style>a>b{content:"&"}</\\73 tyle><img src=x><\\53 TYLE</style><script>if (a < b && c) {} </\\u0073cript><b>x</b><\\u0053cript</script></body>',
        ),
      );
    }),
  );

  it.effect('leaves a long s alone, as React does', () =>
    Effect.gen(function* () {
      const html = yield* rendered(
        (h) => h.body(h.el('style', '</\u017Ftyle>'), h.el('script', '"<\u017Fcript"')),
        () => [EmailHead.style('</\u017Ftyle>')],
      );
      assert.include(html, '<style></\u017Ftyle></style></head>');
      assert.include(
        html,
        '<body><style></\u017Ftyle></style><script>"<\u017Fcript"</script></body>',
      );
    }),
  );

  it.effect('doubles a leading newline in pre, listing and textarea, as React does', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) =>
        h.body(h.pre('\nx & y'), h.el('listing', '\nz'), h.el('textarea', '\nw <'), h.pre('no')),
      );
      assert.strictEqual(
        html,
        documentOf(
          '<body><pre>\n\nx &amp; y</pre><listing>\n\nz</listing><textarea>\n\nw &lt;</textarea><pre>no</pre></body>',
        ),
      );
    }),
  );

  it.effect('escapes title text, as React does', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) => h.body(h.el('title', 'a & <b>')));
      assert.strictEqual(html, documentOf('<body><title>a &amp; &lt;b&gt;</title></body>'));
    }),
  );

  it.effect('writes only the text of a text-only element', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) =>
        h.body(
          h.el('style', '.a{}', h.b('.b{}')),
          h.el('title', 'a', h.i('<b>')),
          h.el('textarea', 'a', h.i('<b>')),
        ),
      );
      assert.strictEqual(
        html,
        documentOf(
          '<body><style>.a{}.b{}</style><title>a&lt;b&gt;</title><textarea>a&lt;b&gt;</textarea></body>',
        ),
      );
    }),
  );
});

describe('head styles', () => {
  const style: EmailHead.Style = {
    _tag: 'Style',
    css: '.a{}</style><img src=x>\r\n',
    key: undefined,
  };
  const written = '<style>.a{}<\\/style><img src=x>\n</style>';

  it.effect('escapes a style entry written as an object when it is written', () =>
    Effect.gen(function* () {
      const html = yield* rendered(
        (h) => h.body(h.p('x')),
        () => [style],
      );
      assert.include(html, written);
      assert.notInclude(html, '</style><img');
    }),
  );

  it.effect("escapes a font's CSS when it is written", () =>
    Effect.gen(function* () {
      const html = yield* rendered(
        (h) => h.body(h.p('x')),
        () => [EmailHead.font({ fontFamily: 'a</style><img src=x>', fallbackFontFamily: 'Arial' })],
      );
      assert.include(html, 'a<\\/style><img src=x>');
      assert.notInclude(html, '</style><img');
    }),
  );

  it.effect('escapes a style entry a reduce returns', () =>
    Effect.gen(function* () {
      const html = yield* rendered(
        (h) => h.body(h.p('x')),
        () => [EmailHead.reduce((below) => ({ ...below, styles: [style] }))],
      );
      assert.include(html, written);
      assert.notInclude(html, '</style><img');
    }),
  );

  it.effect('writes a style entry made by style once escaped', () =>
    Effect.gen(function* () {
      const html = yield* rendered(
        (h) => h.body(h.p('x')),
        () => [EmailHead.style(style.css)],
      );
      assert.include(html, written);
    }),
  );
});

describe('renderParts', () => {
  it.effect('gives what render and plainText give, from one init', () =>
    Effect.gen(function* () {
      let inits = 0;
      const Counted = Component.define({
        name: 'Counted',
        model: Schema.Null,
        message: Schema.Never,
        elements: Email.vocabulary,
      }).make({
        init: () => {
          inits++;
          return null;
        },
        update: {},
        head: () => [EmailHead.preview('Hi')],
        view: (h) =>
          h.body(h.p('Hello ', h.a.attr('href', 'https://example.com').children('there'))),
      });
      const parts = yield* EmailRender.renderParts(Counted, {});
      assert.strictEqual(inits, 1);
      const html = yield* EmailRender.render(Counted, {});
      const text = yield* EmailRender.plainText(Counted, {});
      assert.deepStrictEqual(parts, { html, text });
    }),
  );

  it.effect('fails as render does', () =>
    Effect.gen(function* () {
      const error = yield* EmailRender.renderParts(
        template(() => {
          throw new Error('boom');
        }),
        {},
      ).pipe(Effect.flip);
      assert.strictEqual(error._tag, 'RenderError');
    }),
  );
});

describe('waiting and failing', () => {
  class Panel extends Feature.Service<Panel>()('Panel', {
    props: Schema.Struct({}),
    events: Schema.Never,
  }) {}

  const PanelLive = Email.template({ name: 'PanelLive' }).make({
    view: (h) => h.p('panel'),
  });

  const Page = Email.template({ name: 'Page' }).make({
    view: (h) => h.body(Panel.render(h, { key: 'p', props: {}, fallback: () => h.p('fallback') })),
  });

  it.live('waits for a provided Layer, instead of writing its fallback', () =>
    Effect.gen(function* () {
      const html = yield* EmailRender.render(
        Component.provide(
          Page,
          Panel.toLayer(PanelLive).pipe(
            Layer.merge(Layer.effectDiscard(Effect.sleep('10 millis'))),
          ),
        ),
        {},
      );
      assert.include(html, '<body><p>panel</p></body>');
    }),
  );

  it.effect('waits for a lazy child, instead of writing its fallback', () =>
    Effect.gen(function* () {
      const Lazy = Component.lazy('Lazy', () => Promise.resolve(PanelLive));
      const html = yield* rendered((h) =>
        h.body(Lazy(h, { props: {}, fallback: () => h.p('fallback') })),
      );
      assert.include(html, '<body><p>panel</p></body>');
    }),
  );

  it.effect('fails with every instance that failed, and its cause', () =>
    Effect.gen(function* () {
      const Broken = Email.template({ name: 'Broken' }).make({
        view: () => {
          throw new Error('boom');
        },
      });
      const error = yield* rendered((h) =>
        h.body(Broken(h, { key: 'a' }), h.p('Hi'), Broken(h, { key: 'b' })),
      ).pipe(Effect.flip);
      assert.strictEqual(error._tag, 'RenderError');
      assert.deepStrictEqual(
        error.failures.map((failure) => failure.path),
        ['/Template/Broken[a]', '/Template/Broken[b]'],
      );
      assert.match(error.message, /^\/Template\/Broken\[a\] failed in view: Error: boom/u);
      assert.include(error.message, '/Template/Broken[b] failed in view: Error: boom');
    }),
  );

  it.effect('fails when a provided Layer fails unhandled', () =>
    Effect.gen(function* () {
      const error = yield* EmailRender.render(
        Component.provide(
          Page,
          Panel.toLayer(PanelLive).pipe(Layer.merge(Layer.effectDiscard(Effect.die('no panel')))),
        ),
        {},
      ).pipe(Effect.flip);
      assert.deepStrictEqual(
        error.failures.map((failure) => failure.path),
        ['/Page'],
      );
    }),
  );

  it.effect('renders the fallback of a Layer failure the template handles', () =>
    Effect.gen(function* () {
      const PageMessage = UiSchema.TaggedEnum({ FailedPanel: {} });
      const Handled = Component.provide(
        Component.define({
          name: 'Handled',
          model: Schema.Null,
          message: PageMessage,
          elements: Email.vocabulary,
        }).make({
          init: () => null,
          update: ($) => $.model,
          view: (h) =>
            h.body(Panel.render(h, { key: 'p', props: {}, fallback: () => h.p('fallback') })),
        }),
        Panel.toLayer(PanelLive).pipe(Layer.merge(Layer.effectDiscard(Effect.fail('no panel')))),
        { onFailure: () => PageMessage.FailedPanel() },
      );
      const html = yield* EmailRender.render(Handled, {});
      assert.include(html, '<body><p>fallback</p></body>');
    }),
  );
});

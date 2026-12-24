import { Email, EmailHead, EmailRender } from '@broadside/email';
import {
  Body,
  Button,
  CodeInline,
  Column,
  Container,
  Heading,
  Hr,
  Img,
  Link,
  Row,
  Section,
  Text,
} from '@broadside/email/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Layer from 'effect/Layer';
import * as Schema from 'effect/Schema';
import type { View } from 'effect/ui';
import * as Component from 'effect/ui/Component';
import * as Feature from 'effect/ui/Feature';
import * as Head from 'effect/ui/Head';
import * as UiSchema from 'effect/ui/UiSchema';

function pad(count: number) {
  return ' ‌​‍﻿'.repeat(count);
}

function withoutReactMarkers(html: string) {
  return html.replaceAll(/<!--(?:\$|\/\$|html|head|body| )-->/gu, '');
}

const reactEmail = {
  minimal: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/></head><body><!--$--><!--html--><!--head--><!--body--><p>x</p><!--/$--></body></html>`,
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
  </style><style>.a{color:red}</style></head><body style="background-color:#fff"><!--$--><!--html--><!--head--><div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0" data-skip-in-text="true">Your order has shipped<div>${pad(178)}</div></div><!--body--><p>Tom &amp; &quot;Jerry&quot; said it&#x27;s 5 &lt; 6 &gt; 4</p><!--/$--></body></html>`,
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
  </style></head><body><!--$--><!--html--><!--head--><div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0" data-skip-in-text="true">Hidden<div>${pad(194)}</div></div><!--body--><p>x</p><!--/$--></body></html>`,
  longPreview: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/><title>yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy</title></head><body><!--$--><!--html--><!--head--><div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0" data-skip-in-text="true">yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy</div><!--body--><p>x</p><!--/$--></body></html>`,
  elements: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/></head><body><!--$--><!--html--><!--head--><!--body--><table align="center" width="100%" cellPadding="0" cellSpacing="0" role="presentation" style="max-width:600px;margin:0 auto"><tbody><tr><td valign="top" style="padding:0;line-height:1.5;font-size:14px;opacity:0.5;-webkit-text-size-adjust:100%;mso-padding-alt:0px;color:red"><a href="https://example.com?a=1&amp;b=2" target="_blank" style="text-decoration:none">Link</a><br/><img alt="Logo" src="https://example.com/l.png" width="48" height="48"/><hr style="border:none"/></td></tr></tbody></table><!--/$--></body></html>`,
  titleAndMeta: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/><title>Tom &amp; Jerry&#x27;s &quot;show&quot;</title><meta name="description" content="a &quot;b&quot; &amp; c&#x27;s"/><meta property="og:title" content="OG"/></head><body><!--$--><!--html--><!--head--><!--body--><p>x</p><!--/$--></body></html>`,
  attributeRules: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/></head><body><!--$--><!--html--><!--head--><!--body--><a href="" title="a &quot;b&quot; &amp; c&#x27;s &lt;d&gt;">a</a><img alt="none"/><p data-ok="y">p</p><!--/$--></body></html>`,
};

function template(
  view: (h: Email.H<never>) => View.Content<never>,
  head: () => ReadonlyArray<EmailHead.Entry> = () => [],
) {
  return Email.template({ name: 'Template' }).make({ head, view });
}

function rendered(...args: Parameters<typeof template>) {
  return EmailRender.render(template(...args), {});
}

describe("react-email's output", () => {
  it.effect('a bare email', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) => h.body(h.p('x')));
      assert.strictEqual(html, withoutReactMarkers(reactEmail.minimal));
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
      assert.strictEqual(html, withoutReactMarkers(reactEmail.previewTitle));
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
      assert.strictEqual(html, withoutReactMarkers(reactEmail.titleNoPreviewTitle));
    }),
  );

  it.effect('a preview of 200 characters or more, without padding', () =>
    Effect.gen(function* () {
      const html = yield* rendered(
        (h) => h.body(h.p('x')),
        () => [EmailHead.preview('y'.repeat(205))],
      );
      assert.strictEqual(html, withoutReactMarkers(reactEmail.longPreview));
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
      assert.strictEqual(html, withoutReactMarkers(reactEmail.elements));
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
      assert.strictEqual(html, withoutReactMarkers(reactEmail.titleAndMeta));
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
      assert.strictEqual(html, withoutReactMarkers(reactEmail.attributeRules));
    }),
  );
});

function documentOf(body: string) {
  return `${withoutReactMarkers(reactEmail.minimal).split('<body>')[0]}${body}</html>`;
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

  it.effect('writes mso children inside an Outlook conditional comment', () =>
    Effect.gen(function* () {
      const html = yield* rendered((h) => h.body(h.mso(h.i('x')), h.p('y')));
      assert.strictEqual(
        html,
        documentOf('<body><!--[if mso]><i>x</i><![endif]--><p>y</p></body>'),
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

describe('plainText', () => {
  const text = (...args: Parameters<typeof template>) =>
    EmailRender.plainText(template(...args), {});

  it.effect('leaves out a title in the body', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) => h.body(h.el('title').children('Your code'), h.p('Hi Ana,')));
      assert.strictEqual(plain, 'Hi Ana,');
    }),
  );

  it.effect('writes the words of a kit email, with links, a rule and no preview', () =>
    Effect.gen(function* () {
      const plain = yield* text(
        (h) =>
          Body(h).children(
            Container(h).children(
              Img(h).attr('src', 'https://example.com/logo.png').attr('alt', 'Logo'),
              Heading(h).children('Welcome,   Ada'),
              Text(h).children('Thanks for  signing\nup. ', h.b('Really'), '.'),
              Button(h)
                .attr('href', 'https://example.com/confirm')
                .style({ padding: '12px 20px' })
                .children('Confirm'),
              Hr(h),
              Text(h).children(
                'Or visit ',
                Link(h).attr('href', 'https://example.com').children('https://example.com'),
                ' or ',
                Link(h).attr('href', 'mailto:a@b.c').children('mail us'),
                '.',
              ),
            ),
          ),
        () => [EmailHead.preview('Preview text here')],
      );
      assert.strictEqual(
        plain,
        'Welcome, Ada\n\nThanks for signing up. Really.\n\nConfirm https://example.com/confirm\n\n----------------------------------------\n\nOr visit https://example.com or mail us a@b.c.',
      );
    }),
  );

  it.effect('puts each column on its own line', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) =>
        Body(h).children(
          Section(h).children(
            Row(h).children(Column(h).children('Left'), Column(h).children('Right')),
          ),
        ),
      );
      assert.strictEqual(plain, 'Left\nRight');
    }),
  );

  it.effect('gives a div one line break before and after, as html-to-text does', () =>
    Effect.gen(function* () {
      const cell = (h: Email.H<never>) => h.table(h.tbody(h.tr(h.td('b'))));
      const divs = yield* text((h) => h.body(h.div('a'), h.div('b')));
      const divTable = yield* text((h) => h.body(h.div('a'), cell(h)));
      const empty = yield* text((h) => h.body(h.p('a'), h.div(), cell(h)));
      const outlook = yield* text((h) => h.body(h.p('a'), h.div(h.mso(h.p('o'))), cell(h)));
      const twice = yield* text((h) => h.body(h.p('a'), h.div(), h.div(), h.p('b')));
      const divList = yield* text((h) => h.body(h.div('a'), h.ul(h.li('b'))));
      assert.deepStrictEqual(
        [divs, divTable, empty, outlook, twice, divList],
        ['a\nb', 'a\nb', 'a\n\n\nb', 'a\n\n\nb', 'a\n\n\n\n\nb', 'a\n * b'],
      );
    }),
  );

  it.effect("keeps a list item's line breaks, ends a list with its own and trims a quote's", () =>
    Effect.gen(function* () {
      const trailing = yield* text((h) => h.body(h.ul(h.li('f', h.p()), h.li('g'))));
      const nested = yield* text((h) => h.body(h.ul(h.li(h.ol(h.li(h.p('a'))), ' d'))));
      const quote = yield* text((h) => h.body(h.blockquote(h.br, 'a', h.br)));
      assert.deepStrictEqual(
        [trailing, nested, quote],
        [' * f\n   \n   \n\n * g', ' * 1. a\n   d', '> a'],
      );
    }),
  );

  it.effect('drops whitespace at the start of a line after a break', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) => h.body(h.p(h.span(h.br), ' d ')));
      assert.strictEqual(plain, '\nd');
    }),
  );

  it.effect('prefixes list items, nested and numbered from start', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) =>
        h.body(
          h.ul(h.li('one'), h.li('two', h.ul(h.li('nested a'), h.li('nested b')))),
          h.ol.attr('start', '9').children(h.li('nine'), h.li('ten', h.ol(h.li('x'), h.li('y')))),
          h.p('after'),
        ),
      );
      assert.strictEqual(
        plain,
        ' * one\n * two\n   * nested a\n   * nested b\n\n 9.  nine\n 10. ten\n     1. x\n     2. y\n\nafter',
      );
    }),
  );

  it.effect('quotes block quotes, keeps pre whitespace and breaks lines at br', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) =>
        h.body(
          h.blockquote(h.p('line one'), h.p('line two')),
          h.pre('  keep   this\n  spacing'),
          h.p('a', h.br, 'b'),
        ),
      );
      assert.strictEqual(plain, '> line one\n> \n> line two\n\n  keep   this\n  spacing\n\na\nb');
    }),
  );

  it.effect('leaves out skipped elements and Outlook-only markup', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) =>
        h.body(
          h.p('shown'),
          h.div.attr('data-skip-in-text', 'true').children(h.p('hidden')),
          h.p('code ', CodeInline(h).children('x()'), ' end'),
          h.mso(h.p('outlook')),
        ),
      );
      assert.strictEqual(plain, 'shown\n\ncode x() end');
    }),
  );

  it.effect('leaves out fragment, blocked and missing link URLs', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) =>
        h.body(
          h.p(
            h.a.attr('href', '#top').children('Top'),
            ' ',
            h.a.attr('href', 'javascript:alert(1)').children('bad'),
            ' ',
            h.a.attr('href', 'https://x.y').children(),
            ' ',
            h.a('no href'),
          ),
        ),
      );
      assert.strictEqual(plain, 'Top bad https://x.y no href');
    }),
  );

  it.effect('spaces headings and cells', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) =>
        h.body(
          h.h1('One'),
          h.h2('Two'),
          h.p('para'),
          h.table(h.tbody(h.tr(h.td('a'), h.td('b')), h.tr(h.th('c')))),
        ),
      );
      assert.strictEqual(plain, 'One\n\n\nTwo\n\npara\n\na\nb\nc');
    }),
  );

  it.effect('writes headings as they are, with their link URLs', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) =>
        h.body(
          h.h3(
            'Hi ',
            h.b('there'),
            ' ',
            h.a.attr('href', 'https://x.y/Path').children('Link Text'),
          ),
          h.h6('straße é'),
          h.h1(h.a.attr('href', 'https://x.y').children('https://x.y')),
          h.h2('a', h.br, 'b'),
          h.p('after'),
        ),
      );
      assert.strictEqual(
        plain,
        'Hi there Link Text https://x.y/Path\n\nstraße é\n\n\nhttps://x.y\n\n\na\nb\n\nafter',
      );
    }),
  );

  it.effect("writes a root that isn't a body, unescaped", () =>
    Effect.gen(function* () {
      const plain = yield* text((h) => h.p('Not in a body &amp; <escaped>'));
      assert.strictEqual(plain, 'Not in a body &amp; <escaped>');
    }),
  );

  it.effect('drops empty blocks', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) => h.body(h.p.children(), h.div(h.p.children()), h.p('x')));
      assert.strictEqual(plain, 'x');
    }),
  );

  it.effect('compares a link URL with its words, and trims it', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) =>
        h.body(
          h.p(
            h.a.attr('href', 'ab').children('a b'),
            ' ',
            h.a.attr('href', ' https://x.y').children('lead'),
          ),
          h.h2(h.a.attr('href', 'https://x.y/A').children('https://x.y/A')),
        ),
      );
      assert.strictEqual(plain, 'a b lead https://x.y\n\n\nhttps://x.y/A');
    }),
  );

  it.effect("leaves out a phone URL that adds nothing to the link's words", () =>
    Effect.gen(function* () {
      for (const [href, words] of [
        ['tel:+12025550143', '+1 (202) 555-0143'],
        ['tel:+44-20-7946-0958', 'Call +44 20 7946 0958'],
        ['TEL:112', '112'],
        ['tel:*100#', 'Dial *100#'],
      ] as const) {
        const plain = yield* text((h) => h.body(h.p(h.a.attr('href', href).children(words))));
        assert.strictEqual(plain, words);
      }
    }),
  );

  it.effect("keeps a phone URL that says more than the link's words", () =>
    Effect.gen(function* () {
      for (const [href, words] of [
        ['tel:+12025550143', 'Call us'],
        ['tel:+12025550143', '(202) 555-0143'],
        ['tel:+12025550143', '+1 202 555 0144'],
        ['tel:+12025550143;ext=42', '+1 202 555 0143'],
        ['tel:+442079460958', '020 7946 0958'],
        ['tel:*100#', 'Dial 100'],
        ['tel:+112', 'Press 0'],
        ['https://x.y/112', '112'],
      ] as const) {
        const plain = yield* text((h) => h.body(h.p(h.a.attr('href', href).children(words))));
        assert.strictEqual(plain, `${words} ${href}`);
      }
    }),
  );

  it.effect('writes nothing for an empty list', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) => h.body(h.p('b'), h.ul(), h.ol(' '), h.p('z')));
      assert.strictEqual(plain, 'b\n\nz');
    }),
  );

  it.effect('fails as render does', () =>
    Effect.gen(function* () {
      const Broken = Email.template({ name: 'Broken' }).make({
        view: () => {
          throw new Error('boom');
        },
      });
      const error = yield* text((h) => h.body(Broken(h, { key: 'a' }))).pipe(Effect.flip);
      assert.deepStrictEqual(
        error.failures.map((failure) => failure.path),
        ['/Template/Broken[a]'],
      );
    }),
  );
});

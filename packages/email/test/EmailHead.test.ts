import { Email, EmailHead } from '@broadside/email';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import * as Component from 'effect/ui/Component';
import * as Head from 'effect/ui/Head';
import * as Renderer from 'effect/ui/Renderer';

const at = (
  path: string,
  entries: ReadonlyArray<EmailHead.Entry>,
  ...children: ReadonlyArray<Head.Tree<EmailHead.Entry>>
): Head.Tree<EmailHead.Entry> => ({ path, entries, children });

const fold = (tree: Head.Tree<EmailHead.Entry>) => {
  const conflicts: Array<Head.Conflict> = [];
  const head = EmailHead.merge(tree, {
    onConflict: (conflict) => {
      conflicts.push(conflict);
    },
  });
  return { head, conflicts: conflicts.map((conflict) => [conflict.slot, conflict.paths]) };
};

describe('merge', () => {
  it("folds the same head and conflicts whatever the siblings' order", () => {
    const a = at('/App/A[a]', [
      EmailHead.lang('en'),
      EmailHead.preview('From A'),
      EmailHead.meta({ name: 'description', content: 'a' }),
      EmailHead.meta({ property: 'og:site_name', content: 'Site' }),
      EmailHead.font({ fontFamily: 'Roboto', fallbackFontFamily: 'Verdana' }),
    ]);
    const b = at('/App/B[b]', [
      EmailHead.lang('fr'),
      EmailHead.preview('From B'),
      EmailHead.meta({ name: 'description', content: 'b' }),
      EmailHead.meta({ property: 'og:site_name', content: 'Site' }),
      EmailHead.font({ fontFamily: 'Roboto', fallbackFontFamily: 'Arial' }),
    ]);
    const root = (children: ReadonlyArray<Head.Tree<EmailHead.Entry>>) =>
      at('/App', [Head.title('App'), EmailHead.dir('ltr')], ...children);
    const folded = fold(root([a, b]));
    assert.deepStrictEqual(fold(root([b, a])), folded);
    assert.strictEqual(folded.head.title, 'App');
    assert.strictEqual(folded.head.preview, undefined);
    assert.deepStrictEqual(folded.head.html, { lang: undefined, dir: 'ltr' });
    assert.deepStrictEqual(
      folded.head.meta.map((meta) => meta.content),
      ['Site'],
    );
    assert.deepStrictEqual(folded.head.fonts, []);
    const both = ['/App/A[a]', '/App/B[b]'];
    assert.deepStrictEqual(folded.conflicts, [
      ['font ["Roboto","normal","400"]', both],
      ['lang', both],
      ['meta name:description', both],
      ['preview', both],
    ]);
  });

  it('lets a descendant override its ancestor', () => {
    const { head, conflicts } = fold(
      at(
        '/Layout',
        [EmailHead.preview('Layout'), EmailHead.lang('en')],
        at('/Layout/Page', [EmailHead.preview('Page'), EmailHead.lang('de')]),
      ),
    );
    assert.strictEqual(head.preview?.text, 'Page');
    assert.strictEqual(head.html.lang, 'de');
    assert.deepStrictEqual(conflicts, []);
  });

  it('settles a conflict with a reduce above the siblings', () => {
    const { head, conflicts } = fold(
      at(
        '/App',
        [EmailHead.reduce((below) => ({ ...below, preview: EmailHead.preview('Settled') }))],
        at('/App/A', [EmailHead.preview('A')]),
        at('/App/B', [EmailHead.preview('B')]),
      ),
    );
    assert.strictEqual(head.preview?.text, 'Settled');
    assert.deepStrictEqual(conflicts, []);
  });

  it("runs a node's reduce entries in written order, skipping one that throws", () => {
    const errors: Array<unknown> = [];
    const head = EmailHead.merge({
      entries: [
        Head.reduce((below) => ({ ...EmailHead.empty, title: `${below.title}!` })),
        EmailHead.lang('en'),
        EmailHead.reduce(() => {
          throw new Error('boom');
        }),
        EmailHead.reduce((below) => ({ ...below, title: `[${below.title}]` })),
        Head.title('Own'),
      ],
      children: [],
      onError: (error) => {
        errors.push(error);
      },
    });
    assert.strictEqual(head.title, '[Own!]');
    assert.strictEqual(head.html.lang, 'en');
    assert.strictEqual(errors.length, 1);
  });
});

describe('style', () => {
  it('canonicalises, deduplicates and resolves conflicts for style entries', () => {
    const raw = EmailHead.style(".a{content:'</STYLE>'}\r\n.b{content:'a\rb\0'}");
    const same = EmailHead.style(".a{content:'</STYLE>'}\n.b{content:'a\nb�'}");
    assert.strictEqual(raw.css, ".a{content:'<\\/STYLE>'}\n.b{content:'a\nb�'}");
    const { head, conflicts } = fold(
      at(
        '/App',
        [EmailHead.style('.old{}', { key: 'page' })],
        at('/App/A', [
          raw,
          EmailHead.style('.new{}', { key: 'page' }),
          EmailHead.style('.a{color:red}', { key: 'theme' }),
        ]),
        at('/App/B', [same, EmailHead.style('.b{color:blue}', { key: 'theme' })]),
      ),
    );
    assert.deepStrictEqual(
      head.styles.map((entry) => entry.css),
      ['.new{}', raw.css],
    );
    assert.deepStrictEqual(conflicts, [['style key:theme', ['/App/A', '/App/B']]]);
  });
});

describe('preview', () => {
  it('keeps the first 200 characters', () => {
    assert.strictEqual(EmailHead.preview('x'.repeat(250)).text, 'x'.repeat(200));
  });

  it('is the title when no title is set', () => {
    const previewOnly = EmailHead.merge({ entries: [EmailHead.preview('Shipped')], children: [] });
    const both = EmailHead.merge({
      entries: [EmailHead.preview('Shipped'), Head.title('Order')],
      children: [],
    });
    assert.strictEqual(EmailHead.head.title(previewOnly), 'Shipped');
    assert.strictEqual(EmailHead.head.title(both), 'Order');
  });

  it('is not the title with useTitleTag off', () => {
    const head = EmailHead.merge({
      entries: [EmailHead.preview('Shipped', { useTitleTag: false })],
      children: [],
    });
    assert.strictEqual(head.preview?.text, 'Shipped');
    assert.strictEqual(EmailHead.head.title(head), undefined);
  });
});

describe('meta', () => {
  it('keeps one tag per key, else per name or property', () => {
    const { head, conflicts } = fold(
      at(
        '/App',
        [
          EmailHead.meta({ name: 'description', content: 'old' }),
          EmailHead.meta({ name: 'robots', content: 'noindex', key: 'robots' }),
        ],
        at('/App/A', [
          EmailHead.meta({ name: 'description', content: 'new' }),
          EmailHead.meta({ property: 'og:title', content: 'A' }),
          EmailHead.meta({ name: 'robots', content: 'none', key: 'robots' }),
        ]),
      ),
    );
    assert.deepStrictEqual(
      head.meta.map((meta) => [meta.name ?? meta.property, meta.content]),
      [
        ['description', 'new'],
        ['robots', 'none'],
        ['og:title', 'A'],
      ],
    );
    assert.deepStrictEqual(conflicts, []);
  });

  it('compares values, not how an entry was built', () => {
    const { head, conflicts } = fold(
      at(
        '/App',
        [],
        at('/App/A', [EmailHead.meta({ name: 'description', content: 'same' })]),
        at('/App/B', [
          EmailHead.reduce((below) => ({
            ...below,
            meta: [
              {
                content: 'same',
                key: undefined,
                property: undefined,
                name: 'description',
                _tag: 'Meta',
              },
            ],
          })),
        ]),
      ),
    );
    assert.deepStrictEqual(
      head.meta.map((meta) => meta.content),
      ['same'],
    );
    assert.deepStrictEqual(conflicts, []);
  });
});

describe('lang and dir', () => {
  it('leaves dir unset when siblings disagree', () => {
    const { head, conflicts } = fold(
      at('/App', [], at('/App/A', [EmailHead.dir('ltr')]), at('/App/B', [EmailHead.dir('rtl')])),
    );
    assert.strictEqual(head.html.dir, undefined);
    assert.deepStrictEqual(conflicts, [['dir', ['/App/A', '/App/B']]]);
  });
});

describe('Head.merge', () => {
  it('ignores EmailHead.reduce', () => {
    const head = Head.merge<EmailHead.Entry>({
      entries: [Head.title('Own'), EmailHead.reduce((below) => ({ ...below, title: 'Reduced' }))],
      children: [],
    });
    assert.deepStrictEqual(head, { title: 'Own' });
  });
});

describe('font', () => {
  it("fills react-email's defaults and lists the fallbacks", () => {
    assert.deepStrictEqual(
      EmailHead.font({ fontFamily: 'Roboto', fallbackFontFamily: 'Verdana' }),
      {
        _tag: 'Font',
        fontFamily: 'Roboto',
        fallbackFontFamily: ['Verdana'],
        webFont: undefined,
        fontStyle: 'normal',
        fontWeight: 400,
      },
    );
  });

  it('treats a numeric weight and its string as one face', () => {
    const { head } = fold(
      at('/App', [
        EmailHead.font({ fontFamily: 'Roboto', fallbackFontFamily: 'Verdana', fontWeight: 400 }),
        EmailHead.font({ fontFamily: 'Roboto', fallbackFontFamily: 'Verdana', fontWeight: '400' }),
      ]),
    );
    assert.strictEqual(head.fonts.length, 1);
  });

  it('keeps one face per family, style and weight', () => {
    const { head } = fold(
      at('/App', [
        EmailHead.font({ fontFamily: 'Roboto', fallbackFontFamily: 'Verdana' }),
        EmailHead.font({ fontFamily: 'Roboto', fallbackFontFamily: 'Verdana', fontWeight: 700 }),
        EmailHead.font({ fontFamily: 'Roboto', fallbackFontFamily: ['Arial', 'sans-serif'] }),
      ]),
    );
    assert.deepStrictEqual(
      head.fonts.map((font) => [font.fontWeight, font.fallbackFontFamily]),
      [
        [400, ['Arial', 'sans-serif']],
        [700, ['Verdana']],
      ],
    );
  });
});

const Footer = Email.component({
  name: 'Footer',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  head: () => [EmailHead.style('.footer{color:#666}', { key: 'footer' })],
  view: (h) => h.p.class('footer').children('Unsubscribe'),
});

const Shipped = Email.component({
  name: 'Shipped',
  props: Schema.Struct({ order: Schema.String }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  head: ({ props }) => [
    Head.title(`Order ${props.order}`),
    EmailHead.preview(`Order ${props.order} has shipped`),
    EmailHead.lang('en'),
  ],
  view: (h) => h.body(h.p('Your order is on its way.'), Footer(h, {})),
});

it.effect("folds a template's head and its children's through the vocabulary", () =>
  Effect.gen(function* () {
    const { head } = yield* Renderer.prerender(
      Shipped,
      { order: '42' },
      { budget: 0, elements: [Email.name] },
    );
    assert.deepStrictEqual(head, {
      title: 'Order 42',
      preview: EmailHead.preview('Order 42 has shipped'),
      meta: [],
      fonts: [],
      styles: [EmailHead.style('.footer{color:#666}', { key: 'footer' })],
      html: { lang: 'en', dir: undefined },
    });
  }),
);

const Page = Email.component({
  name: 'Page',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  head: () => [EmailHead.preview('From the page'), EmailHead.lang('de')],
  view: (h) => h.body(h.p('Hi')),
});

const Shell = Component.define({
  name: 'Shell',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  head: () => [Head.title('Shell')],
  view: (h) => Page(h, {}),
});

it.effect("keeps an email child's entries under a host-neutral root", () =>
  Effect.gen(function* () {
    const { head } = yield* Renderer.prerender(Shell, {}, { budget: 0, elements: [Email.name] });
    assert.deepStrictEqual<unknown>(head, {
      title: 'Shell',
      preview: EmailHead.preview('From the page'),
      meta: [],
      fonts: [],
      styles: [],
      html: { lang: 'de', dir: undefined },
    });
  }),
);

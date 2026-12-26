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

import { template, type Template } from './utils/render.ts';

function text(...args: Parameters<typeof template>) {
  return EmailRender.plainText(template(...args), {});
}

describe('plainText', () => {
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
      const written: ReadonlyArray<readonly [Template, string]> = [
        [(h) => h.body(h.div('a'), h.div('b')), 'a\nb'],
        [(h) => h.body(h.div('a'), cell(h)), 'a\nb'],
        [(h) => h.body(h.p('a'), h.div(), cell(h)), 'a\n\n\nb'],
        [(h) => h.body(h.p('a'), h.div(h.mso(h.p('o'))), cell(h)), 'a\n\n\nb'],
        [(h) => h.body(h.p('a'), h.div(), h.div(), h.p('b')), 'a\n\n\n\n\nb'],
        [(h) => h.body(h.div('a'), h.ul(h.li('b'))), 'a\n * b'],
      ];
      for (const [view, expected] of written) {
        const plain = yield* text(view);
        assert.strictEqual(plain, expected);
      }
    }),
  );

  it.effect("keeps a list item's line breaks, ends a list with its own and trims a quote's", () =>
    Effect.gen(function* () {
      const written: ReadonlyArray<readonly [Template, string]> = [
        [(h) => h.body(h.ul(h.li('f', h.p()), h.li('g'))), ' * f\n   \n   \n\n * g'],
        [(h) => h.body(h.ul(h.li(h.ol(h.li(h.p('a'))), ' d'))), ' * 1. a\n   d'],
        [(h) => h.body(h.blockquote(h.br, h.br, 'a', h.br, h.br, 'b', h.br, h.br)), '> a\n> \n> b'],
      ];
      for (const [view, expected] of written) {
        const plain = yield* text(view);
        assert.strictEqual(plain, expected);
      }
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

  it.effect('numbers a list from a start too large to count from', () =>
    Effect.gen(function* () {
      const plain = yield* text((h) =>
        h.body(h.ol.attr('start', '9007199254740992').children(h.li('a'), h.li('b'))),
      );
      assert.strictEqual(plain, ' 9007199254740992. a\n 9007199254740992. b');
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

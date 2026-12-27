import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawnIn, words } from './utils/drawn.ts';
import { lorem } from './utils/lorem.ts';
import { firstBookmarkTarget, glyphCodes } from './utils/read.ts';
import {
  dies,
  drawsTheSame,
  fixed,
  largePage,
  matchesFixture,
  render,
  renderInPage,
  renderText,
  type Template,
} from './utils/render.ts';

describe("react-pdf 4.9.2's text", () => {
  it.effect('standard fonts, sizes and kerning', () =>
    matchesFixture('text-basic', (h) =>
      h.document
        .props(fixed)
        .children(
          largePage(h).children(
            h.text('Hello world'),
            h.text.style({ fontSize: 12 }).children(lorem),
            h.text
              .style({ fontFamily: 'Times-Roman', fontWeight: 'bold', fontSize: 14 })
              .children(lorem),
            h.text
              .style({ fontFamily: 'Courier', fontStyle: 'italic', fontSize: 9, color: 'navy' })
              .children(lorem),
            h.text
              .style({ fontFamily: 'Helvetica-Bold', fontSize: '10pt' })
              .children('Kerning: AVATAR WAVE Type Today'),
          ),
        ),
    ),
  );

  it.effect('alignment and justification', () =>
    matchesFixture('text-alignment', (h) =>
      h.document
        .props(fixed)
        .children(
          largePage(h).children(
            ...(['left', 'center', 'right', 'justify'] as const).map((textAlign) =>
              h.text.style({ fontSize: 10, textAlign, marginBottom: 8 }).children(lorem),
            ),
          ),
        ),
    ),
  );

  it.effect('decoration lines in every style', () =>
    matchesFixture('text-decoration', (h) =>
      h.document
        .props(fixed)
        .children(
          largePage(h).children(
            h.text.style({ textDecoration: 'underline' }).children('Underlined text'),
            h.text.style({ textDecoration: 'line-through', color: 'red' }).children('Struck text'),
            h.text
              .style({ textDecoration: 'underline line-through', textDecorationColor: 'blue' })
              .children('Both lines'),
            h.text
              .style({ textDecoration: 'underline', textDecorationStyle: 'dashed' })
              .children('Dashed'),
            h.text
              .style({ textDecoration: 'underline', textDecorationStyle: 'dotted', fontSize: 30 })
              .children('Dotted'),
            h.text
              .style({ textDecoration: 'underline', textDecorationStyle: 'double' })
              .children('Double'),
            h.text
              .style({ textDecoration: 'underline', textDecorationStyle: 'wavy', fontSize: 24 })
              .children('Wavy line'),
            h.text
              .style({ textDecoration: 'underline' })
              .children(
                'Outer ',
                h.text.style({ textDecoration: 'line-through' }).children('inner'),
                ' after',
              ),
          ),
        ),
    ),
  );

  it.effect('nested text, spacing, line height, indent, transforms and offsets', () =>
    matchesFixture('text-nested', (h) =>
      h.document.props(fixed).children(
        largePage(h)
          .props({ size: [400, 1000] })
          .children(
            h.text
              .style({ fontSize: 12 })
              .children(
                'Plain ',
                h.text.style({ fontWeight: 'bold' }).children('bold '),
                h.text.style({ color: 'red', fontSize: 18 }).children('big red '),
                h.text
                  .style({ backgroundColor: 'yellow' })
                  .children(
                    'highlighted ',
                    h.text.style({ fontStyle: 'italic' }).children('nested'),
                  ),
                ' end.',
              ),
            h.text.style({ letterSpacing: 2 }).children('Spaced letters'),
            h.text.style({ letterSpacing: '10%', fontSize: 20 }).children('Percent spacing'),
            h.text.style({ lineHeight: 1.5, fontSize: 10 }).children(lorem),
            h.text.style({ lineHeight: '150%', fontSize: 10 }).children(lorem),
            h.text.style({ lineHeight: 18, fontSize: 10 }).children(lorem),
            h.text.style({ fontSize: 10, textIndent: 30 }).children(lorem),
            h.text.style({ textTransform: 'uppercase' }).children('upper case'),
            h.text.style({ textTransform: 'capitalize' }).children('capitalize every word'),
            h.text.style({ textTransform: 'upperfirst' }).children('upper first'),
            h.text.children(
              'H',
              h.text.style({ verticalAlign: 'sub', fontSize: 10 }).children('2'),
              'O and E = mc',
              h.text.style({ verticalAlign: 'super', fontSize: 10 }).children('2'),
            ),
          ),
      ),
    ),
  );

  it.effect('max lines, ellipsis and fixed heights', () =>
    matchesFixture('text-truncation', (h) =>
      h.document
        .props(fixed)
        .children(
          largePage(h).children(
            h.text.style({ fontSize: 12, maxLines: 2, marginBottom: 10 }).children(lorem),
            h.text
              .style({ fontSize: 12, maxLines: 2, textOverflow: 'ellipsis', marginBottom: 10 })
              .children(lorem),
            h.text
              .style({ fontSize: 12, height: 40, textOverflow: 'ellipsis', marginBottom: 10 })
              .children(lorem),
            h.text.style({ fontSize: 12, height: 30, backgroundColor: '#eee' }).children(lorem),
          ),
        ),
    ),
  );

  it.effect('text in rows, boxes, inherited styles and transforms', () =>
    matchesFixture('text-boxes', (h) =>
      h.document.props(fixed).children(
        largePage(h)
          .style({ backgroundColor: 'ivory' })
          .children(
            h.view
              .style({ flexDirection: 'row', marginBottom: 10 })
              .children(
                h.text.style({ backgroundColor: 'pink' }).children('In a row'),
                h.text.style({ backgroundColor: 'lightblue', marginLeft: 10 }).children('Second'),
              ),
            h.view
              .style({ flexDirection: 'row', marginBottom: 10 })
              .children(h.text.style({ backgroundColor: 'yellow', fontSize: 10 }).children(lorem)),
            h.text
              .style({
                padding: 10,
                borderRadius: 6,
                backgroundColor: 'white',
                fontSize: 10,
                marginBottom: 10,
              })
              .children(lorem),
            h.view
              .style({ opacity: 0.5, color: 'purple', fontSize: 16, fontFamily: 'Times-Roman' })
              .children(
                h.text('Inherited from a view'),
                h.text.style({ opacity: 1 }).children('Opaque'),
              ),
            h.view
              .style({ width: 120, transform: 'rotate(10deg)' })
              .children(h.text.style({ fontSize: 9, textAlign: 'justify' }).children(lorem)),
          ),
      ),
    ),
  );

  it.effect('hyphenation, soft hyphens and characters past ASCII', () =>
    matchesFixture('text-hyphenation', (h) =>
      h.document.props(fixed).children(
        largePage(h).children(
          h.view
            .style({ width: 80 })
            .children(
              h.text
                .style({ fontSize: 12 })
                .children(
                  'Internationalization characteristically accommodates incomprehensibilities.',
                ),
            ),
          h.view
            .style({ width: 80 })
            .children(
              h.text
                .style({ fontSize: 12, textAlign: 'justify' })
                .children(
                  'Internationalization characteristically accommodates incomprehensibilities.',
                ),
            ),
          h.view
            .style({ width: 60 })
            .children(
              h.text
                .style({ fontSize: 12 })
                .children('Super\u00ADcali\u00ADfragi\u00ADlistic well-known state-of-the-art'),
            ),
          h.view.style({ width: 80 }).children(
            h.text
              .style({ fontSize: 12 })
              .props({ hyphenationCallback: (word) => [word] })
              .children('Internationalization characteristically accommodates.'),
          ),
          h.text.style({ fontSize: 12 }).children('Café “quotes” — dash… €5 • ‰ end\u2028line'),
        ),
      ),
    ),
  );

  it.effect('empty texts, which take no lines', () =>
    matchesFixture('text-empty', (h) =>
      h.document
        .props(fixed)
        .children(
          largePage(h).children(
            h.text.style({ backgroundColor: 'red' }).children(''),
            h.text.style({ backgroundColor: 'blue' }),
            h.text('After the empty texts'),
          ),
        ),
    ),
  );

  it.effect('hyphenation callbacks with the fallback, explicit hyphens and a penalty', () =>
    matchesFixture('text-callbacks', (h) =>
      h.document.props(fixed).children(
        largePage(h).children(
          h.view.style({ width: 70 }).children(
            h.text
              .style({ fontSize: 12 })
              .props({
                hyphenationCallback: (word, fallback) =>
                  fallback(word).flatMap((part) => part.split(/(?<=-)/u)),
              })
              .children('Internationalization well-known co-operation'),
          ),
          h.view.style({ width: 70 }).children(
            h.text
              .style({ fontSize: 12 })
              .props({
                hyphenationCallback: (word) =>
                  word.length > 6
                    ? [{ string: word.slice(0, 4), hyphen: null }, word.slice(4)]
                    : [word],
              })
              .children('Internationalization characteristically'),
          ),
          h.view
            .style({ width: 90 })
            .children(
              h.text
                .style({ fontSize: 12, textAlign: 'justify' })
                .props({ hyphenationPenalty: 5000 })
                .children(
                  'Internationalization characteristically accommodates incomprehensibilities.',
                ),
            ),
        ),
      ),
    ),
  );

  it.effect('fonts shared across pages', () =>
    matchesFixture('text-pages', (h) =>
      h.document
        .props(fixed)
        .children(
          h.page
            .props({ size: [200, 200] })
            .children(
              h.text.style({ fontFamily: 'Times-Roman' }).children('Times first'),
              h.text.style({ fontFamily: 'Courier', opacity: 0.5 }).children('Courier'),
            ),
          h.page
            .props({ size: [200, 200] })
            .children(
              h.text('Helvetica later'),
              h.text.style({ fontFamily: 'Times-Roman' }).children('Times again'),
            ),
        ),
    ),
  );
});

describe('hyphens', () => {
  const words = 'Internationalization characteristically accommodates incomprehensibilities.';
  const whole = (word: string) => [word];
  const hyphen = '2d';

  it.effect('none keeps words whole in every text below it', () =>
    Effect.gen(function* () {
      const column = (
        style: Pdf.Style,
        props: Pick<Pdf.TextProps, 'hyphenationCallback'>,
      ): Template => {
        const narrow = { width: 80, fontSize: 12 };
        return (h) =>
          h.document.children(
            largePage(h)
              .style(style)
              .children(
                h.text.style(narrow).props(props).children(words),
                h.text.style(narrow).props({ ...props, render: () => words }),
                h.view.props({ render: () => h.text.style(narrow).props(props).children(words) }),
              ),
          );
      };
      const inherited = yield* render(column({ hyphens: 'none' }, {}));
      const each = yield* render(column({}, { hyphenationCallback: whole }));
      const unset = yield* render(column({}, {}));
      const auto = yield* render(column({ hyphens: 'auto' }, {}));
      assert.strictEqual(inherited, each);
      assert.notInclude(glyphCodes(inherited), hyphen);
      assert.include(glyphCodes(unset), hyphen);
      assert.strictEqual(auto, unset);
    }),
  );

  it.effect("gives way to a text's own hyphens and callback", () =>
    Effect.gen(function* () {
      const column =
        (outer: Pdf.Style, own: Pdf.Style, props: Pdf.TextProps): Template =>
        (h) =>
          h.document.children(
            largePage(h)
              .style({ ...outer, fontSize: 12 })
              .children(
                h.text
                  .style({ width: 80, ...own })
                  .props(props)
                  .children(words),
              ),
          );
      const auto = render(column({}, {}, {}));
      const letters = { hyphenationCallback: (word: string) => Array.from(word) };
      yield* drawsTheSame(render(column({ hyphens: 'none' }, { hyphens: 'auto' }, {})), auto);
      yield* drawsTheSame(
        render(
          column(
            { hyphens: 'none' },
            {},
            { hyphenationCallback: (word, fallback) => fallback(word) },
          ),
        ),
        auto,
      );
      yield* drawsTheSame(
        render(column({ hyphens: 'none' }, {}, letters)),
        render(column({}, {}, letters)),
      );
    }),
  );

  it.effect('none breaks after a hyphen the text has, and never draws one', () =>
    Effect.gen(function* () {
      const narrow =
        (style: Pdf.Style, text: string): Template =>
        (h) =>
          h.document.children(
            largePage(h)
              .style({ ...style, fontSize: 12 })
              .children(h.text.style({ width: 40 }).children(text)),
          );
      yield* drawsTheSame(
        render(narrow({ hyphens: 'none' }, 'well-known')),
        render(narrow({}, 'well-known')),
      );
      yield* drawsTheSame(
        render(narrow({ hyphens: 'none' }, 'fragi\u{AD}listic')),
        render(narrow({ hyphens: 'none' }, 'fragilistic')),
      );
    }),
  );

  it.effect('none keeps a word whole across nested texts, breaking after its own hyphen', () =>
    Effect.gen(function* () {
      const below = (start: string, bold: string, end: string) =>
        render((h) =>
          h.document.children(
            largePage(h)
              .style({ hyphens: 'none', fontSize: 12 })
              .children(
                h.text
                  .style({ width: 40 })
                  .children(start, h.text.style({ fontWeight: 'bold' }).children(bold), end),
                h.view.props({ bookmark: { title: 'Below' } }).children(),
              ),
          ),
        ).pipe(Effect.map(firstBookmarkTarget));
      const oneLine = yield* below('a', 'b', 'c');
      const twoLines = yield* below('a', '\n', 'c');
      const word = yield* below('Inter', 'nation', 'alization');
      const before = yield* below('well', '-known', '');
      const after = yield* below('well-', 'known', '');
      const minus = yield* below('-', '5000000000', '');
      const soft = yield* below('fragi', '\u{AD}', 'listic');
      assert.isDefined(oneLine);
      assert.notStrictEqual(oneLine, twoLines);
      assert.deepStrictEqual([word, minus, soft], [oneLine, oneLine, oneLine]);
      assert.deepStrictEqual([before, after], [twoLines, twoLines]);
    }),
  );
});

function nested(outer: Pdf.Style, inner: Pdf.Style) {
  return renderInPage((h) =>
    h.text.style(outer).children('outer ', h.text.style(inner).children('inner')),
  );
}

function linked(style: Pdf.Style) {
  return renderInPage((h) =>
    h.link.props({ src: 'https://example.com' }).children(h.text.style(style).children('go')),
  );
}

describe('a decoration line set again', () => {
  it.effect('is drawn inside an underlined text', () =>
    drawsTheSame(
      nested({ textDecoration: 'underline' }, { textDecoration: 'underline' }),
      nested({ textDecoration: 'underline' }, {}),
    ),
  );

  it.effect('is drawn inside a text with both lines', () =>
    drawsTheSame(
      nested({ textDecoration: 'underline line-through' }, { textDecoration: 'underline' }),
      nested({ textDecoration: 'underline line-through' }, {}),
    ),
  );

  it.effect('is drawn inside a link', () =>
    drawsTheSame(linked({ textDecoration: 'underline' }), linked({})),
  );
});

describe('text', () => {
  it.effect('is lowercased before it is drawn', () =>
    drawsTheSame(renderText({ textTransform: 'lowercase' }, 'ÉA Bc'), renderText({}, 'éa bc')),
  );

  it.effect('dies on a font family that is not a standard font', () =>
    dies(
      renderText({ fontFamily: 'Comic' }, 'x'),
      'Unknown font family: Comic. Load it with PdfAssets.layerFonts, or use one of Helvetica, Courier, Times-Roman, Helvetica-Bold, Helvetica-Oblique, Helvetica-BoldOblique, Courier-Bold, Courier-Oblique, Courier-BoldOblique, Times-Bold, Times-Italic, Times-BoldItalic',
    ),
  );

  it.effect('dies with the error a hyphenation callback throws', () =>
    dies(
      renderInPage((h) =>
        h.text
          .props({
            hyphenationCallback: () => {
              throw new Error('no hyphens here');
            },
          })
          .children('x'),
      ),
      'no hyphens here',
    ),
  );

  it.effect('renders on after a callback has thrown many times', () =>
    Effect.gen(function* () {
      const draw = (hyphenationCallback: (word: string) => ReadonlyArray<string>) =>
        renderInPage((h) => h.text.props({ hyphenationCallback }).children('x'));
      const throwing = draw(() => {
        throw new Error('no hyphens here');
      });
      yield* throwing.pipe(Effect.exit, Effect.repeat({ times: 1000 }));
      const pdf = yield* draw((word) => [word]);
      assert.include(pdf, '%%EOF');
    }),
  );
});

describe('text in its box', () => {
  it.effect('sits inside its border', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200] }, (h) => [
        h.text.style({ borderWidth: 5, padding: 3 }).children('word'),
      ]);
      assert.deepStrictEqual(text, [[28, 37]]);
    }),
  );

  it.effect('is aligned to the edge of a box its lines fill', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [87] }, (h) => [
        h.text.style({ textAlign: 'right', alignSelf: 'flex-start' }).children(words(3)),
      ]);
      assert.deepStrictEqual(text, [
        [21, 29],
        [45, 39],
      ]);
    }),
  );

  it.effect('keeps the lines its parent has no height for', () =>
    Effect.gen(function* () {
      const row = yield* drawnIn({ size: [200] }, (h) => [
        h.view.style({ flexDirection: 'row', height: 15 }).children(h.text.children(words(20))),
      ]);
      const own = yield* drawnIn({ size: [200] }, (h) => [
        h.text.style({ height: 25 }).children(words(30)),
      ]);
      assert.strictEqual(row.text.length, 4);
      assert.strictEqual(own.text.length, 2);
    }),
  );
});

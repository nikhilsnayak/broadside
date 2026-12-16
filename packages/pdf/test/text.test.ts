import type { Pdf } from '@broadside/pdf';
import { describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { dies, fixed, matchesFixture, render } from './utils/render.ts';

const lorem =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.';

const page = (h: Pdf.H<never>, style: Pdf.Style, size: Pdf.PageSize = [400, 600]) =>
  h.page.props({ size }).style({ padding: 20, ...style });

describe("react-pdf 4.9.2's text", () => {
  it.effect('standard fonts, sizes and kerning', () =>
    matchesFixture('text-basic', (h) =>
      h.document
        .props(fixed)
        .children(
          page(h, {}).children(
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
          page(h, {}).children(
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
          page(h, {}).children(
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
      h.document
        .props(fixed)
        .children(
          page(h, {}, [400, 1000]).children(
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
          page(h, {}).children(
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
        page(h, { backgroundColor: 'ivory' }).children(
          h.view
            .style({ flexDirection: 'row', marginBottom: 10 })
            .children(
              h.text.style({ backgroundColor: 'pink' }).children('In a row'),
              h.text.style({ backgroundColor: 'lightblue', marginLeft: 10 }).children('Second'),
            ),
          h.view
            .style({ flexDirection: 'row', marginBottom: 10 })
            .children(
              h.text
                .style({ textAlign: 'center', backgroundColor: 'yellow', fontSize: 10 })
                .children(lorem),
            ),
          h.view
            .style({ alignItems: 'center', marginBottom: 10 })
            .children(
              h.text
                .style({ textAlign: 'right', fontSize: 10 })
                .children('Short line\nand a longer second line'),
            ),
          h.text
            .style({
              padding: 10,
              border: '2 solid green',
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

  it.effect('hyphenation, soft hyphens and characters outside WinAnsi', () =>
    matchesFixture('text-hyphenation', (h) =>
      h.document.props(fixed).children(
        page(h, {}).children(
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
                .children('Super\u00adcali\u00adfragi\u00adlistic well-known state-of-the-art'),
            ),
          h.view.style({ width: 80 }).children(
            h.text
              .style({ fontSize: 12 })
              .props({ hyphenationCallback: (word) => [word] })
              .children('Internationalization characteristically accommodates.'),
          ),
          h.text
            .style({ fontSize: 12 })
            .children('Café “quotes” — dash… €5 • ‰ Ωmega 日本 😀 end\u2028line'),
        ),
      ),
    ),
  );

  it.effect('empty texts, which take no lines', () =>
    matchesFixture('text-empty', (h) =>
      h.document
        .props(fixed)
        .children(
          page(h, {}).children(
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
        page(h, {}).children(
          h.view.style({ width: 70 }).children(
            h.text
              .style({ fontSize: 12 })
              .props({
                hyphenationCallback: (word, fallback) =>
                  fallback(word).flatMap((part) => part.split(/(?<=-)/)),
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

describe('text', () => {
  it.effect('dies on a font family that is not a standard font', () =>
    dies(
      render((h) =>
        h.document.children(
          h.page.children(h.text.style({ fontFamily: 'Comic' as Pdf.FontFamily }).children('x')),
        ),
      ),
      'Unknown font family: Comic. Load it with PdfAssets.layerFonts, or use one of Helvetica, Courier, Times-Roman, Helvetica-Bold, Helvetica-Oblique, Helvetica-BoldOblique, Courier-Bold, Courier-Oblique, Courier-BoldOblique, Times-Bold, Times-Italic, Times-BoldItalic',
    ),
  );

  it.effect('dies with the error a hyphenation callback throws', () =>
    dies(
      render((h) =>
        h.document.children(
          h.page.children(
            h.text
              .props({
                hyphenationCallback: () => {
                  throw new Error('no hyphens here');
                },
              })
              .children('x'),
          ),
        ),
      ),
      'no hyphens here',
    ),
  );

  it.effect('renders on after a callback has thrown many times', () =>
    Effect.gen(function* () {
      const draw = (hyphenationCallback: (word: string) => ReadonlyArray<string>) =>
        render((h) =>
          h.document.children(h.page.children(h.text.props({ hyphenationCallback }).children('x'))),
        );
      const throwing = draw(() => {
        throw new Error('no hyphens here');
      });
      yield* Effect.repeat(Effect.exit(throwing), { times: 1000 });
      yield* draw((word) => [word]);
    }),
  );
});

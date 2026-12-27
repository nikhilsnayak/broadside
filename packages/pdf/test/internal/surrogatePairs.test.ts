import type { Font } from '@broadside/pdf/internal/font/font';
import { helvetica } from '@broadside/pdf/internal/font/standardFont';
import { styledFragments } from '@broadside/pdf/internal/text/fragments';
import { layoutText, shapeText } from '@broadside/pdf/internal/text/layoutText';
import { assert, describe, it } from '@effect/vitest';

const arrowFont: Font = {
  ...helvetica,
  hasGlyph: () => true,
  layout: (text) => {
    const { glyphs, positions } = helvetica.layout(text.replaceAll('->', '—'));
    const arrow = [0x2d, 0x3e];
    return {
      glyphs: glyphs.map((glyph) => (glyph.id === 0x97 ? { ...glyph, codePoints: arrow } : glyph)),
      positions,
    };
  },
};

describe('characters above U+FFFF', () => {
  it('are drawn on the line that holds them', () => {
    const fragments = styledFragments(
      {
        _tag: 'Inline',
        style: { fontSize: 10 },
        link: undefined,
        children: ['𠮷 2024 -> 2025'],
      },
      () => [arrowFont],
      undefined,
    );
    const lines = layoutText(
      shapeText(fragments, {
        hyphenate: (word) => [word],
        hyphens: undefined,
        hyphenationCallback: undefined,
        hyphenationPenalty: undefined,
      }),
      {
        width: 34,
        height: Infinity,
        maxLines: undefined,
        truncate: false,
        exclusions: [],
      },
    ).map(({ string, runs }) => ({
      string,
      drawn: String.fromCodePoint(
        ...runs.flatMap(({ glyphs }) => glyphs.flatMap(({ codePoints }) => codePoints)),
      ),
    }));
    assert.deepStrictEqual(lines, [
      { string: '𠮷 2024 ', drawn: '𠮷 2024 ' },
      { string: '-> ', drawn: '-> ' },
      { string: '2025', drawn: '2025' },
    ]);
  });
});

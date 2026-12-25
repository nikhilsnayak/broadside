import type { Font } from '@broadside/pdf/internal/font/font';
import { helvetica } from '@broadside/pdf/internal/font/standardFont';
import { styledFragments } from '@broadside/pdf/internal/text/fragments';
import { layoutText } from '@broadside/pdf/internal/text/layoutText';
import { assert, describe, it } from '@effect/vitest';

const fontWithoutOneJoinedLetter: Font = {
  ...helvetica,
  hasGlyph: () => true,
  layout: (text) => {
    const joined = text.normalize('NFC').replaceAll('ế', 'ê\u{301}');
    const glyphs = Array.from(joined, (character) => ({
      id: 1,
      codePoints: [character.codePointAt(0) ?? 0],
      advanceWidth: 1000,
    }));
    return {
      glyphs,
      positions: glyphs.map(({ advanceWidth }) => ({
        xAdvance: advanceWidth,
        yAdvance: 0,
        xOffset: 0,
        yOffset: 0,
        advanceWidth,
      })),
    };
  },
};

function drawnLines(text: string): ReadonlyArray<string> {
  const fragments = styledFragments(
    { _tag: 'Inline', style: { fontSize: 10 }, link: undefined, children: [text] },
    () => [fontWithoutOneJoinedLetter],
    undefined,
  );
  return layoutText(
    fragments,
    { width: 75, height: Infinity, maxLines: undefined, truncate: false, exclusions: [] },
    {
      hyphenate: (word) => [word],
      hyphens: undefined,
      hyphenationCallback: undefined,
      hyphenationPenalty: undefined,
    },
  ).map(({ runs }) =>
    String.fromCodePoint(
      ...runs.flatMap(({ glyphs }) => glyphs.flatMap(({ codePoints }) => codePoints)),
    ).normalize('NFC'),
  );
}

describe('letters stored apart from their accents', () => {
  it('are drawn on the line that holds them', () => {
    for (const [text, lines] of [
      ['café creme brulee', ['café ', 'creme ', 'brulee']],
      ['Huế Huế nam', ['Huế ', 'Huế ', 'nam']],
      ['한국어 한국어 글', ['한국어 한국어 ', '글']],
    ] as const) {
      assert.deepStrictEqual(drawnLines(text.normalize('NFD')), lines);
    }
  });
});

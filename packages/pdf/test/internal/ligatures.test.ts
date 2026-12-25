import type { Font } from '@broadside/pdf/internal/font/font';
import { helvetica } from '@broadside/pdf/internal/font/standardFont';
import { styledFragments } from '@broadside/pdf/internal/text/fragments';
import { layoutText } from '@broadside/pdf/internal/text/layoutText';
import { assert, describe, it } from '@effect/vitest';

const ligatureFont: Font = {
  ...helvetica,
  layout: (text) => {
    const glyphs = Array.from(text.matchAll(/ffi|./gu), ([letters]) => ({
      id: 1,
      codePoints: Array.from(letters, (letter) => letter.codePointAt(0) ?? 0),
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

function drawnLines(syllables: ReadonlyArray<string>) {
  const fragments = styledFragments(
    { _tag: 'Inline', style: { fontSize: 10 }, link: undefined, children: [syllables.join('')] },
    () => [ligatureFont],
    undefined,
  );
  return layoutText(
    fragments,
    { width: 35, height: Infinity, maxLines: undefined, truncate: false, exclusions: [] },
    {
      hyphenate: () => syllables,
      hyphens: undefined,
      hyphenationCallback: undefined,
      hyphenationPenalty: undefined,
    },
  ).map(({ runs }) =>
    String.fromCodePoint(
      ...runs.flatMap(({ glyphs }) => glyphs.flatMap(({ codePoints }) => codePoints)),
    ),
  );
}

describe('a ligature at the end of a run', () => {
  it('is drawn on both lines when a line breaks inside it', () => {
    assert.deepStrictEqual(drawnLines(['graf', 'fi']), ['graf-', 'fi']);
    assert.deepStrictEqual(drawnLines(['graff', 'i']), ['graff-', 'i']);
  });
});

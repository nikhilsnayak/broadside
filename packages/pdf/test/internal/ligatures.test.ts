import type { Font } from '@broadside/pdf/internal/font/font';
import { helvetica } from '@broadside/pdf/internal/font/standardFont';
import { styledFragments } from '@broadside/pdf/internal/text/fragments';
import { layoutText, shapeText } from '@broadside/pdf/internal/text/layoutText';
import { assert, describe, it } from '@effect/vitest';

const ligatureFont: Font = {
  ...helvetica,
  layout: (text) => {
    const glyphs = Array.from(text.matchAll(/ffi|./gu), ([letters]) => ({
      id: 1,
      codePoints: Array.from(letters, (letter) => letter.codePointAt(0) ?? 0),
      advanceWidth: 1000 * letters.length,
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

function drawnLines(words: ReadonlyArray<ReadonlyArray<string>>, width: number) {
  const syllablesOf = new Map(words.map((syllables) => [syllables.join(''), syllables]));
  const fragments = styledFragments(
    {
      _tag: 'Inline',
      style: { fontSize: 10 },
      link: undefined,
      children: [[...syllablesOf.keys()].join(' ')],
    },
    () => [ligatureFont],
    undefined,
  );
  return layoutText(
    shapeText(fragments, {
      hyphenate: (word) => syllablesOf.get(word) ?? [word],
      hyphens: undefined,
      hyphenationCallback: undefined,
      hyphenationPenalty: undefined,
    }),
    {
      width,
      height: Infinity,
      maxLines: undefined,
      truncate: false,
      exclusions: [],
    },
  ).map(({ runs }) =>
    String.fromCodePoint(
      ...runs.flatMap(({ glyphs }) => glyphs.flatMap(({ codePoints }) => codePoints)),
    ),
  );
}

describe('a ligature at the end of a run', () => {
  it('is drawn on both lines when a line breaks inside it', () => {
    assert.deepStrictEqual(drawnLines([['graf', 'fi']], 35), ['graf-', 'fi']);
    assert.deepStrictEqual(drawnLines([['graff', 'i']], 35), ['graff-', 'i']);
  });

  it('is measured as it is drawn on each line', () => {
    assert.deepStrictEqual(drawnLines([['a'], ['graf', 'fi']], 61), ['a ', 'graffi']);
  });

  it('draws each letter once when lines break around every letter', () => {
    assert.deepStrictEqual(drawnLines([['f', 'f', 'i']], 5), ['f-', 'f-', 'i']);
  });
});

import type { Font } from '@broadside/pdf/internal/font/font';
import { helvetica } from '@broadside/pdf/internal/font/standardFont';
import { hyphenator } from '@broadside/pdf/internal/hyphenation/hyphenate';
import { type Inline, styledFragments } from '@broadside/pdf/internal/text/fragments';
import { layoutText, shapeText } from '@broadside/pdf/internal/text/layoutText';
import { assert, describe, it } from '@effect/vitest';

const squareFont: Font = {
  ...helvetica,
  hasGlyph: () => true,
  layout: (text) => {
    const glyphs = Array.from(text, (character) => ({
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

function inline(children: Inline['children'], style: Inline['style'] = {}): Inline {
  return { _tag: 'Inline', style: { fontSize: 10, ...style }, link: undefined, children };
}

function lines(width: number, ...children: Inline['children']) {
  return layoutText(
    shapeText(
      styledFragments(inline(children), () => [helvetica, squareFont], undefined),
      {
        hyphenate: hyphenator(),
        hyphens: undefined,
        hyphenationCallback: undefined,
        hyphenationPenalty: undefined,
      },
    ),
    {
      width,
      height: Infinity,
      maxLines: undefined,
      truncate: false,
      exclusions: [],
    },
  ).map(({ string }) => string);
}

describe('Chinese and Japanese text', () => {
  it('breaks between characters in a nested text and after an emoji', () => {
    const underlined = inline(['字漢字漢字漢字漢'], { textDecoration: 'underline' });
    assert.deepStrictEqual(lines(55, '漢字', underlined), ['漢字字漢字', '漢字漢字漢']);
    assert.deepStrictEqual(lines(55, '漢✨字漢字漢字漢字漢'), ['漢✨字漢字', '漢字漢字漢']);
  });

  it('keeps the breaks of digits in another font', () => {
    assert.deepStrictEqual(lines(55, '対象年度2024、2025、2026、2027'), [
      '対象年度',
      '2024、2025',
      '、2026、',
      '2027',
    ]);
    assert.deepStrictEqual(lines(30, '合計1,000円、2,000円'), [
      '合計',
      '1,000',
      '円、',
      '2,000',
      '円',
    ]);
    assert.deepStrictEqual(lines(55, '日付2026-12-25'), ['日付', '2026-12-25']);
  });

  it('keeps the breaks of a nested date and price', () => {
    assert.deepStrictEqual(lines(55, '日付', inline(['2026-12-25'])), ['日付2026-', '12-25']);
    assert.deepStrictEqual(lines(30, '価格', inline(['₹500'])), ['価格', '₹500']);
  });
});

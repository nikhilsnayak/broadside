import type { Font } from '@broadside/pdf/internal/font/font';
import { helvetica } from '@broadside/pdf/internal/font/standardFont';
import { styledFragments } from '@broadside/pdf/internal/text/fragments';
import { itemize } from '@broadside/pdf/internal/text/itemize';
import { layoutText, shapeText } from '@broadside/pdf/internal/text/layoutText';
import { assert, describe, it } from '@effect/vitest';

function fontDrawing(shape: (text: string) => string): Font {
  return {
    ...helvetica,
    hasGlyph: () => true,
    layout: (text) => {
      const glyphs = Array.from(shape(text), (character) => ({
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
}

const fontWithoutOneJoinedLetter = fontDrawing((text) =>
  text.normalize('NFC').replaceAll('ế', 'ê\u{301}'),
);

const fontThatReorders = fontDrawing((text) =>
  text.normalize('NFC').replaceAll('\u{929}\u{93F}', '\u{93F}\u{929}'),
);

const fontThatSplitsAm = fontDrawing((text) =>
  text
    .replaceAll(/(\u{E49}?)\u{E33}/gu, '\u{E4D}$1\u{E32}')
    .replaceAll(/(\u{EC9}?)\u{EB3}/gu, '\u{ECD}$1\u{EB2}'),
);

const fontThatKeepsAm = fontDrawing((text) => text);

function drawSplitVowels(text: string) {
  return text
    .replaceAll(/(\p{Lo}?)\u{9CB}/gu, (_, letter) => `\u{9C7}${letter || '\u{25CC}'}\u{9BE}`)
    .replaceAll(/(\p{Lo}?)\u{17C4}/gu, (_, letter) => `\u{17C1}${letter || '\u{25CC}'}\u{17C4}`);
}

const fontThatSplitsVowels = fontDrawing(drawSplitVowels);

function fragmentsOf(text: string, font: Font) {
  return styledFragments(
    { _tag: 'Inline', style: { fontSize: 10 }, link: undefined, children: [text] },
    () => [font],
    undefined,
  );
}

function drawnLines(
  text: string,
  font: Font,
  hyphenationCallback?: (word: string) => ReadonlyArray<string>,
): ReadonlyArray<string> {
  return layoutText(
    shapeText(fragmentsOf(text, font), {
      hyphenate: (word) => [word],
      hyphens: undefined,
      hyphenationCallback,
      hyphenationPenalty: undefined,
    }),
    {
      width: 75,
      height: Infinity,
      maxLines: undefined,
      truncate: false,
      exclusions: [],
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
      assert.deepStrictEqual(drawnLines(text.normalize('NFD'), fontWithoutOneJoinedLetter), lines);
    }
  });

  it('stay as stored where the font draws them in another order', () => {
    const text = '\u{928}\u{93C}\u{93F}';
    const items = itemize(fragmentsOf(text, fontThatReorders));
    assert.deepStrictEqual(
      items.map(({ string }) => string),
      [text],
    );
  });
});

describe('the Thai and Lao vowel am', () => {
  const thai = 'กำลัง ทำงาน น้ำใจ ทำ';

  it('is drawn whole on the line that holds it, where the font splits it', () => {
    for (const [text, lines] of [
      [thai, ['ก\u{E4D}าลัง ', 'ท\u{E4D}างาน ', 'น\u{E4D}้าใจ ', 'ท\u{E4D}า']],
      ['ກຳລັງ ທຳງານ ນ້ຳໃຈ ທຳ', ['ກ\u{ECD}າລັງ ', 'ທ\u{ECD}າງານ ', 'ນ\u{ECD}້າໃຈ ', 'ທ\u{ECD}າ']],
    ] as const) {
      assert.deepStrictEqual(drawnLines(text, fontThatSplitsAm), lines);
    }
  });

  it('stays one letter where the font keeps it', () => {
    assert.strictEqual(drawnLines(thai, fontThatKeepsAm).join(''), thai);
  });

  it('reaches a hyphenationCallback as stored, and can be cut from its tone mark', () => {
    const words: Array<string> = [];
    const lines = drawnLines(thai, fontThatSplitsAm, (word) => {
      words.push(word);
      return Array.from(word);
    });
    assert.deepStrictEqual(words, thai.split(/( )/u));
    assert.strictEqual(
      lines.join('').replaceAll('-', ''),
      'ก\u{E4D}าลัง ท\u{E4D}างาน น\u{E4D}้าใจ ท\u{E4D}า',
    );
  });
});

describe('vowels a font draws in two parts', () => {
  const bengali = 'ভালো খাবার কোথাও ভালো';
  const khmer = 'គោលរ គោលរ គោ';

  it('are drawn whole on the line that holds them', () => {
    for (const [text, lines] of [
      [bengali, ['ভালো ', 'খাবার ', 'কোথাও ', 'ভালো']],
      [khmer, ['គោលរ ', 'គោលរ ', 'គោ']],
    ] as const) {
      assert.deepStrictEqual(drawnLines(text, fontThatSplitsVowels), lines.map(drawSplitVowels));
    }
  });

  it('stay one character where the font keeps them', () => {
    assert.strictEqual(
      drawnLines(
        bengali,
        fontDrawing((text) => text),
      ).join(''),
      bengali,
    );
  });

  it('reach a hyphenationCallback as stored', () => {
    const words: Array<string> = [];
    const lines = drawnLines(bengali, fontThatSplitsVowels, (word) => {
      words.push(word);
      return Array.from(word);
    });
    assert.deepStrictEqual(words, bengali.split(/( )/u));
    assert.strictEqual(lines.join('').replaceAll('-', ''), drawSplitVowels(bengali));
  });
});

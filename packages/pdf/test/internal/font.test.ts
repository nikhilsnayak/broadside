import { resolveFont } from '@broadside/pdf/internal/font';
import { assert, describe, it } from '@effect/vitest';

describe('standard fonts', () => {
  it('measure a character past WinAnsi as .notdef, keeping its code', () => {
    const font = resolveFont('Helvetica', 400, 'normal');
    const past = font.layout('A中V');
    const notdef = font.layout('A\u0000V');
    assert.deepStrictEqual(past.positions, notdef.positions);
    assert.deepStrictEqual(
      past.glyphs.map((glyph) => glyph.id),
      [65, 0x4e2d, 86],
    );
  });
});

import type { PdfRef, IndirectObject } from '../file/pdfSyntax.ts';

export interface Glyph {
  readonly id: number;
  readonly codePoints: ReadonlyArray<number>;
  readonly advanceWidth: number;
}

export interface Position {
  readonly xAdvance: number;
  readonly yAdvance: number;
  readonly xOffset: number;
  readonly yOffset: number;
  readonly advanceWidth: number;
}

export interface FontProgram {
  readonly encode: (glyph: Glyph) => string;
  readonly objects: (ref: () => PdfRef, font: PdfRef) => ReadonlyArray<IndirectObject>;
}

export interface Font {
  readonly ascent: number;
  readonly ascender: number;
  readonly descent: number;
  readonly lineGap: number;
  readonly unitsPerEm: number;
  readonly hasGlyph: (codePoint: number) => boolean;
  readonly code: (codePoint: number) => number;
  readonly glyph: (codePoint: number) => Glyph;
  readonly layout: (text: string) => {
    readonly glyphs: ReadonlyArray<Glyph>;
    readonly positions: ReadonlyArray<Position>;
  };
  readonly program: (id: string) => FontProgram;
}

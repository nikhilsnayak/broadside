// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/font/afm.js

export interface Metrics {
  readonly name: string;
  readonly bbox: readonly [number, number, number, number];
  readonly ascender: number;
  readonly descender: number;
  readonly xHeight: number;
  readonly capHeight: number;
  readonly glyphNames: string;
  readonly glyphWidths: ReadonlyArray<number>;
  readonly kernPairs: ReadonlyArray<number | ReadonlyArray<number>>;
}

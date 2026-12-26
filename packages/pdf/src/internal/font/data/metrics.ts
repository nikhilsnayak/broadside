// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/font/afm.js

export interface Metrics {
  readonly ascender: number;
  readonly glyphWidths: ReadonlyArray<number>;
  readonly kernPairs: ReadonlyArray<number | ReadonlyArray<number>>;
}

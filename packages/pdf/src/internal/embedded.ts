// Ported from pdfkit's `EmbeddedFont` (lib/font/embedded.js), MIT License, Copyright (c) 2014
// Devon Govett, and react-pdf's glyph encoding (packages/render/src/operations/encodeGlyphs.ts),
// MIT License, Copyright (c) 2017-present Diego Muracciole.

import * as Effect from 'effect/Effect';
import type * as fontkit from 'fontkit';

import { CorruptError, UnsupportedError } from '../PdfAssets.ts';
import { owned, reasonOf } from './bytes.ts';
import type { Font, FontProgram, Glyph } from './font.ts';
import { latin1, PdfRef, PdfString } from './object.ts';

function hex(value: number) {
  return value.toString(16).padStart(4, '0');
}

function utf16(codePoint: number) {
  return Array.from({ length: codePoint > 0xffff ? 2 : 1 }, (_, index) =>
    hex(String.fromCodePoint(codePoint).charCodeAt(index)),
  );
}

function toUnicode(unicode: ReadonlyArray<ReadonlyArray<number>>) {
  const entries = unicode.map((codePoints) => `<${codePoints.flatMap(utf16).join(' ')}>`);
  const ranges = Array.from({ length: Math.ceil(entries.length / 256) }, (_, chunk) => {
    const start = chunk * 256;
    const end = Math.min(start + 256, entries.length);
    return `<${hex(start)}> <${hex(end - 1)}> [${entries.slice(start, end).join(' ')}]`;
  });
  return `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo <<
  /Registry (Adobe)
  /Ordering (UCS)
  /Supplement 0
>> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000><ffff>
endcodespacerange
${ranges.length} beginbfrange
${ranges.join('\n')}
endbfrange
endcmap
CMapName currentdict /CMap defineresource pop
end
end
`;
}

interface Table {
  readonly offset: number;
  readonly length: number;
  readonly compLength?: number;
}

export interface EmbeddableFont extends fontkit.Font {
  readonly directory: { readonly tables: Readonly<Record<string, Table>> };
  readonly post: { readonly isFixedPitch: number };
  readonly head: { readonly macStyle: { readonly italic: boolean } };
}

function flagsOf(font: EmbeddableFont) {
  const familyClass = (font['OS/2']?.sFamilyClass ?? 0) >> 8;
  return (
    (font.post.isFixedPitch ? 1 : 0) |
    (familyClass >= 1 && familyClass <= 7 ? 1 << 1 : 0) |
    (1 << 2) |
    (familyClass === 10 ? 1 << 3 : 0) |
    (font.head.macStyle.italic ? 1 << 6 : 0)
  );
}

function program(font: EmbeddableFont, name: string, id: string): FontProgram {
  const scale = 1000 / font.unitsPerEm;
  const subset = font.createSubset();
  const widths = [font.getGlyph(0).advanceWidth * scale];
  const unicode: Array<ReadonlyArray<number>> = [[0]];
  return {
    encode: (glyph) => {
      const code = subset.includeGlyph(glyph.id);
      widths[code] ??= glyph.advanceWidth * scale;
      unicode[code] ??= glyph.codePoints;
      return hex(code);
    },
    objects: (ref, target) => {
      const file = ref();
      const descriptor = ref();
      const descendant = ref();
      const cmap = ref();
      const { bbox } = font;
      const isCff = 'cff' in subset;
      const tag = Array.from({ length: 6 }, (_, index) =>
        String.fromCharCode((id.charCodeAt(index + 1) || 73) + 17),
      ).join('');
      const baseFont = `${tag}+${name.replaceAll(' ', '_')}`;
      return [
        {
          ref: file,
          value: isCff ? { Subtype: 'CIDFontType0C' } : {},
          stream: owned(subset.encode()),
        },
        {
          ref: descriptor,
          value: {
            Type: 'FontDescriptor',
            FontName: baseFont,
            Flags: flagsOf(font),
            FontBBox: [bbox.minX * scale, bbox.minY * scale, bbox.maxX * scale, bbox.maxY * scale],
            ItalicAngle: font.italicAngle,
            Ascent: font.ascent * scale,
            Descent: font.descent * scale,
            CapHeight: (font.capHeight || font.ascent) * scale,
            XHeight: (font.xHeight || 0) * scale,
            StemV: 0,
            ...(isCff ? { FontFile3: file } : { FontFile2: file }),
          },
        },
        {
          ref: descendant,
          value: {
            Type: 'Font',
            Subtype: isCff ? 'CIDFontType0' : 'CIDFontType2',
            BaseFont: baseFont,
            CIDSystemInfo: {
              Registry: new PdfString('Adobe'),
              Ordering: new PdfString('Identity'),
              Supplement: 0,
            },
            FontDescriptor: descriptor,
            W: [0, widths],
            ...(isCff ? {} : { CIDToGIDMap: 'Identity' }),
          },
        },
        { ref: cmap, value: {}, stream: latin1(toUnicode(unicode)) },
        {
          ref: target,
          value: {
            Type: 'Font',
            Subtype: 'Type0',
            BaseFont: baseFont,
            Encoding: 'Identity-H',
            DescendantFonts: [descendant],
            ToUnicode: cmap,
          },
        },
      ];
    },
  };
}

function glyphOf({ id, codePoints, advanceWidth }: fontkit.Glyph): Glyph {
  return {
    id,
    codePoints,
    advanceWidth,
  };
}

export function embeddedFont(font: EmbeddableFont, family: string): Font {
  const name = font.postscriptName || family;
  return {
    ascent: font.ascent,
    ascender: (font.ascent * 1000) / font.unitsPerEm,
    descent: font.descent,
    lineGap: font.lineGap,
    unitsPerEm: font.unitsPerEm,
    hasGlyph: (codePoint) => font.hasGlyphForCodePoint(codePoint),
    code: (codePoint) => codePoint,
    glyph: (codePoint) => glyphOf(font.glyphForCodePoint(codePoint)),
    layout: (text) => {
      const run = font.layout(text, undefined, undefined, undefined, 'ltr');
      const glyphs = run.glyphs.map(glyphOf);
      return {
        glyphs,
        positions: run.positions.map(({ xAdvance, yAdvance, xOffset, yOffset }, index) => ({
          xAdvance,
          yAdvance,
          xOffset,
          yOffset,
          advanceWidth: glyphs[index]?.advanceWidth ?? 0,
        })),
      };
    },
    program: (id) => program(font, name, id),
  };
}

const outlines = ['glyf', 'CFF '];

export function unsupportedFont(family: string) {
  return new UnsupportedError({
    message: `the font for "${family}" isn't a TrueType, OpenType or WOFF file with TrueType or CFF outlines`,
  });
}

export function corruptFont(family: string) {
  return (cause: unknown) =>
    new CorruptError({
      message: `the font for "${family}" can't be read: ${reasonOf(cause)}`,
      cause,
    });
}

export const parseEmbedded = Effect.fnUntraced(function* (
  create: typeof fontkit.create,
  bytes: Uint8Array,
  family: string,
): Effect.fn.Return<Font, UnsupportedError | CorruptError> {
  const corrupt = corruptFont(family);
  const parsed = yield* Effect.try({
    try: () => create(bytes) as EmbeddableFont,
    catch: corrupt,
  });
  const { tables } = parsed.directory;
  if (!outlines.some((tag) => Object.hasOwn(tables, tag))) {
    return yield* unsupportedFont(family);
  }
  for (const [tag, { offset, length, compLength }] of Object.entries(tables)) {
    if (offset + (compLength ?? length) > bytes.length) {
      return yield* corrupt(`it ends inside its ${tag.trim()} table`);
    }
  }
  return yield* Effect.try({
    try: () => {
      const font = embeddedFont(parsed, family);
      font.layout(' A');
      font.program('F1').objects(() => new PdfRef(1), new PdfRef(1));
      return font;
    },
    catch: corrupt,
  });
});

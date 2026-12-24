// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/font/embedded.js
// - react-pdf: packages/render/src/operations/encodeGlyphs.ts

import type * as fontkit from 'fontkit';

import { owned } from '../bytes.ts';
import { PdfString, latin1, type PdfRef } from '../file/pdfSyntax.ts';
import type { FontProgram } from './font.ts';
import { hex, toUnicode } from './toUnicode.ts';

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
  const fixedPitch = font.post.isFixedPitch ? 1 : 0;
  const serif = familyClass >= 1 && familyClass <= 7 ? 1 << 1 : 0;
  const symbolic = 1 << 2;
  const script = familyClass === 10 ? 1 << 3 : 0;
  const italic = font.head.macStyle.italic ? 1 << 6 : 0;
  return fixedPitch | serif | symbolic | script | italic;
}

function subsetTag(id: string) {
  return Array.from({ length: 6 }, (_, index) =>
    String.fromCharCode((id.charCodeAt(index + 1) || 73) + 17),
  ).join('');
}

export function embeddedProgram(font: EmbeddableFont, name: string, id: string): FontProgram {
  const scale = 1000 / font.unitsPerEm;
  const subset = font.createSubset();
  const widths = [font.getGlyph(0).advanceWidth * scale];
  const codePointsByCode: Array<ReadonlyArray<number>> = [[0]];

  const objects = (ref: () => PdfRef, target: PdfRef) => {
    const file = ref();
    const descriptor = ref();
    const descendant = ref();
    const cmap = ref();
    const { bbox } = font;
    const isCff = 'cff' in subset;
    const baseFont = `${subsetTag(id)}+${name.replaceAll(' ', '_')}`;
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
          [isCff ? 'FontFile3' : 'FontFile2']: file,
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
          CIDToGIDMap: isCff ? undefined : 'Identity',
        },
      },
      { ref: cmap, value: {}, stream: latin1(toUnicode(codePointsByCode)) },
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
  };

  return {
    encode: (glyph) => {
      const code = subset.includeGlyph(glyph.id);
      widths[code] ??= glyph.advanceWidth * scale;
      codePointsByCode[code] ??= glyph.codePoints;
      return hex(code);
    },
    objects,
  };
}

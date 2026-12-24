// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/font/afm.js, lib/font/standard.js
// - react-pdf: packages/font/src/standard-font.ts, packages/render/src/operations/encodeGlyphs.ts

import { metrics as courier } from './data/Courier.ts';
import { metrics as courierBold } from './data/CourierBold.ts';
import { metrics as courierBoldOblique } from './data/CourierBoldOblique.ts';
import { metrics as courierOblique } from './data/CourierOblique.ts';
import { metrics as helveticaRegular } from './data/Helvetica.ts';
import { metrics as helveticaBold } from './data/HelveticaBold.ts';
import { metrics as helveticaBoldOblique } from './data/HelveticaBoldOblique.ts';
import { metrics as helveticaOblique } from './data/HelveticaOblique.ts';
import type { Metrics } from './data/metrics.ts';
import { metrics as timesBold } from './data/TimesBold.ts';
import { metrics as timesBoldItalic } from './data/TimesBoldItalic.ts';
import { metrics as timesItalic } from './data/TimesItalic.ts';
import { metrics as timesRoman } from './data/TimesRoman.ts';
import type { Font, Glyph } from './font.ts';
import { glyphNameOf, outputCode } from './winAnsi.ts';

const softHyphen = 0xad;

function descentOf(name: string) {
  if (name.startsWith('Times')) {
    return -220;
  }
  return name.startsWith('Courier') ? -230 : -200;
}

function kerningOf({ kernPairs }: Metrics, names: ReadonlyArray<string>) {
  const kerning = new Map<string, number>();
  for (let index = 0; index < kernPairs.length; index += 2) {
    const amount = kernPairs[index] as number;
    let pair = 0;
    for (const delta of kernPairs[index + 1] as ReadonlyArray<number>) {
      pair += delta;
      const left = names[Math.floor(pair / names.length)];
      const right = names[pair % names.length];
      kerning.set(`${left}\0${right}`, amount);
    }
  }
  return kerning;
}

function glyphOf(code: number, advanceWidth: number): Glyph {
  return { id: code, codePoints: [code], advanceWidth };
}

function fontOf(metrics: Metrics): Font {
  const names = metrics.glyphNames.split(' ');
  const widths = new Map(names.map((name, index) => [name, metrics.glyphWidths[index] ?? 0]));
  const kerning = kerningOf(metrics, names);
  const widthOf = (name: string) => widths.get(name) ?? 0;

  return {
    ascent: 900,
    ascender: metrics.ascender,
    descent: descentOf(metrics.name),
    lineGap: 0,
    unitsPerEm: 1000,
    hasGlyph: (codePoint) => glyphNameOf(outputCode(codePoint)) !== '.notdef',
    code: outputCode,
    glyph: (codePoint) => glyphOf(codePoint, 400),
    layout: (text) => {
      const codes = Array.from(text, (char) => outputCode(char.codePointAt(0) ?? 0));
      const glyphNames = codes.map(glyphNameOf);
      const advanceWidths = glyphNames.map((name, index) =>
        text.charCodeAt(index) === softHyphen ? 0 : widthOf(name),
      );
      return {
        glyphs: codes.map((code, index) => glyphOf(code, advanceWidths[index] ?? 0)),
        positions: glyphNames.map((name, index) => ({
          xAdvance: widthOf(name) + (kerning.get(`${name}\0${glyphNames[index + 1]}`) ?? 0),
          yAdvance: 0,
          xOffset: 0,
          yOffset: 0,
          advanceWidth: advanceWidths[index] ?? 0,
        })),
      };
    },
    program: () => ({
      encode: ({ id }) => `00${id.toString(16)}`.slice(-2),
      objects: (_, font) => [
        {
          ref: font,
          value: {
            Type: 'Font',
            BaseFont: metrics.name,
            Subtype: 'Type1',
            Encoding: 'WinAnsiEncoding',
          },
        },
      ],
    }),
  };
}

const metricsByName = {
  Courier: courier,
  'Courier-Bold': courierBold,
  'Courier-Oblique': courierOblique,
  'Courier-BoldOblique': courierBoldOblique,
  Helvetica: helveticaRegular,
  'Helvetica-Bold': helveticaBold,
  'Helvetica-Oblique': helveticaOblique,
  'Helvetica-BoldOblique': helveticaBoldOblique,
  'Times-Roman': timesRoman,
  'Times-Bold': timesBold,
  'Times-Italic': timesItalic,
  'Times-BoldItalic': timesBoldItalic,
} as const;

export type StandardFontName = keyof typeof metricsByName;

const fonts = new Map<StandardFontName, Font>();

export function standardFont(name: StandardFontName): Font {
  const known = fonts.get(name);
  if (known !== undefined) {
    return known;
  }
  const font = fontOf(metricsByName[name]);
  fonts.set(name, font);
  return font;
}

export const helvetica: Font = standardFont('Helvetica');

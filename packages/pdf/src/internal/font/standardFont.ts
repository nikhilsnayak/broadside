// Ported from pdfkit's standard fonts (lib/font/afm.js, lib/font/standard.js), MIT License,
// Copyright (c) 2014 Devon Govett, and react-pdf's standard font and font store
// (packages/font/src: standard-font.ts, font-family.ts, index.ts), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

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
import { characters, outputCode } from './winAnsi.ts';

const descents = { Times: -220, Courier: -230, Helvetica: -200 } as const;

export function family(name: string) {
  return name.startsWith('Times') ? 'Times' : name.startsWith('Courier') ? 'Courier' : 'Helvetica';
}

function codePointsOf(text: string) {
  return Array.from(text, (char) => char.codePointAt(0) ?? 0);
}

function standard(metrics: Metrics): Font {
  const names = metrics.glyphNames.split(' ');
  const widths = new Map(names.map((name, index) => [name, metrics.glyphWidths[index] ?? 0]));
  const kerning = new Map<string, number>();
  for (let index = 0; index < metrics.kernPairs.length; index += 2) {
    const amount = metrics.kernPairs[index] as number;
    let pair = 0;
    for (const delta of metrics.kernPairs[index + 1] as ReadonlyArray<number>) {
      pair += delta;
      kerning.set(
        `${names[Math.floor(pair / names.length)]}\0${names[pair % names.length]}`,
        amount,
      );
    }
  }
  const glyphName = (codePoint: number) => characters[outputCode(codePoint)] ?? '.notdef';
  const width = (name: string) => widths.get(name) || 0;
  const make = (code: number, advanceWidth: number): Glyph => ({
    id: code,
    codePoints: [code],
    advanceWidth,
  });
  return {
    ascent: 900,
    ascender: metrics.ascender,
    descent: descents[family(metrics.name)],
    lineGap: 0,
    unitsPerEm: 1000,
    hasGlyph: (codePoint) => glyphName(codePoint) !== '.notdef',
    code: outputCode,
    glyph: (codePoint) => make(codePoint, 400),
    layout: (text) => {
      const codes = codePointsOf(text).map(outputCode);
      const glyphNames = codes.map((code) => characters[code] ?? '.notdef');
      const advances = glyphNames.map((name, index) => {
        const next = glyphNames[index + 1];
        return {
          width: width(name),
          kerned: width(name) + (next === undefined ? 0 : kerning.get(`${name}\0${next}`) || 0),
        };
      });
      for (let index = 0; index < text.length; index += 1) {
        const advance = advances[index];
        if (text.charCodeAt(index) === 0xad && advance !== undefined) {
          advances[index] = { ...advance, width: 0 };
        }
      }
      return {
        glyphs: codes.map((code, index) => make(code, advances[index]?.width ?? 0)),
        positions: advances.map(({ width: advanceWidth, kerned }) => ({
          xAdvance: kerned,
          yAdvance: 0,
          xOffset: 0,
          yOffset: 0,
          advanceWidth,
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

const metrics = {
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

export type StandardFontName = keyof typeof metrics;

const built = new Map<StandardFontName, Font>();

export function standardFont(name: StandardFontName): Font {
  let font = built.get(name);
  if (font === undefined) {
    font = standard(metrics[name]);
    built.set(name, font);
  }
  return font;
}

export const helvetica: Font = standardFont('Helvetica');

// Ported from pdfkit's standard fonts (lib/font/afm.js, lib/font/standard.js), MIT License,
// Copyright (c) 2014 Devon Govett, and react-pdf's standard font and font store
// (packages/font/src: standard-font.ts, font-family.ts, index.ts), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import { metrics as courier } from './fonts/Courier.ts';
import { metrics as courierBold } from './fonts/CourierBold.ts';
import { metrics as courierBoldOblique } from './fonts/CourierBoldOblique.ts';
import { metrics as courierOblique } from './fonts/CourierOblique.ts';
import { metrics as helveticaRegular } from './fonts/Helvetica.ts';
import { metrics as helveticaBold } from './fonts/HelveticaBold.ts';
import { metrics as helveticaBoldOblique } from './fonts/HelveticaBoldOblique.ts';
import { metrics as helveticaOblique } from './fonts/HelveticaOblique.ts';
import { metrics as timesBold } from './fonts/TimesBold.ts';
import { metrics as timesBoldItalic } from './fonts/TimesBoldItalic.ts';
import { metrics as timesItalic } from './fonts/TimesItalic.ts';
import { metrics as timesRoman } from './fonts/TimesRoman.ts';
import type { PdfRef } from './object.ts';
import type { IndirectObject } from './writer.ts';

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

const winAnsi: Readonly<Record<number, number>> = {
  402: 131,
  8211: 150,
  8212: 151,
  8216: 145,
  8217: 146,
  8218: 130,
  8220: 147,
  8221: 148,
  8222: 132,
  8224: 134,
  8225: 135,
  8226: 149,
  8230: 133,
  8364: 128,
  8240: 137,
  8249: 139,
  8250: 155,
  710: 136,
  8482: 153,
  338: 140,
  339: 156,
  732: 152,
  352: 138,
  353: 154,
  376: 159,
  381: 142,
  382: 158,
  8208: 45,
  8209: 45,
  8192: 32,
  8193: 32,
  8194: 32,
  8195: 32,
  8196: 32,
  8197: 32,
  8198: 32,
  8200: 32,
  8201: 32,
  8202: 32,
  8287: 32,
  12288: 32,
  8199: 160,
  8239: 160,
  8722: 150,
};

function outputCode(codePoint: number) {
  return winAnsi[codePoint] || codePoint;
}

const characters: ReadonlyArray<string> = [
  ...Array.from({ length: 32 }, () => '.notdef'),
  ...(
    'space exclam quotedbl numbersign dollar percent ampersand quotesingle parenleft parenright ' +
    'asterisk plus comma hyphen period slash zero one two three four five six seven eight nine ' +
    'colon semicolon less equal greater question at A B C D E F G H I J K L M N O P Q R S T U V W X ' +
    'Y Z bracketleft backslash bracketright asciicircum underscore grave a b c d e f g h i j k l m ' +
    'n o p q r s t u v w x y z braceleft bar braceright asciitilde .notdef Euro .notdef ' +
    'quotesinglbase florin quotedblbase ellipsis dagger daggerdbl circumflex perthousand Scaron ' +
    'guilsinglleft OE .notdef Zcaron .notdef .notdef quoteleft quoteright quotedblleft ' +
    'quotedblright bullet endash emdash tilde trademark scaron guilsinglright oe .notdef zcaron ' +
    'ydieresis space exclamdown cent sterling currency yen brokenbar section dieresis copyright ' +
    'ordfeminine guillemotleft logicalnot hyphen registered macron degree plusminus twosuperior ' +
    'threesuperior acute mu paragraph periodcentered cedilla onesuperior ordmasculine ' +
    'guillemotright onequarter onehalf threequarters questiondown Agrave Aacute Acircumflex Atilde ' +
    'Adieresis Aring AE Ccedilla Egrave Eacute Ecircumflex Edieresis Igrave Iacute Icircumflex ' +
    'Idieresis Eth Ntilde Ograve Oacute Ocircumflex Otilde Odieresis multiply Oslash Ugrave Uacute ' +
    'Ucircumflex Udieresis Yacute Thorn germandbls agrave aacute acircumflex atilde adieresis aring ' +
    'ae ccedilla egrave eacute ecircumflex edieresis igrave iacute icircumflex idieresis eth ntilde ' +
    'ograve oacute ocircumflex otilde odieresis divide oslash ugrave uacute ucircumflex udieresis ' +
    'yacute thorn ydieresis'
  ).split(' '),
];

const descents = { Times: -220, Courier: -230, Helvetica: -200 } as const;

function family(name: string) {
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

export interface Face {
  readonly font: () => Font;
  readonly style: 'normal' | 'italic';
  readonly weight: number;
}

function variants(
  regular: StandardFontName,
  bold: StandardFontName,
  italic: StandardFontName,
  boldItalic: StandardFontName,
): ReadonlyArray<Face> {
  return [
    { font: () => standardFont(regular), style: 'normal', weight: 400 },
    { font: () => standardFont(bold), style: 'normal', weight: 700 },
    { font: () => standardFont(italic), style: 'italic', weight: 400 },
    { font: () => standardFont(boldItalic), style: 'italic', weight: 700 },
  ];
}

function single(name: StandardFontName): ReadonlyArray<Face> {
  return [{ font: () => standardFont(name), style: 'normal', weight: 400 }];
}

const standardFamilies: Readonly<Record<string, ReadonlyArray<Face>>> = {
  Helvetica: variants('Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique'),
  Courier: variants('Courier', 'Courier-Bold', 'Courier-Oblique', 'Courier-BoldOblique'),
  'Times-Roman': variants('Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic'),
  'Helvetica-Bold': single('Helvetica-Bold'),
  'Helvetica-Oblique': single('Helvetica-Oblique'),
  'Helvetica-BoldOblique': single('Helvetica-BoldOblique'),
  'Courier-Bold': single('Courier-Bold'),
  'Courier-Oblique': single('Courier-Oblique'),
  'Courier-BoldOblique': single('Courier-BoldOblique'),
  'Times-Bold': single('Times-Bold'),
  'Times-Italic': single('Times-Italic'),
  'Times-BoldItalic': single('Times-BoldItalic'),
};

function byWeight(a: Face, b: Face) {
  return a.weight - b.weight;
}

export type ResolveFont = (
  family: string,
  weight: number | undefined,
  style: string | undefined,
) => Font;

export function fontResolver(registered: ReadonlyMap<string, ReadonlyArray<Face>>): ResolveFont {
  return (family, weight, style) => {
    const faces =
      registered.get(family) ??
      (Object.hasOwn(standardFamilies, family) ? standardFamilies[family] : undefined);
    if (faces === undefined) {
      const known = new Set([...registered.keys(), ...Object.keys(standardFamilies)]);
      throw new Error(
        `Unknown font family: ${family}. Load it with PdfAssets.layerFonts, or use one of ${[...known].join(', ')}`,
      );
    }
    const target = weight ?? 400;
    const styled = faces.filter((face) => face.style === (style ?? 'normal'));
    const exact = styled.find((face) => face.weight === target);
    if (exact !== undefined) {
      return exact.font();
    }
    const lighter = styled.filter((face) => face.weight < target).toSorted(byWeight);
    const heavier = styled.filter((face) => face.weight > target).toSorted(byWeight);
    const found =
      target < 400
        ? (lighter.at(-1) ?? heavier[0])
        : target > 500
          ? (heavier[0] ?? lighter.at(-1))
          : (heavier.find((face) => face.weight <= 500) ?? lighter.at(-1) ?? heavier[0]);
    if (found === undefined) {
      throw new Error(
        `Could not resolve font for ${family}, fontWeight ${weight}, fontStyle ${style}`,
      );
    }
    return found.font();
  };
}

export const helvetica: Font = standardFont('Helvetica');

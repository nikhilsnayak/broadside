// Ported from pdfkit's standard fonts (lib/font/afm.js, lib/font/standard.js), MIT License,
// Copyright (c) 2014 Devon Govett, and react-pdf's standard font and font store
// (packages/font/src: standard-font.ts, font-family.ts, index.ts), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import type { Font } from './font.ts';
import { type StandardFontName, standardFont } from './standardFont.ts';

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

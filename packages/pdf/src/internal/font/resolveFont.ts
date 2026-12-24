// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/font/src/font-family.ts, packages/font/src/index.ts

import type { Font } from './font.ts';
import { type StandardFontName, standardFont } from './standardFont.ts';

export interface Face {
  readonly font: () => Font;
  readonly style: 'normal' | 'italic';
  readonly weight: number;
}

function regular(name: StandardFontName): Face {
  return { font: () => standardFont(name), style: 'normal', weight: 400 };
}

function bold(name: StandardFontName): Face {
  return { ...regular(name), weight: 700 };
}

function italic(name: StandardFontName): Face {
  return { ...regular(name), style: 'italic' };
}

function boldItalic(name: StandardFontName): Face {
  return { ...bold(name), style: 'italic' };
}

const standardFamilies: ReadonlyMap<string, ReadonlyArray<Face>> = new Map([
  [
    'Helvetica',
    [
      regular('Helvetica'),
      bold('Helvetica-Bold'),
      italic('Helvetica-Oblique'),
      boldItalic('Helvetica-BoldOblique'),
    ],
  ],
  [
    'Courier',
    [
      regular('Courier'),
      bold('Courier-Bold'),
      italic('Courier-Oblique'),
      boldItalic('Courier-BoldOblique'),
    ],
  ],
  [
    'Times-Roman',
    [
      regular('Times-Roman'),
      bold('Times-Bold'),
      italic('Times-Italic'),
      boldItalic('Times-BoldItalic'),
    ],
  ],
  ['Helvetica-Bold', [regular('Helvetica-Bold')]],
  ['Helvetica-Oblique', [regular('Helvetica-Oblique')]],
  ['Helvetica-BoldOblique', [regular('Helvetica-BoldOblique')]],
  ['Courier-Bold', [regular('Courier-Bold')]],
  ['Courier-Oblique', [regular('Courier-Oblique')]],
  ['Courier-BoldOblique', [regular('Courier-BoldOblique')]],
  ['Times-Bold', [regular('Times-Bold')]],
  ['Times-Italic', [regular('Times-Italic')]],
  ['Times-BoldItalic', [regular('Times-BoldItalic')]],
]);

function byWeight(a: Face, b: Face) {
  return a.weight - b.weight;
}

function closestByWeight(faces: ReadonlyArray<Face>, target: number): Face | undefined {
  const lighter = faces
    .filter(({ weight }) => weight < target)
    .toSorted(byWeight)
    .at(-1);
  const heavier = faces
    .filter(({ weight }) => weight > target)
    .toSorted(byWeight)
    .at(0);
  if (target < 400) {
    return lighter ?? heavier;
  }
  if (target > 500) {
    return heavier ?? lighter;
  }
  return heavier !== undefined && heavier.weight <= 500 ? heavier : (lighter ?? heavier);
}

export type ResolveFont = (
  family: string,
  weight: number | undefined,
  style: string | undefined,
) => Font;

export function fontResolver(registered: ReadonlyMap<string, ReadonlyArray<Face>>): ResolveFont {
  return (family, weight, style) => {
    const faces = registered.get(family) ?? standardFamilies.get(family);
    if (faces === undefined) {
      const known = new Set([...registered.keys(), ...standardFamilies.keys()]);
      throw new Error(
        `Unknown font family: ${family}. Load it with PdfAssets.layerFonts, or use one of ${[...known].join(', ')}`,
      );
    }
    const target = weight ?? 400;
    const styled = faces.filter((face) => face.style === (style ?? 'normal'));
    const face =
      styled.find((candidate) => candidate.weight === target) ?? closestByWeight(styled, target);
    if (face === undefined) {
      throw new Error(
        `Could not resolve font for ${family}, fontWeight ${weight}, fontStyle ${style}`,
      );
    }
    return face.font();
  };
}

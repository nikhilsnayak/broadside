// Ported from react-pdf's render (packages/render/src: primitives/renderNode,
// primitives/renderPage, primitives/renderBackground, primitives/renderBorders,
// primitives/renderText, primitives/renderGlyphs, operations/clipNode, operations/transform,
// operations/encodeGlyphs, operations/setLink, operations/setDestination, utils/resolveHitSlop,
// primitives/renderDebug), MIT License, Copyright (c) 2017-present
// Diego Muracciole, and pdfkit's vector, color, font and text operators
// annotations and image placement (lib/mixins/vector.js, lib/mixins/color.js,
// lib/mixins/fonts.js, lib/mixins/text.js, lib/mixins/annotations.js, lib/mixins/images.js,
// lib/document.js), MIT
// License, Copyright (c) 2014 Devon Govett.

import type { WriteImage, ImageName, PageObject, Destination } from '../file/documentModel.ts';
import { formatNumber } from '../file/pdfSyntax.ts';
import type { FontProgram, Font } from '../font/font.ts';
import type { Color } from '../style/color.ts';

export function points(...values: ReadonlyArray<number>) {
  return values.map(formatNumber).join(' ');
}

interface NamedFont {
  readonly name: string;
  readonly order: number;
  readonly program: FontProgram;
}

export interface Shared {
  readonly opacities: Map<string, string>;
  readonly fonts: Map<Font, NamedFont>;
  readonly images: Map<WriteImage, ImageName>;
  embedded: number;
  current: Font;
}

export type Matrix = readonly [number, number, number, number, number, number];

const identity: Matrix = [1, 0, 0, 1, 0, 0];

function multiply([m0, m1, m2, m3, m4, m5]: Matrix, [a, b, c, d, e, f]: Matrix): Matrix {
  return [
    m0 * a + m2 * b,
    m1 * a + m3 * b,
    m0 * c + m2 * d,
    m1 * c + m3 * d,
    m0 * e + m2 * f + m4,
    m1 * e + m3 * f + m5,
  ];
}

export function namedFont(font: Font, order: number): NamedFont {
  const name = `F${order}`;
  return { name, order, program: font.program(name) };
}

export function canvas(shared: Shared, pageHeight: number) {
  const { opacities, fonts } = shared;
  const content: Array<string> = [];
  const objects: Array<PageObject> = [];
  const destinations: Array<Destination> = [];
  const used = new Set<string>();
  let ctm: Matrix = [1, 0, 0, -1, 0, pageHeight];
  const stack: Array<Matrix> = [];

  const opacity = (fill: number | undefined, stroke: number | undefined) => {
    const ca = fill === undefined ? undefined : Math.max(0, Math.min(1, fill));
    const CA = stroke === undefined ? undefined : Math.max(0, Math.min(1, stroke));
    const key = `${ca}_${CA}`;
    let name = opacities.get(key);
    if (name === undefined) {
      name = `Gs${opacities.size + 1}`;
      opacities.set(key, name);
    }
    if (!used.has(name)) {
      used.add(name);
      objects.push({ category: 'ExtGState', name, value: { Type: 'ExtGState', ca, CA } });
    }
    content.push(`/${name} gs`);
  };

  const color = ({ rgb }: Color, stroke: boolean) => {
    content.push(
      `/DeviceRGB ${stroke ? 'CS' : 'cs'}`,
      `${rgb.map((channel) => channel / 255).join(' ')} ${stroke ? 'SCN' : 'scn'}`,
    );
  };

  const transform = (...matrix: Matrix) => {
    const [a, b, c, d, e, f] = matrix;
    if (!(a === 1 && b === 0 && c === 0 && d === 1 && e === 0 && f === 0)) {
      ctm = multiply(ctm, matrix);
      content.push(`${points(...matrix)} cm`);
    }
  };

  const rectOf = (x: number, y: number, w: number, h: number) => {
    const [m0, m1, m2, m3, m4, m5] = ctm;
    const ox = m0 * x + m2 * y + m4;
    const oy = m1 * x + m3 * y + m5;
    const wx = m0 * w;
    const wy = m1 * w;
    const hx = m2 * h;
    const hy = m3 * h;
    return [
      ox + Math.min(wx, 0) + Math.min(hx, 0),
      oy + Math.min(wy, 0) + Math.min(hy, 0),
      ox + Math.max(wx, 0) + Math.max(hx, 0),
      oy + Math.max(wy, 0) + Math.max(hy, 0),
    ] as const;
  };

  return {
    content,
    objects,
    destinations,
    pageHeight,
    link: (x: number, y: number, width: number, height: number, target: string) => {
      const name = /^#.+/u.test(target) ? target.slice(1) : undefined;
      objects.push({
        category: 'Annotation',
        rect: rectOf(x, y, width, height),
        action: name === undefined ? { S: 'URI', URI: target } : { S: 'GoTo', D: name },
      });
    },
    embed: (write: WriteImage): ImageName => {
      const known = shared.images.get(write);
      if (known !== undefined) {
        return known;
      }
      const name = `I${++shared.embedded}` as ImageName;
      shared.images.set(write, name);
      objects.push({ category: 'EmbedImage', name, write });
      return name;
    },
    useImage: (name: ImageName) => {
      objects.push({ category: 'UseImage', name });
      content.push(`/${name} Do`);
    },
    destination: (name: string, left: number, top: number) =>
      destinations.push({ name, left, top: pageHeight - top }),
    raw: (line: string) => content.push(line),
    currentFont: () => shared.current,
    font: (font: Font) => {
      shared.current = font;
      const named = fonts.get(font) ?? namedFont(font, fonts.size + 1);
      fonts.set(font, named);
      if (!used.has(named.name)) {
        used.add(named.name);
        objects.push({ category: 'Font', ...named });
      }
      return named;
    },
    save: () => {
      stack.push(ctm);
      content.push('q');
    },
    restore: () => {
      ctm = stack.pop() ?? identity;
      content.push('Q');
    },
    transform,
    translate: (x: number, y: number) => {
      transform(1, 0, 0, 1, x, y);
    },
    moveTo: (x: number, y: number) => content.push(`${points(x, y)} m`),
    lineTo: (x: number, y: number) => content.push(`${points(x, y)} l`),
    bezierCurveTo: (a: number, b: number, c: number, d: number, x: number, y: number) =>
      content.push(`${points(a, b, c, d, x, y)} c`),
    rect: (x: number, y: number, width: number, height: number) =>
      content.push(`${points(x, y, width, height)} re`),
    closePath: () => content.push('h'),
    clip: () => content.push('W n'),
    fill: () => content.push('f'),
    stroke: () => content.push('S'),
    lineWidth: (width: number) => content.push(`${points(width)} w`),
    dash: (length: number, space: number) => {
      if (!(Number.isFinite(length) && length > 0 && Number.isFinite(space) && space > 0)) {
        throw new Error(`dash(${length}) invalid, lengths must be numeric and greater than zero`);
      }
      content.push(`[${points(length, space)}] 0 d`);
    },
    undash: () => content.push('[] 0 d'),
    fillColor: (value: Color) => {
      color(value, false);
    },
    strokeColor: (value: Color) => {
      color(value, true);
    },
    opacity: (value: number) => {
      opacity(value, value);
    },
    fillOpacity: (value: number) => {
      opacity(value, undefined);
    },
    strokeOpacity: (value: number) => {
      opacity(undefined, value);
    },
  };
}

export type Canvas = ReturnType<typeof canvas>;

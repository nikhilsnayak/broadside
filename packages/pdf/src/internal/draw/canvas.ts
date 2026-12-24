// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/operations/setLink.ts,
//   packages/render/src/primitives/renderText.ts
// - pdfkit: lib/document.js, lib/mixins/annotations.js, lib/mixins/color.js, lib/mixins/fonts.js,
//   lib/mixins/images.js, lib/mixins/vector.js

import type {
  Destination,
  ImageName,
  PageObject,
  Resource,
  WriteImage,
} from '../file/documentModel.ts';
import { formatNumbers } from '../file/pdfSyntax.ts';
import type { Font, FontProgram } from '../font/font.ts';
import { helvetica } from '../font/standardFont.ts';
import type { Color } from '../style/color.ts';
import type { Rect } from '../text/attributedString.ts';
import { identity, isIdentity, type Matrix, multiply, transformedBounds } from './matrix.ts';

interface NamedFont {
  readonly name: string;
  readonly order: number;
  readonly program: FontProgram;
}

interface SharedResources {
  readonly graphicsStates: Map<string, string>;
  readonly fonts: Map<Font, NamedFont>;
  readonly images: Map<WriteImage, ImageName>;
  currentFont: Font;
}

function nameFont(font: Font, order: number): NamedFont {
  const name = `F${order}`;
  return { name, order, program: font.program(name) };
}

export function makeSharedResources(): SharedResources {
  return {
    graphicsStates: new Map(),
    fonts: new Map([[helvetica, nameFont(helvetica, 1)]]),
    images: new Map(),
    currentFont: helvetica,
  };
}

function clampOpacity(value: number) {
  return Math.max(0, Math.min(1, value));
}

function colorChannels({ rgb }: Color) {
  return rgb.map((channel) => channel / 255).join(' ');
}

export function makeCanvas(shared: SharedResources, pageHeight: number) {
  const content: Array<string> = [];
  const objects: Array<PageObject> = [];
  const destinations: Array<Destination> = [];
  const usedNames = new Set<string>();
  const savedMatrices: Array<Matrix> = [];
  let currentMatrix: Matrix = [1, 0, 0, -1, 0, pageHeight];

  const write = (operator: string) => {
    content.push(operator);
  };

  const useResource = (resource: Resource) => {
    if (!usedNames.has(resource.name)) {
      usedNames.add(resource.name);
      objects.push(resource);
    }
  };

  const setOpacity = (opacity: { readonly ca?: number; readonly CA?: number }) => {
    const { graphicsStates } = shared;
    const key = `${opacity.ca}_${opacity.CA}`;
    const name = graphicsStates.get(key) ?? `Gs${graphicsStates.size + 1}`;
    graphicsStates.set(key, name);
    useResource({ category: 'ExtGState', name, value: { Type: 'ExtGState', ...opacity } });
    write(`/${name} gs`);
  };

  const transform = (matrix: Matrix) => {
    if (!isIdentity(matrix)) {
      currentMatrix = multiply(currentMatrix, matrix);
      write(`${formatNumbers(...matrix)} cm`);
    }
  };

  return {
    content,
    objects,
    destinations,
    pageHeight,
    write,

    link: (rect: Rect, target: string) => {
      objects.push({
        category: 'Annotation',
        rect: transformedBounds(currentMatrix, rect),
        action: /^#.+/u.test(target)
          ? { S: 'GoTo', D: target.slice(1) }
          : { S: 'URI', URI: target },
      });
    },
    destination: (name: string, left: number, top: number) => {
      destinations.push({ name, left, top: pageHeight - top });
    },

    embedImage: (writeImage: WriteImage): ImageName => {
      const known = shared.images.get(writeImage);
      if (known !== undefined) {
        return known;
      }
      const name = `I${shared.images.size + 1}` as ImageName;
      shared.images.set(writeImage, name);
      objects.push({ category: 'EmbedImage', name, write: writeImage });
      return name;
    },
    useImage: (name: ImageName) => {
      objects.push({ category: 'UseImage', name });
      write(`/${name} Do`);
    },

    currentFont: () => shared.currentFont,
    useFont: (font: Font) => {
      const named = shared.fonts.get(font) ?? nameFont(font, shared.fonts.size + 1);
      shared.fonts.set(font, named);
      shared.currentFont = font;
      useResource({ category: 'Font', ...named });
      return named;
    },

    save: () => {
      savedMatrices.push(currentMatrix);
      write('q');
    },
    restore: () => {
      currentMatrix = savedMatrices.pop() ?? identity;
      write('Q');
    },
    transform,
    translate: (x: number, y: number) => {
      transform([1, 0, 0, 1, x, y]);
    },

    moveTo: (x: number, y: number) => {
      write(`${formatNumbers(x, y)} m`);
    },
    lineTo: (x: number, y: number) => {
      write(`${formatNumbers(x, y)} l`);
    },
    // oxlint-disable-next-line max-params -- A curve is six numbers, as in the canvas API
    bezierCurveTo: (x1: number, y1: number, x2: number, y2: number, x: number, y: number) => {
      write(`${formatNumbers(x1, y1, x2, y2, x, y)} c`);
    },
    rect: ({ x, y, width, height }: Rect) => {
      write(`${formatNumbers(x, y, width, height)} re`);
    },
    closePath: () => {
      write('h');
    },
    clip: () => {
      write('W n');
    },
    fill: () => {
      write('f');
    },
    stroke: () => {
      write('S');
    },

    lineWidth: (width: number) => {
      write(`${formatNumbers(width)} w`);
    },
    dash: (length: number, space: number) => {
      if (!(Number.isFinite(length) && length > 0 && Number.isFinite(space) && space > 0)) {
        throw new Error(`dash(${length}) invalid, lengths must be numeric and greater than zero`);
      }
      write(`[${formatNumbers(length, space)}] 0 d`);
    },
    undash: () => {
      write('[] 0 d');
    },

    fillColor: (color: Color) => {
      write('/DeviceRGB cs');
      write(`${colorChannels(color)} scn`);
    },
    strokeColor: (color: Color) => {
      write('/DeviceRGB CS');
      write(`${colorChannels(color)} SCN`);
    },
    opacity: (value: number) => {
      const opacity = clampOpacity(value);
      setOpacity({ ca: opacity, CA: opacity });
    },
    fillOpacity: (value: number) => {
      setOpacity({ ca: clampOpacity(value) });
    },
    strokeOpacity: (value: number) => {
      setOpacity({ CA: clampOpacity(value) });
    },
  };
}

export type Canvas = ReturnType<typeof makeCanvas>;

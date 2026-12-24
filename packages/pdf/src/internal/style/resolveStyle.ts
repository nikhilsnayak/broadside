// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units,
// utils/offsetKeyword, utils/castFloat) and its `parseFloat` and `matchPercent` helpers
// (packages/fns), MIT License, Copyright (c) 2017-present Diego Muracciole.

import type { Style } from '../../Pdf.ts';
import { border } from './borderShorthands.ts';
import { boxSides, axis, single, flex, gap } from './boxShorthands.ts';
import { colorOf } from './color.ts';
import {
  lengthKeys,
  colorKeys,
  numberKeys,
  type MutableStyle,
  type ResolvedStyle,
} from './resolvedStyle.ts';
import { shapeOutside } from './shapes.ts';
import { fontWeight, lineHeight, letterSpacing } from './textProperties.ts';
import { transform, transformOrigin, origin, objectPosition, objectOffset } from './transforms.ts';
import { type Container, toPoints, toNumber } from './units.ts';

const lengths: ReadonlySet<string> = new Set(lengthKeys);
const colors: ReadonlySet<string> = new Set(colorKeys);
const numbers: ReadonlySet<string> = new Set(numberKeys);

function expand(
  container: Container,
  style: Style,
  key: string,
  value: string | number,
): MutableStyle {
  switch (key) {
    case 'fontWeight':
      return { fontWeight: fontWeight(value) };
    case 'lineHeight':
      return { lineHeight: lineHeight(container, value, style) };
    case 'letterSpacing':
      return { letterSpacing: letterSpacing(container, value, style) };
    case 'margin':
    case 'padding':
      return boxSides(container, key, value);
    case 'marginHorizontal':
      return axis(container, 'margin', value, ['Right', 'Left']);
    case 'paddingHorizontal':
      return axis(container, 'padding', value, ['Right', 'Left']);
    case 'marginVertical':
      return axis(container, 'margin', value, ['Top', 'Bottom']);
    case 'paddingVertical':
      return axis(container, 'padding', value, ['Top', 'Bottom']);
    case 'marginTop':
    case 'marginRight':
    case 'marginBottom':
    case 'marginLeft':
    case 'paddingTop':
    case 'paddingRight':
    case 'paddingBottom':
    case 'paddingLeft':
      return single(container, key, value);
    case 'flex':
      return flex(container, value);
    case 'gap':
      return gap(container, value);
    case 'border':
    case 'borderTop':
    case 'borderRight':
    case 'borderBottom':
    case 'borderLeft':
    case 'borderColor':
    case 'borderStyle':
    case 'borderWidth':
    case 'borderRadius':
      return border(container, key, value);
    case 'transform':
      return transform(`${value}`);
    case 'transformOrigin':
      return transformOrigin(container, value);
    case 'shapeOutside': {
      const shape = shapeOutside(container, `${value}`);
      return shape === undefined ? {} : { shapeOutside: shape };
    }
    case 'transformOriginX':
    case 'transformOriginY':
      return { [key]: origin(container, value) };
    case 'objectPosition':
      return objectPosition(container, value);
    case 'objectPositionX':
    case 'objectPositionY':
      return { [key]: objectOffset(container, value) };
    default:
      if (lengths.has(key)) {
        return { [key]: toPoints(container, value) };
      }
      if (numbers.has(key)) {
        return { [key]: toNumber(value) };
      }
      if (colors.has(key)) {
        return { [key]: colorOf(`${value}`) };
      }
      return { [key]: value };
  }
}

export function resolveStyle(container: Container, style: Style | undefined): ResolvedStyle {
  const out: MutableStyle = {};
  for (const [key, value] of Object.entries(style ?? {})) {
    if (value !== undefined && value !== null) {
      Object.assign(out, expand(container, style ?? {}, key, value as string | number));
    }
  }
  if (out.float === 'left' || out.float === 'right') {
    out.position = 'absolute';
  }
  return out;
}

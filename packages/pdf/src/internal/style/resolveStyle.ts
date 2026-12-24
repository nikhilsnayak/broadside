// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveStyles.ts, packages/stylesheet/src/resolve

import type { Style } from '../../Pdf.ts';
import { border } from './borderShorthands.ts';
import { colorOf } from './color.ts';
import { flex, gap } from './flexShorthands.ts';
import { objectPosition, offset, transformOrigin } from './offsets.ts';
import {
  colorKeys,
  lengthKeys,
  numberKeys,
  type MutableStyle,
  type ResolvedStyle,
} from './resolvedStyle.ts';
import { parseShapeOutside } from './shapeOutside.ts';
import { isSpacingKey, spacing } from './spacing.ts';
import { fontSizeOf, fontWeight, letterSpacing, lineHeight } from './textProperties.ts';
import { parseTransform } from './transforms.ts';
import { toNumber, toPoints, type Container } from './units.ts';

const lengths: ReadonlySet<string> = new Set(lengthKeys);
const numbers: ReadonlySet<string> = new Set(numberKeys);
const colors: ReadonlySet<string> = new Set(colorKeys);

interface StyleContext {
  readonly container: Container;
  readonly fontSize: number;
}

export function resolveStyle(container: Container, style: Style | undefined): ResolvedStyle {
  const context = { container, fontSize: fontSizeOf(container, style?.fontSize) };
  const resolved: MutableStyle = {};
  for (const [key, value] of Object.entries(style ?? {})) {
    if (value !== undefined && value !== null) {
      Object.assign(resolved, resolveProperty(key, value as string | number, context));
    }
  }
  if (resolved.float === 'left' || resolved.float === 'right') {
    resolved.position = 'absolute';
  }
  return resolved;
}

function resolveProperty(key: string, value: string | number, context: StyleContext): MutableStyle {
  const { container } = context;
  if (isSpacingKey(key)) {
    return spacing(container, key, value);
  }
  switch (key) {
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
    case 'flex':
      return flex(container, value);
    case 'gap':
      return gap(container, value);
    case 'objectPosition':
      return objectPosition(container, value);
    case 'transformOrigin':
      return transformOrigin(container, value);
    case 'shapeOutside': {
      const shape = parseShapeOutside(container, `${value}`);
      return shape === undefined ? {} : { shapeOutside: shape };
    }
    default:
      return { [key]: resolveValue(key, value, context) };
  }
}

function resolveValue(key: string, value: string | number, { container, fontSize }: StyleContext) {
  switch (key) {
    case 'fontWeight':
      return fontWeight(value);
    case 'lineHeight':
      return lineHeight(container, value, fontSize);
    case 'letterSpacing':
      return letterSpacing(container, value, fontSize);
    case 'transform':
      return parseTransform(`${value}`);
    case 'transformOriginX':
    case 'transformOriginY':
    case 'objectPositionX':
    case 'objectPositionY':
      return offset(container, value);
    default:
  }
  if (lengths.has(key)) {
    return toPoints(container, value);
  }
  if (numbers.has(key)) {
    return toNumber(value);
  }
  if (colors.has(key)) {
    return colorOf(`${value}`);
  }
  return value;
}

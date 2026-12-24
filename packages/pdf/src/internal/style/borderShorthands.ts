// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/stylesheet/src/resolve/borders.ts

import { colorOf } from './color.ts';
import type { MutableStyle } from './resolvedStyle.ts';
import { percent, toPoints, type Container } from './units.ts';

const sides = ['borderTop', 'borderRight', 'borderBottom', 'borderLeft'] as const;

const cornerRadii = [
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomRightRadius',
  'borderBottomLeftRadius',
] as const;

type Side = (typeof sides)[number];

type BorderShorthand =
  | 'border'
  | Side
  | 'borderColor'
  | 'borderStyle'
  | 'borderWidth'
  | 'borderRadius';

const widthStyleColor =
  /^(?<width>-?\d+(?:\.\d+)?(?:in|mm|cm|pt|vw|vh|px|rem)?)\s+(?<style>\S+)\s+(?<color>.+)$/u;

export function border(
  container: Container,
  key: BorderShorthand,
  value: string | number,
): MutableStyle {
  const parts = widthStyleColor.exec(`${value}`)?.groups;
  if (parts === undefined) {
    return borderPart(container, key, value);
  }
  const { width, style = '', color = '' } = parts;
  const targets = isSide(key) ? [key] : sides;
  return Object.fromEntries<unknown>(
    targets.flatMap((side) => [
      [`${side}Color`, colorOf(color)],
      [`${side}Style`, style],
      [`${side}Width`, toPoints(container, width)],
    ]),
  );
}

function isSide(key: BorderShorthand): key is Side {
  return sides.some((side) => side === key);
}

function borderPart(
  container: Container,
  key: BorderShorthand,
  value: string | number,
): MutableStyle {
  switch (key) {
    case 'borderColor':
      return onEverySide('Color', colorOf(`${value}`));
    case 'borderStyle':
      return onEverySide('Style', value);
    case 'borderWidth': {
      const width = toPoints(container, value);
      if (typeof width !== 'number') {
        throw new Error(`Invalid border width: ${width}`);
      }
      return onEverySide('Width', width);
    }
    case 'borderRadius': {
      const radius = toPoints(container, value);
      if (typeof radius !== 'number' && percent(radius) === undefined) {
        throw new Error(`Invalid border radius: ${radius}`);
      }
      return Object.fromEntries(cornerRadii.map((corner) => [corner, radius]));
    }
    default:
      return { [key]: value };
  }
}

function onEverySide(property: 'Color' | 'Style' | 'Width', value: unknown): MutableStyle {
  return Object.fromEntries(sides.map((side) => [`${side}${property}`, value]));
}

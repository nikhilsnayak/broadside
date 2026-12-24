// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units,
// utils/offsetKeyword, utils/castFloat) and its `parseFloat` and `matchPercent` helpers
// (packages/fns), MIT License, Copyright (c) 2017-present Diego Muracciole.

import { colorOf } from './color.ts';
import type { MutableStyle } from './resolvedStyle.ts';
import { type Container, toPoints, percent } from './units.ts';

const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;
const corners = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'] as const;

const shorthandPattern =
  /^(?<width>-?\d+(?:\.\d+)?(?:in|mm|cm|pt|vw|vh|px|rem)?)\s+(?<style>\S+)\s+(?<color>.+)$/u;

export function border(container: Container, key: string, value: string | number): MutableStyle {
  const match = shorthandPattern.exec(`${value}`);
  if (match === null) {
    if (key.endsWith('Color')) {
      return each(sides, (side) => `border${side}Color`, colorOf(`${value}`));
    }
    if (key.endsWith('Style')) {
      return each(sides, (side) => `border${side}Style`, value);
    }
    if (key.endsWith('Width')) {
      const width = toPoints(container, value);
      if (typeof width !== 'number') {
        throw new Error(`Invalid border width: ${width}`);
      }
      return each(sides, (side) => `border${side}Width`, width);
    }
    if (key.endsWith('Radius')) {
      const radius = toPoints(container, value);
      if (typeof radius !== 'number' && percent(radius) === undefined) {
        throw new Error(`Invalid border radius: ${radius}`);
      }
      return each(corners, (corner) => `border${corner}Radius`, radius);
    }
    return { [key]: value };
  }
  const { width = '', style = '', color: text = '' } = match.groups ?? {};
  const parsed = colorOf(text);
  const points = toPoints(container, width);
  if (/(?:Top|Right|Bottom|Left)$/u.test(key)) {
    return { [`${key}Color`]: parsed, [`${key}Style`]: style, [`${key}Width`]: points };
  }
  return Object.assign(
    {},
    ...sides.map((side) => ({
      [`border${side}Color`]: parsed,
      [`border${side}Style`]: style,
      [`border${side}Width`]: points,
    })),
  ) as MutableStyle;
}

function each(
  names: ReadonlyArray<string>,
  key: (name: string) => string,
  value: unknown,
): MutableStyle {
  return Object.fromEntries(names.map((name) => [key(name), value]));
}

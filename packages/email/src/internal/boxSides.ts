// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-email: packages/react-email/src/components/button/utils/parse-padding.ts,
//   packages/react-email/src/components/text/utils/compute-margins.ts

import { type Declarations, declarationValue } from './declarations.ts';

export type Side = 'top' | 'right' | 'bottom' | 'left';

export type SideValues = ReadonlyMap<Side, string | undefined>;

export const clockwise: ReadonlyArray<Side> = ['top', 'right', 'bottom', 'left'];

function splitValue(value: string): ReadonlyArray<string> {
  const parts: Array<string> = [];
  let token = '';
  let depth = 0;
  for (const char of value) {
    if (char === '(') {
      depth++;
    } else if (char === ')' && depth > 0) {
      depth--;
    }
    if (char.trim() === '' && depth === 0) {
      if (token !== '') {
        parts.push(token);
        token = '';
      }
    } else {
      token += char;
    }
  }
  return token === '' ? parts : [...parts, token];
}

function sameOnEverySide(value: string | undefined): SideValues {
  return new Map([
    ['top', value],
    ['bottom', value],
    ['left', value],
    ['right', value],
  ]);
}

function shorthandSides(shorthand: string): SideValues {
  const [top, right, bottom, left, ...rest] = splitValue(shorthand);
  if (top === undefined || rest.length > 0) {
    return sameOnEverySide(undefined);
  }
  if (right === undefined) {
    return sameOnEverySide(top);
  }
  return new Map([
    ['top', top],
    ['right', right],
    ['bottom', bottom ?? top],
    ['left', left ?? right],
  ]);
}

export function resolveSides(
  box: 'margin' | 'padding',
  declarations: Declarations,
  defaults: SideValues,
): SideValues {
  let sides = new Map(defaults);
  for (const [property, declaration] of declarations) {
    const value = declarationValue(declaration);
    if (property === box) {
      sides = new Map(shorthandSides(value));
      continue;
    }
    const side = clockwise.find((name) => property === `${box}-${name}`);
    if (side !== undefined) {
      sides.set(side, value);
    }
  }
  return sides;
}

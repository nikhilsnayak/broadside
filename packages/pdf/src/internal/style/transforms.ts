// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/stylesheet/src/resolve/transform.ts

import type { Transform } from './resolvedStyle.ts';

export function parseTransform(value: string): ReadonlyArray<Transform> {
  const calls = value.trim().split(/\)[ ,]|\)/u);
  if (calls.length === 1) {
    return [];
  }
  return calls.filter((call) => call !== '').flatMap((call) => parseOperation(call) ?? []);
}

function parseOperation(call: string): Transform | undefined {
  const [name = '', list = ''] = call.split('(');
  const args = list.split(list.includes(',') ? ',' : ' ').map((arg) => arg.trim());
  const number = (index: number) => Number.parseFloat(args[index] ?? '');
  const degrees = (index: number) => parseDegrees(args[index] ?? '');

  switch (name.trim()) {
    case 'scale':
      return { operation: 'scale', value: [number(0), args.length > 1 ? number(1) : number(0)] };
    case 'scaleX':
      return { operation: 'scale', value: [number(0), 1] };
    case 'scaleY':
      return { operation: 'scale', value: [1, number(0)] };
    case 'rotate':
      return {
        operation: 'rotate',
        value: [degrees(0), args[1] ? number(1) : 0, args[2] ? number(2) : 0],
      };
    case 'translate':
      return { operation: 'translate', value: [number(0), args.length > 1 ? number(1) : 0] };
    case 'translateX':
      return { operation: 'translate', value: [number(0), 0] };
    case 'translateY':
      return { operation: 'translate', value: [0, number(0)] };
    case 'skew':
      return { operation: 'skew', value: [degrees(0), args.length > 1 ? degrees(1) : 0] };
    case 'skewX':
      return { operation: 'skew', value: [degrees(0), 0] };
    case 'skewY':
      return { operation: 'skew', value: [0, degrees(0)] };
    case 'matrix':
      return {
        operation: 'matrix',
        value: [number(0), number(1), number(2), number(3), number(4), number(5)],
      };
    default:
      return undefined;
  }
}

function parseDegrees(angle: string) {
  const [, digits = '', unit] = /(-?\d*\.?\d*)(\w*)?/iu.exec(angle) ?? [];
  const amount = Number.parseFloat(digits);
  return unit === 'rad' ? (amount * 180) / Math.PI : amount;
}

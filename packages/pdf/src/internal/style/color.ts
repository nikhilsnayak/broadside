// Ported from react-pdf's color parsing (packages/stylesheet/src/utils/colors.ts,
// packages/render/src/utils/parseColor.ts), MIT License, Copyright (c) 2017-present Diego
// Muracciole; color-string, MIT License, Copyright (c) 2011 Heather Arthur; color-name, MIT
// License, Copyright (c) 2015 Dmitry Ivanov; and hsl-to-hex and hsl-to-rgb-for-reals by David
// Mark Clements, ISC License.
// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units,
// utils/offsetKeyword, utils/castFloat) and its `parseFloat` and `matchPercent` helpers
// (packages/fns), MIT License, Copyright (c) 2017-present Diego Muracciole.

import { namedColors } from './namedColors.ts';

export interface Color {
  readonly rgb: readonly [red: number, green: number, blue: number];
  readonly opacity: number;
}

export const black: Color = { rgb: [0, 0, 0], opacity: 1 };

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(min, value), max);
}

const number = String.raw`([+-]?(?:\d*\.)?\d+(?:e\d+)?)`;
const rgbNumbers = new RegExp(
  String.raw`^rgba?\(\s*${number}(?=[\s,])\s*(?:,\s*)?${number}(?=[\s,])\s*(?:,\s*)?${number}\s*(?:[\s,|/]\s*${number}(%?)\s*)?\)$`,
  'iu',
);
const rgbPercents =
  /^rgba?\(\s*([+-]?[\d.]+)%\s*,?\s*([+-]?[\d.]+)%\s*,?\s*([+-]?[\d.]+)%\s*(?:[\s,|/]\s*([+-]?[\d.]+)(%?)\s*)?\)$/iu;
const hsl =
  /^hsla?\(\s*([+-]?(?:\d{0,3}\.)?\d+)(?:deg)?\s*,?\s*([+-]?[\d.]+)%\s*,?\s*([+-]?[\d.]+)%\s*(?:[,|/]\s*([+-]?(?=\.\d|\d)(?:0|[1-9]\d*)?(?:\.\d*)?(?:e[+-]?\d+)?)\s*)?\)$/iu;
const hwb =
  /^hwb\(\s*([+-]?\d{0,3}(?:\.\d+)?)(?:deg)?\s*[\s,]\s*([+-]?[\d.]+)%\s*[\s,]\s*([+-]?[\d.]+)%\s*(?:[\s,]\s*([+-]?(?=\.\d|\d)(?:0|[1-9]\d*)?(?:\.\d*)?(?:e[+-]?\d+)?)\s*)?\)$/iu;

function float(value: string | undefined) {
  return Number.parseFloat(value ?? '');
}

function alphaOf(value: string | undefined, percent: string | undefined) {
  return value === undefined || value === '' ? 1 : percent ? float(value) * 0.01 : float(value);
}

function byte(value: number) {
  return clamp(Math.round(value), 0, 255);
}

function quantized(red: number, green: number, blue: number, alpha: number): Color {
  const opacity = clamp(alpha, 0, 1);
  return {
    rgb: [byte(red), byte(green), byte(blue)],
    opacity: opacity < 1 ? Math.round(opacity * 255) / 255 : 1,
  };
}

function hue(value: string | undefined) {
  return ((float(value) % 360) + 360) % 360;
}

function fromHsl(h: number, s: number, l: number): readonly [number, number, number] {
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const prime = h / 60;
  const second = chroma * (1 - Math.abs((prime % 2) - 1));
  const sector = Math.floor(prime);
  const [r, g, b] =
    sector === 0
      ? [chroma, second, 0]
      : sector === 1
        ? [second, chroma, 0]
        : sector === 2
          ? [0, chroma, second]
          : sector === 3
            ? [0, second, chroma]
            : sector === 4
              ? [second, 0, chroma]
              : [chroma, 0, second];
  const m = l - chroma / 2;
  return [
    Math.abs(Math.round((r + m) * 255)),
    Math.abs(Math.round((g + m) * 255)),
    Math.abs(Math.round((b + m) * 255)),
  ];
}

function fromHwb(h: number, w: number, b: number): readonly [number, number, number] {
  const white = w / 100;
  const dark = b / 100;
  if (white + dark >= 1) {
    const gray = Math.round((white / (white + dark)) * 255);
    return [gray, gray, gray];
  }
  const pure = fromHsl(h, 1, 0.5);
  const mix = (channel: number) =>
    Math.round((channel / 255) * (1 - white - dark) * 255 + white * 255);
  return [mix(pure[0]), mix(pure[1]), mix(pure[2])];
}

function hex(digits: string): Color | undefined {
  const full =
    digits.length === 3 || digits.length === 4 ? digits.replaceAll(/./gu, '$&$&') : digits;
  if (!/^[\da-f]{6}(?:[\da-f]{2})?$/iu.test(full)) {
    return undefined;
  }
  const channel = (index: number) => Number.parseInt(full.slice(index, index + 2), 16);
  return {
    rgb: [channel(0), channel(2), channel(4)],
    opacity: full.length === 8 ? channel(6) / 255 : 1,
  };
}

function rgbFunction(value: string): Color | undefined {
  const numbers = rgbNumbers.exec(value);
  if (numbers !== null) {
    return quantized(
      float(numbers[1]),
      float(numbers[2]),
      float(numbers[3]),
      alphaOf(numbers[4], numbers[5]),
    );
  }
  const percents = rgbPercents.exec(value);
  if (percents !== null) {
    const channel = (index: number) => Math.round(float(percents[index]) * 2.55);
    return quantized(channel(1), channel(2), channel(3), alphaOf(percents[4], percents[5]));
  }
  return undefined;
}

function hslFunction(value: string): Color | undefined {
  const match = hsl.exec(value);
  if (match === null) {
    return undefined;
  }
  const h = Math.round(hue(match[1])) % 360;
  const s = Math.round(clamp(float(match[2]), 0, 100));
  const l = Math.round(clamp(float(match[3]), 0, 100));
  const alpha = float(match[4]);
  const [red, green, blue] = fromHsl(h, s / 100, l / 100);
  return quantized(red, green, blue, Number.isNaN(alpha) ? 1 : alpha);
}

function hwbFunction(value: string): Color | undefined {
  const match = hwb.exec(value);
  if (match === null) {
    return undefined;
  }
  const alpha = float(match[4]);
  return {
    rgb: fromHwb(hue(match[1]), clamp(float(match[2]), 0, 100), clamp(float(match[3]), 0, 100)),
    opacity: clamp(Number.isNaN(alpha) ? 1 : alpha, 0, 1),
  };
}

function keyword(value: string): Color | undefined {
  const name = value.toLowerCase();
  if (name === 'transparent') {
    return { rgb: [0, 0, 0], opacity: 0 };
  }
  const rgb = Object.hasOwn(namedColors, name) ? namedColors[name] : undefined;
  return rgb === undefined ? undefined : { rgb, opacity: 1 };
}

export function parseColor(value: string): Color {
  const text = value.trim();
  const parsed = /^rgba?\(/iu.test(text)
    ? rgbFunction(text)
    : /^hsla?\(/iu.test(text)
      ? hslFunction(text)
      : /^hwb/iu.test(text)
        ? hwbFunction(text)
        : text.startsWith('#')
          ? hex(text.slice(1))
          : keyword(text);
  return parsed ?? black;
}

export function colorOf(value: string) {
  const text = value.trim();
  return text === '' ? undefined : parseColor(text);
}

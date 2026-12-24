// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/utils/parseColor.ts, packages/stylesheet/src/utils/colors.ts
// - color-string: index.js
// - hsl-to-hex: index.js
// - hsl-to-rgb-for-reals: converter.js

import { namedColors } from './namedColors.ts';

type Rgb = readonly [red: number, green: number, blue: number];

export interface Color {
  readonly rgb: Rgb;
  readonly opacity: number;
}

export const black: Color = { rgb: [0, 0, 0], opacity: 1 };

const transparent: Color = { rgb: [0, 0, 0], opacity: 0 };

export function parseColor(value: string): Color {
  return parseNotation(value.trim()) ?? black;
}

export function colorOf(value: string) {
  return value.trim() === '' ? undefined : parseColor(value);
}

function parseNotation(text: string): Color | undefined {
  if (/^rgba?\(/iu.test(text)) {
    return parseRgbNumbers(text) ?? parseRgbPercents(text);
  }
  if (/^hsla?\(/iu.test(text)) {
    return parseHsl(text);
  }
  if (/^hwb/iu.test(text)) {
    return parseHwb(text);
  }
  if (text.startsWith('#')) {
    return parseHex(text.slice(1));
  }
  return parseName(text.toLowerCase());
}

const number = String.raw`[+-]?(?:\d*\.)?\d+(?:e\d+)?`;
const rgbNumbers = new RegExp(
  String.raw`^rgba?\(\s*(?<red>${number})(?=[\s,])\s*(?:,\s*)?(?<green>${number})(?=[\s,])\s*(?:,\s*)?(?<blue>${number})\s*(?:[\s,|/]\s*(?<alpha>${number})(?<percentSign>%?)\s*)?\)$`,
  'iu',
);

function parseRgbNumbers(text: string): Color | undefined {
  const groups = rgbNumbers.exec(text)?.groups;
  if (groups === undefined) {
    return undefined;
  }
  const { red, green, blue, alpha, percentSign } = groups;
  return toBytes([float(red), float(green), float(blue)], opacityOf(alpha, percentSign));
}

const rgbPercents =
  /^rgba?\(\s*(?<red>[+-]?[\d.]+)%\s*,?\s*(?<green>[+-]?[\d.]+)%\s*,?\s*(?<blue>[+-]?[\d.]+)%\s*(?:[\s,|/]\s*(?<alpha>[+-]?[\d.]+)(?<percentSign>%?)\s*)?\)$/iu;

function parseRgbPercents(text: string): Color | undefined {
  const groups = rgbPercents.exec(text)?.groups;
  if (groups === undefined) {
    return undefined;
  }
  const { red, green, blue, alpha, percentSign } = groups;
  const channel = (percentage: string | undefined) => Math.round(float(percentage) * 2.55);
  return toBytes([channel(red), channel(green), channel(blue)], opacityOf(alpha, percentSign));
}

const hsl =
  /^hsla?\(\s*(?<hue>[+-]?(?:\d{0,3}\.)?\d+)(?:deg)?\s*,?\s*(?<saturation>[+-]?[\d.]+)%\s*,?\s*(?<lightness>[+-]?[\d.]+)%\s*(?:[,|/]\s*(?<alpha>[+-]?(?=\.\d|\d)(?:0|[1-9]\d*)?(?:\.\d*)?(?:e[+-]?\d+)?)\s*)?\)$/iu;

function parseHsl(text: string): Color | undefined {
  const groups = hsl.exec(text)?.groups;
  if (groups === undefined) {
    return undefined;
  }
  const { hue, saturation, lightness, alpha } = groups;
  const rgb = hslToRgb(
    Math.round(degreesOf(hue)) % 360,
    Math.round(percentageOf(saturation)) / 100,
    Math.round(percentageOf(lightness)) / 100,
  );
  return toBytes(rgb, opacityOf(alpha));
}

const hwb =
  /^hwb\(\s*(?<hue>[+-]?\d{0,3}(?:\.\d+)?)(?:deg)?\s*[\s,]\s*(?<whiteness>[+-]?[\d.]+)%\s*[\s,]\s*(?<blackness>[+-]?[\d.]+)%\s*(?:[\s,]\s*(?<alpha>[+-]?(?=\.\d|\d)(?:0|[1-9]\d*)?(?:\.\d*)?(?:e[+-]?\d+)?)\s*)?\)$/iu;

function parseHwb(text: string): Color | undefined {
  const groups = hwb.exec(text)?.groups;
  if (groups === undefined) {
    return undefined;
  }
  const { hue, whiteness, blackness, alpha } = groups;
  return {
    rgb: hwbToRgb(degreesOf(hue), percentageOf(whiteness) / 100, percentageOf(blackness) / 100),
    opacity: clamp(opacityOf(alpha), 0, 1),
  };
}

function parseHex(digits: string): Color | undefined {
  const isShort = digits.length === 3 || digits.length === 4;
  const full = isShort ? digits.replaceAll(/./gu, '$&$&') : digits;
  if (!/^[\da-f]{6}(?:[\da-f]{2})?$/iu.test(full)) {
    return undefined;
  }
  const byteAt = (index: number) => Number.parseInt(full.slice(index, index + 2), 16);
  return {
    rgb: [byteAt(0), byteAt(2), byteAt(4)],
    opacity: full.length === 8 ? byteAt(6) / 255 : 1,
  };
}

function parseName(name: string): Color | undefined {
  if (name === 'transparent') {
    return transparent;
  }
  const rgb = Object.hasOwn(namedColors, name) ? namedColors[name] : undefined;
  return rgb === undefined ? undefined : { rgb, opacity: 1 };
}

function float(value: string | undefined) {
  return Number.parseFloat(value ?? '');
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(min, value), max);
}

function degreesOf(hue: string | undefined) {
  return ((float(hue) % 360) + 360) % 360;
}

function percentageOf(value: string | undefined) {
  return clamp(float(value), 0, 100);
}

function opacityOf(alpha: string | undefined, percentSign?: string) {
  if (alpha === undefined) {
    return 1;
  }
  return percentSign ? float(alpha) * 0.01 : float(alpha);
}

function toBytes([red, green, blue]: Rgb, alpha: number): Color {
  const byte = (channel: number) => clamp(Math.round(channel), 0, 255);
  const opacity = clamp(alpha, 0, 1);
  return {
    rgb: [byte(red), byte(green), byte(blue)],
    opacity: opacity < 1 ? Math.round(opacity * 255) / 255 : 1,
  };
}

function hslToRgb(hue: number, saturation: number, lightness: number): Rgb {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const sextant = hue / 60;
  const secondary = chroma * (1 - Math.abs((sextant % 2) - 1));
  const base = lightness - chroma / 2;
  const channel = (value: number) => Math.abs(Math.round((value + base) * 255));
  const [red, green, blue] = pureRgb(Math.floor(sextant), chroma, secondary);
  return [channel(red), channel(green), channel(blue)];
}

function pureRgb(sextant: number, chroma: number, secondary: number): Rgb {
  switch (sextant) {
    case 0:
      return [chroma, secondary, 0];
    case 1:
      return [secondary, chroma, 0];
    case 2:
      return [0, chroma, secondary];
    case 3:
      return [0, secondary, chroma];
    case 4:
      return [secondary, 0, chroma];
    default:
      return [chroma, 0, secondary];
  }
}

function hwbToRgb(hue: number, white: number, dark: number): Rgb {
  if (white + dark >= 1) {
    const gray = Math.round((white / (white + dark)) * 255);
    return [gray, gray, gray];
  }
  const [red, green, blue] = hslToRgb(hue, 1, 0.5);
  const mix = (channel: number) =>
    Math.round((channel / 255) * (1 - white - dark) * 255 + white * 255);
  return [mix(red), mix(green), mix(blue)];
}

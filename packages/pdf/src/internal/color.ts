// Ported from react-pdf's color parsing (packages/stylesheet/src/utils/colors.ts,
// packages/render/src/utils/parseColor.ts), MIT License, Copyright (c) 2017-present Diego
// Muracciole; color-string, MIT License, Copyright (c) 2011 Heather Arthur; color-name, MIT
// License, Copyright (c) 2015 Dmitry Ivanov; and hsl-to-hex and hsl-to-rgb-for-reals by David
// Mark Clements, ISC License.

export interface Color {
  readonly rgb: readonly [red: number, green: number, blue: number];
  readonly opacity: number;
}

export const black: Color = { rgb: [0, 0, 0], opacity: 1 };

const named: Readonly<Record<string, readonly [number, number, number]>> = {
  aliceblue: [240, 248, 255],
  antiquewhite: [250, 235, 215],
  aqua: [0, 255, 255],
  aquamarine: [127, 255, 212],
  azure: [240, 255, 255],
  beige: [245, 245, 220],
  bisque: [255, 228, 196],
  black: [0, 0, 0],
  blanchedalmond: [255, 235, 205],
  blue: [0, 0, 255],
  blueviolet: [138, 43, 226],
  brown: [165, 42, 42],
  burlywood: [222, 184, 135],
  cadetblue: [95, 158, 160],
  chartreuse: [127, 255, 0],
  chocolate: [210, 105, 30],
  coral: [255, 127, 80],
  cornflowerblue: [100, 149, 237],
  cornsilk: [255, 248, 220],
  crimson: [220, 20, 60],
  cyan: [0, 255, 255],
  darkblue: [0, 0, 139],
  darkcyan: [0, 139, 139],
  darkgoldenrod: [184, 134, 11],
  darkgray: [169, 169, 169],
  darkgreen: [0, 100, 0],
  darkgrey: [169, 169, 169],
  darkkhaki: [189, 183, 107],
  darkmagenta: [139, 0, 139],
  darkolivegreen: [85, 107, 47],
  darkorange: [255, 140, 0],
  darkorchid: [153, 50, 204],
  darkred: [139, 0, 0],
  darksalmon: [233, 150, 122],
  darkseagreen: [143, 188, 143],
  darkslateblue: [72, 61, 139],
  darkslategray: [47, 79, 79],
  darkslategrey: [47, 79, 79],
  darkturquoise: [0, 206, 209],
  darkviolet: [148, 0, 211],
  deeppink: [255, 20, 147],
  deepskyblue: [0, 191, 255],
  dimgray: [105, 105, 105],
  dimgrey: [105, 105, 105],
  dodgerblue: [30, 144, 255],
  firebrick: [178, 34, 34],
  floralwhite: [255, 250, 240],
  forestgreen: [34, 139, 34],
  fuchsia: [255, 0, 255],
  gainsboro: [220, 220, 220],
  ghostwhite: [248, 248, 255],
  gold: [255, 215, 0],
  goldenrod: [218, 165, 32],
  gray: [128, 128, 128],
  green: [0, 128, 0],
  greenyellow: [173, 255, 47],
  grey: [128, 128, 128],
  honeydew: [240, 255, 240],
  hotpink: [255, 105, 180],
  indianred: [205, 92, 92],
  indigo: [75, 0, 130],
  ivory: [255, 255, 240],
  khaki: [240, 230, 140],
  lavender: [230, 230, 250],
  lavenderblush: [255, 240, 245],
  lawngreen: [124, 252, 0],
  lemonchiffon: [255, 250, 205],
  lightblue: [173, 216, 230],
  lightcoral: [240, 128, 128],
  lightcyan: [224, 255, 255],
  lightgoldenrodyellow: [250, 250, 210],
  lightgray: [211, 211, 211],
  lightgreen: [144, 238, 144],
  lightgrey: [211, 211, 211],
  lightpink: [255, 182, 193],
  lightsalmon: [255, 160, 122],
  lightseagreen: [32, 178, 170],
  lightskyblue: [135, 206, 250],
  lightslategray: [119, 136, 153],
  lightslategrey: [119, 136, 153],
  lightsteelblue: [176, 196, 222],
  lightyellow: [255, 255, 224],
  lime: [0, 255, 0],
  limegreen: [50, 205, 50],
  linen: [250, 240, 230],
  magenta: [255, 0, 255],
  maroon: [128, 0, 0],
  mediumaquamarine: [102, 205, 170],
  mediumblue: [0, 0, 205],
  mediumorchid: [186, 85, 211],
  mediumpurple: [147, 112, 219],
  mediumseagreen: [60, 179, 113],
  mediumslateblue: [123, 104, 238],
  mediumspringgreen: [0, 250, 154],
  mediumturquoise: [72, 209, 204],
  mediumvioletred: [199, 21, 133],
  midnightblue: [25, 25, 112],
  mintcream: [245, 255, 250],
  mistyrose: [255, 228, 225],
  moccasin: [255, 228, 181],
  navajowhite: [255, 222, 173],
  navy: [0, 0, 128],
  oldlace: [253, 245, 230],
  olive: [128, 128, 0],
  olivedrab: [107, 142, 35],
  orange: [255, 165, 0],
  orangered: [255, 69, 0],
  orchid: [218, 112, 214],
  palegoldenrod: [238, 232, 170],
  palegreen: [152, 251, 152],
  paleturquoise: [175, 238, 238],
  palevioletred: [219, 112, 147],
  papayawhip: [255, 239, 213],
  peachpuff: [255, 218, 185],
  peru: [205, 133, 63],
  pink: [255, 192, 203],
  plum: [221, 160, 221],
  powderblue: [176, 224, 230],
  purple: [128, 0, 128],
  rebeccapurple: [102, 51, 153],
  red: [255, 0, 0],
  rosybrown: [188, 143, 143],
  royalblue: [65, 105, 225],
  saddlebrown: [139, 69, 19],
  salmon: [250, 128, 114],
  sandybrown: [244, 164, 96],
  seagreen: [46, 139, 87],
  seashell: [255, 245, 238],
  sienna: [160, 82, 45],
  silver: [192, 192, 192],
  skyblue: [135, 206, 235],
  slateblue: [106, 90, 205],
  slategray: [112, 128, 144],
  slategrey: [112, 128, 144],
  snow: [255, 250, 250],
  springgreen: [0, 255, 127],
  steelblue: [70, 130, 180],
  tan: [210, 180, 140],
  teal: [0, 128, 128],
  thistle: [216, 191, 216],
  tomato: [255, 99, 71],
  turquoise: [64, 224, 208],
  violet: [238, 130, 238],
  wheat: [245, 222, 179],
  white: [255, 255, 255],
  whitesmoke: [245, 245, 245],
  yellow: [255, 255, 0],
  yellowgreen: [154, 205, 50],
};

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
  const rgb = Object.hasOwn(named, name) ? named[name] : undefined;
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

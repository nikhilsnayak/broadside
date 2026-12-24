import { memoize } from './cache.ts';

// The unitless properties are React DOM's,
// MIT License, Copyright (c) Meta Platforms, Inc. and affiliates.
const unitless: ReadonlySet<string> = new Set([
  'animationIterationCount',
  'aspectRatio',
  'borderImageOutset',
  'borderImageSlice',
  'borderImageWidth',
  'boxFlex',
  'boxFlexGroup',
  'boxOrdinalGroup',
  'columnCount',
  'columns',
  'flex',
  'flexGrow',
  'flexPositive',
  'flexShrink',
  'flexNegative',
  'flexOrder',
  'gridArea',
  'gridRow',
  'gridRowEnd',
  'gridRowSpan',
  'gridRowStart',
  'gridColumn',
  'gridColumnEnd',
  'gridColumnSpan',
  'gridColumnStart',
  'fontWeight',
  'lineClamp',
  'lineHeight',
  'opacity',
  'order',
  'orphans',
  'scale',
  'tabSize',
  'widows',
  'zIndex',
  'zoom',
  'fillOpacity',
  'floodOpacity',
  'stopOpacity',
  'strokeDasharray',
  'strokeDashoffset',
  'strokeMiterlimit',
  'strokeOpacity',
  'strokeWidth',
  'MozAnimationIterationCount',
  'MozBoxFlex',
  'MozBoxFlexGroup',
  'MozLineClamp',
  'msAnimationIterationCount',
  'msFlex',
  'msZoom',
  'msFlexGrow',
  'msFlexNegative',
  'msFlexOrder',
  'msFlexPositive',
  'msFlexShrink',
  'msGridColumn',
  'msGridColumnSpan',
  'msGridRow',
  'msGridRowSpan',
  'WebkitAnimationIterationCount',
  'WebkitBoxFlex',
  'WebKitBoxFlexGroup',
  'WebkitBoxOrdinalGroup',
  'WebkitColumnCount',
  'WebkitColumns',
  'WebkitFlex',
  'WebkitFlexGrow',
  'WebkitFlexPositive',
  'WebkitFlexShrink',
  'WebkitLineClamp',
]);

const propertyName = memoize((name) =>
  name
    .replaceAll(/([A-Z])/gu, '-$1')
    .toLowerCase()
    .replace(/^ms-/u, '-ms-'),
);

function written(name: string, value: string | number): string {
  return typeof value === 'number'
    ? value === 0 || unitless.has(name)
      ? String(value)
      : `${value}px`
    : value.trim();
}

function split(text: string): Array<string> {
  const out: Array<string> = [];
  let depth = 0;
  let quote: string | undefined;
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quote !== undefined) {
      if (char === quote) {
        quote = undefined;
      }
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '(') {
      depth++;
    } else if (char === ')') {
      depth = Math.max(0, depth - 1);
    } else if (char === ';' && depth === 0) {
      out.push(text.slice(start, index));
      start = index + 1;
    }
  }
  out.push(text.slice(start));
  return out;
}

export function parse(text: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  for (const piece of split(text ?? '')) {
    const declaration = piece.trim();
    if (declaration !== '') {
      const colon = declaration.indexOf(':');
      out.set(
        colon === -1 ? declaration : declaration.slice(0, colon).trim().toLowerCase(),
        declaration,
      );
    }
  }
  return out;
}

export function join(declarations: ReadonlyMap<string, string>): string | undefined {
  return declarations.size === 0 ? undefined : [...declarations.values()].join(';');
}

export function merge(
  current: string | undefined,
  style: Readonly<Record<string, string | number | false | null | undefined>>,
): string | undefined {
  const declarations = parse(current);
  for (const [name, value] of Object.entries(style)) {
    const property = propertyName(name);
    if (value === undefined || value === null || value === false || value === '') {
      declarations.delete(property);
    } else {
      declarations.set(property, `${property}:${written(name, value)}`);
    }
  }
  return join(declarations);
}

export function tokens(value: string): ReadonlyArray<string> {
  const out: Array<string> = [];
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
        out.push(token);
        token = '';
      }
    } else {
      token += char;
    }
  }
  return token === '' ? out : [...out, token];
}

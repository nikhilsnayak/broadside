// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - React: packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js,
//   packages/react-dom-bindings/src/shared/hyphenateStyleName.js,
//   packages/react-dom-bindings/src/shared/isUnitlessNumber.js

import { memoize } from './cache.ts';
import { joinDeclarations, parseDeclarations } from './declarations.ts';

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

function cssValue(name: string, value: string | number): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  return value === 0 || unitless.has(name) ? String(value) : `${value}px`;
}

export function mergeStyle(
  current: string | undefined,
  style: Readonly<Record<string, string | number | false | null | undefined>>,
): string | undefined {
  const declarations = parseDeclarations(current);
  for (const [name, value] of Object.entries(style)) {
    const property = propertyName(name);
    if (value === undefined || value === null || value === false || value === '') {
      declarations.delete(property);
    } else {
      declarations.set(property, `${property}:${cssValue(name, value)}`);
    }
  }
  return joinDeclarations(declarations);
}

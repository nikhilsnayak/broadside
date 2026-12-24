// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units,
// utils/offsetKeyword, utils/castFloat) and its `parseFloat` and `matchPercent` helpers
// (packages/fns), MIT License, Copyright (c) 2017-present Diego Muracciole.

import type { Style, BorderStyle } from '../../Pdf.ts';
import type { Color } from './color.ts';

export const lengthKeys = [
  'top',
  'right',
  'bottom',
  'left',
  'width',
  'height',
  'minWidth',
  'minHeight',
  'maxWidth',
  'maxHeight',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'flexBasis',
  'rowGap',
  'columnGap',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomRightRadius',
  'borderBottomLeftRadius',
  'fontSize',
  'textIndent',
] as const;

export const numberKeys = [
  'zIndex',
  'aspectRatio',
  'flexGrow',
  'flexShrink',
  'opacity',
  'maxLines',
] as const;

export const colorKeys = [
  'backgroundColor',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'color',
  'textDecorationColor',
] as const;

const borderStyleKeys = [
  'borderTopStyle',
  'borderRightStyle',
  'borderBottomStyle',
  'borderLeftStyle',
] as const;

const keywordKeys = [
  'display',
  'position',
  'float',
  'clear',
  'overflow',
  'flexDirection',
  'flexWrap',
  'alignContent',
  'alignItems',
  'alignSelf',
  'justifyContent',
  'fontFamily',
  'fontStyle',
  'hyphens',
  'textAlign',
  'textDecorationStyle',
  'textOverflow',
  'textTransform',
  'verticalAlign',
  'objectFit',
] as const;

type LengthKey = (typeof lengthKeys)[number];
type NumberKey = (typeof numberKeys)[number];
type KeywordKey = (typeof keywordKeys)[number];
type ColorKey = (typeof colorKeys)[number];
type BorderStyleKey = (typeof borderStyleKeys)[number];

export type Transform =
  | { readonly operation: 'scale'; readonly value: readonly [x: number, y: number] }
  | { readonly operation: 'translate'; readonly value: readonly [x: number, y: number] }
  | { readonly operation: 'rotate'; readonly value: readonly [angle: number, x: number, y: number] }
  | { readonly operation: 'skew'; readonly value: readonly [x: number, y: number] }
  | {
      readonly operation: 'matrix';
      readonly value: readonly [number, number, number, number, number, number];
    };

export type Scalar = number | string;

export type ShapeOutside =
  | { readonly type: 'circle'; readonly cx: Scalar; readonly cy: Scalar; readonly r: Scalar }
  | {
      readonly type: 'ellipse';
      readonly cx: Scalar;
      readonly cy: Scalar;
      readonly rx: Scalar;
      readonly ry: Scalar;
    }
  | {
      readonly type: 'polygon';
      readonly points: ReadonlyArray<{ readonly x: Scalar; readonly y: Scalar }>;
    }
  | {
      readonly type: 'inset';
      readonly top: Scalar;
      readonly right: Scalar;
      readonly bottom: Scalar;
      readonly left: Scalar;
    };

export type ResolvedStyle = { readonly [K in LengthKey]?: number | string | undefined } & {
  readonly [K in NumberKey]?: number | undefined;
} & {
  readonly [K in KeywordKey]?: Style[K];
} & {
  readonly [K in ColorKey]?: Color | undefined;
} & {
  readonly [K in BorderStyleKey]?: BorderStyle | undefined;
} & {
  readonly transform?: ReadonlyArray<Transform> | undefined;
  readonly shapeOutside?: ShapeOutside | undefined;
  readonly transformOriginX?: number | string | undefined;
  readonly transformOriginY?: number | string | undefined;
  readonly objectPositionX?: number | string | undefined;
  readonly objectPositionY?: number | string | undefined;
  readonly fontWeight?: number | undefined;
  readonly textDecoration?: string | undefined;
  readonly lineHeight?: number | string | undefined;
  readonly letterSpacing?: number | string | undefined;
};

export type MutableStyle = { -readonly [K in keyof ResolvedStyle]: ResolvedStyle[K] };

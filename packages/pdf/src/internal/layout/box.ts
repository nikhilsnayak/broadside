// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

export interface Box {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
  readonly paddingTop: number;
  readonly paddingRight: number;
  readonly paddingBottom: number;
  readonly paddingLeft: number;
  readonly marginTop: number;
  readonly marginRight: number;
  readonly marginBottom: number;
  readonly marginLeft: number;
  readonly borderTopWidth: number;
  readonly borderRightWidth: number;
  readonly borderBottomWidth: number;
  readonly borderLeftWidth: number;
}

export interface Point {
  readonly left: number;
  readonly top: number;
}

export interface Corners {
  readonly topLeft: number | string | undefined;
  readonly topRight: number | string | undefined;
  readonly bottomRight: number | string | undefined;
  readonly bottomLeft: number | string | undefined;
}

export type Spacing = Pick<
  Box,
  | 'paddingTop'
  | 'paddingRight'
  | 'paddingBottom'
  | 'paddingLeft'
  | 'marginTop'
  | 'marginRight'
  | 'marginBottom'
  | 'marginLeft'
>;

export interface Radii {
  readonly topLeft: number;
  readonly topRight: number;
  readonly bottomRight: number;
  readonly bottomLeft: number;
}

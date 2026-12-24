// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/types/base.ts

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

export function contentWidth({ width, paddingRight, paddingLeft }: Box) {
  return width - paddingRight - paddingLeft;
}

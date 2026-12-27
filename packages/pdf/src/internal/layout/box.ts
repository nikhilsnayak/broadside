// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/types/base.ts

export interface Box {
  readonly top: number;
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

export interface Radii {
  readonly topLeft: number;
  readonly topRight: number;
  readonly bottomRight: number;
  readonly bottomLeft: number;
}

export function contentArea(box: Box) {
  const left = box.borderLeftWidth + box.paddingLeft;
  const top = box.borderTopWidth + box.paddingTop;
  return {
    left,
    top,
    width: box.width - left - box.paddingRight - box.borderRightWidth,
    height: box.height - top - box.paddingBottom - box.borderBottomWidth,
  };
}

export interface Clearance {
  readonly marginTop: number;
  readonly extra: number;
  readonly missing: number;
  readonly push: 'first' | 'beyondParent' | 'gaveUp';
}

export interface Pin {
  readonly top: number;
  readonly height: number | undefined;
}

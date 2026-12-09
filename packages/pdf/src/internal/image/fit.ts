// Ported from react-pdf's render (packages/render/src/utils/resolveObjectFit), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

type Position = number | string | undefined;

export interface Fit {
  readonly width: number;
  readonly height: number;
  readonly xOffset: number;
  readonly yOffset: number;
}

const share = (value: Position) => {
  const match = typeof value === 'string' ? /(-?\d+\.?\d*)%/.exec(value) : null;
  return match === null ? undefined : Number.parseFloat(match[1] ?? '') / 100;
};

const numeric = (value: Position): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const offset = (value: Position, free: number) =>
  numeric(value) ? value : free * (share(value) ?? 0.5);

const fixed = (value: Position) => (numeric(value) ? value : 0);

const contain = (cw: number, ch: number, iw: number, ih: number, px: Position, py: Position) => {
  const ir = iw / ih;
  if (cw / ch > ir) {
    const width = ch * ir;
    return { width, height: ch, xOffset: offset(px, cw - width), yOffset: fixed(py) };
  }
  const height = cw / ir;
  return { width: cw, height, xOffset: fixed(px), yOffset: offset(py, ch - height) };
};

const none = (cw: number, ch: number, iw: number, ih: number, px: Position, py: Position) => ({
  width: iw,
  height: ih,
  xOffset: offset(px, cw - iw),
  yOffset: offset(py, ch - ih),
});

const cover = (cw: number, ch: number, iw: number, ih: number, px: Position, py: Position) => {
  const ir = iw / ih;
  if (cw / ch > ir) {
    const height = cw / ir;
    return { width: cw, height, xOffset: fixed(px), yOffset: offset(py, ch - height) };
  }
  const width = ch * ir;
  return { width, height: ch, xOffset: offset(px, cw - width), yOffset: fixed(py) };
};

export const objectFit = (
  type: string | undefined,
  cw: number,
  ch: number,
  iw: number,
  ih: number,
  px: Position,
  py: Position,
): Fit => {
  switch (type) {
    case 'contain':
      return contain(cw, ch, iw, ih, px, py);
    case 'cover':
      return cover(cw, ch, iw, ih, px, py);
    case 'none':
      return none(cw, ch, iw, ih, px, py);
    case 'scale-down': {
      const contained = contain(cw, ch, iw, ih, px, py);
      const natural = none(cw, ch, iw, ih, px, py);
      return contained.width < natural.width ? contained : natural;
    }
    default:
      return {
        width: cw,
        height: ch,
        xOffset: share(px) === undefined ? fixed(px) : 0,
        yOffset: share(py) === undefined ? fixed(py) : 0,
      };
  }
};

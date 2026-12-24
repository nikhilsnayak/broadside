// Ported from react-pdf's render (packages/render/src/utils/resolveObjectFit), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

type Position = number | string | undefined;

export interface Fit {
  readonly width: number;
  readonly height: number;
  readonly xOffset: number;
  readonly yOffset: number;
}

function share(value: Position) {
  const match = typeof value === 'string' ? /(-?\d+\.?\d*)%/u.exec(value) : null;
  return match === null ? undefined : Number.parseFloat(match[1] ?? '') / 100;
}

function numeric(value: Position): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function offset(value: Position, free: number) {
  return numeric(value) ? value : free * (share(value) ?? 0.5);
}

function fixed(value: Position) {
  return numeric(value) ? value : 0;
}

function contain(cw: number, ch: number, iw: number, ih: number, px: Position, py: Position) {
  const ir = iw / ih;
  if (cw / ch > ir) {
    const width = ch * ir;
    return { width, height: ch, xOffset: offset(px, cw - width), yOffset: fixed(py) };
  }
  const height = cw / ir;
  return { width: cw, height, xOffset: fixed(px), yOffset: offset(py, ch - height) };
}

function none(cw: number, ch: number, iw: number, ih: number, px: Position, py: Position) {
  return {
    width: iw,
    height: ih,
    xOffset: offset(px, cw - iw),
    yOffset: offset(py, ch - ih),
  };
}

function cover(cw: number, ch: number, iw: number, ih: number, px: Position, py: Position) {
  const ir = iw / ih;
  if (cw / ch > ir) {
    const height = cw / ir;
    return { width: cw, height, xOffset: fixed(px), yOffset: offset(py, ch - height) };
  }
  const width = ch * ir;
  return { width, height: ch, xOffset: offset(px, cw - width), yOffset: fixed(py) };
}

export function objectFit(
  type: string | undefined,
  cw: number,
  ch: number,
  iw: number,
  ih: number,
  px: Position,
  py: Position,
): Fit {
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
}

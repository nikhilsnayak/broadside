// Ported from react-pdf's render (packages/render/src: primitives/renderNode,
// primitives/renderPage, operations/clipNode), MIT License, Copyright (c) 2017-present Diego
// Muracciole.

import type { Box, Laid, LaidPage } from './layout.ts';
import { number } from './object.ts';
import type { Page } from './writer.ts';

const kappa = 4 * ((Math.sqrt(2) - 1) / 3);

const points = (...values: ReadonlyArray<number>) => values.map(number).join(' ');

const translate = (x: number, y: number) =>
  x === 0 && y === 0 ? [] : [`${points(1, 0, 0, 1, x, y)} cm`];

interface Radii {
  readonly topLeft: number;
  readonly topRight: number;
  readonly bottomRight: number;
  readonly bottomLeft: number;
}

const square: Radii = { topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 };

const clip = ({ top, left, width, height }: Box, radii: Radii) => {
  const radius = (value: number) => Math.min(value, 0.5 * width, 0.5 * height);
  const rtr = radius(radii.topRight);
  const ctr = rtr * (1 - kappa);
  const rbr = radius(radii.bottomRight);
  const cbr = rbr * (1 - kappa);
  const rbl = radius(radii.bottomLeft);
  const cbl = rbl * (1 - kappa);
  const rtl = radius(radii.topLeft);
  const ctl = rtl * (1 - kappa);
  return [
    `${points(left + rtr, top)} m`,
    `${points(left + width - rtr, top)} l`,
    `${points(left + width - ctr, top, left + width, top + ctr, left + width, top + rtr)} c`,
    `${points(left + width, top + height - rbr)} l`,
    `${points(left + width, top + height - cbr, left + width - cbr, top + height, left + width - rbr, top + height)} c`,
    `${points(left + rbl, top + height)} l`,
    `${points(left + cbl, top + height, left, top + height - cbl, left, top + height - rbl)} c`,
    `${points(left, top + rtl)} l`,
    `${points(left, top + ctl, left + ctl, top, left + rtl, top)} c`,
    'h',
    'W n',
  ];
};

const node = ({ style, box, children }: Laid): ReadonlyArray<string> => [
  'q',
  ...(style.overflow === 'hidden' ? clip(box, square) : []),
  'q',
  ...translate(box.left, box.top),
  ...children.flatMap(node),
  'Q',
  'Q',
];

export const drawPage = (page: LaidPage): Page => ({
  size: [page.box.width, page.box.height],
  userUnit: page.dpi / 72,
  content: node(page),
});

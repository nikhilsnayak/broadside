// Ported from react-pdf's layout (packages/layout/src/steps/resolveFloats), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

import type { LoadedImage } from './images.ts';
import type { Box, Corners } from './layout.ts';
import type { Resolved, Scalar, ShapeOutside } from './style.ts';
import { translate } from './text/exclusion.ts';
import type { Exclusion } from './text/exclusion.ts';
import type { Dynamic, LineBreaks, Placement, RenderProps } from './tree.ts';

interface Frame {
  readonly style: Resolved;
  readonly render: RenderProps;
  readonly placement: Placement;
  readonly box: Box;
  readonly corners: Corners;
}

export interface FlowView<T> extends Frame {
  readonly _tag: 'View';
  readonly dynamic: Dynamic | undefined;
  readonly background: LoadedImage | undefined;
  readonly children: ReadonlyArray<Flow<T>>;
}

export interface FlowText<T> extends Frame {
  readonly _tag: 'Text';
  readonly dynamic: Dynamic | undefined;
  readonly lineBreaks: LineBreaks;
  readonly text: T;
  readonly split: boolean;
  readonly exclusions: ReadonlyArray<Exclusion>;
}

export interface FlowImage extends Frame {
  readonly _tag: 'Image';
  readonly image: LoadedImage;
}

export type Flow<T> = FlowView<T> | FlowText<T> | FlowImage;

type Side = 'left' | 'right';

interface Edge {
  readonly side: Side;
  readonly bottom: number;
}

function numeric(value: number | string | undefined) {
  return typeof value === 'number' ? value : 0;
}

function sideOf(style: Resolved): Side | undefined {
  return style.float === 'left' || style.float === 'right' ? style.float : undefined;
}

function scalar(value: Scalar, reference: number) {
  return typeof value === 'number' ? value : (Number.parseFloat(value) / 100) * reference;
}

function axisRadius(radius: Scalar, center: number, size: number) {
  if (radius === 'closest-side') {
    return Math.min(center, size - center);
  }
  if (radius === 'farthest-side') {
    return Math.max(center, size - center);
  }
  return scalar(radius, size);
}

function shapeOf(shape: ShapeOutside, { width, height }: Box): Exclusion {
  switch (shape.type) {
    case 'circle': {
      const cx = scalar(shape.cx, width);
      const cy = scalar(shape.cy, height);
      const sides = [cx, cy, width - cx, height - cy];
      const r =
        shape.r === 'closest-side'
          ? Math.min(...sides)
          : shape.r === 'farthest-side'
            ? Math.max(...sides)
            : scalar(shape.r, Math.hypot(width, height) / Math.SQRT2);
      return { type: 'ellipse', cx, cy, rx: r, ry: r };
    }
    case 'ellipse': {
      const cx = scalar(shape.cx, width);
      const cy = scalar(shape.cy, height);
      return {
        type: 'ellipse',
        cx,
        cy,
        rx: axisRadius(shape.rx, cx, width),
        ry: axisRadius(shape.ry, cy, height),
      };
    }
    case 'polygon':
      return {
        type: 'polygon',
        points: shape.points.map((point) => ({
          x: scalar(point.x, width),
          y: scalar(point.y, height),
        })),
      };
    case 'inset': {
      const top = scalar(shape.top, height);
      const right = scalar(shape.right, width);
      const bottom = scalar(shape.bottom, height);
      const left = scalar(shape.left, width);
      return {
        type: 'rect',
        x: left,
        y: top,
        width: width - left - right,
        height: height - top - bottom,
      };
    }
  }
}

function exclusionOf(side: Side, { style, box }: Frame): Exclusion {
  const marginLeft = numeric(style.marginLeft);
  const marginRight = numeric(style.marginRight);
  if (style.shapeOutside !== undefined) {
    return { ...translate(shapeOf(style.shapeOutside, box), box.left, box.top), extend: side };
  }
  return {
    type: 'rect',
    x: box.left - (side === 'right' ? marginLeft : 0),
    y: box.top,
    width: box.width + (side === 'left' ? marginRight : marginLeft),
    height: box.height + numeric(style.marginBottom),
  };
}

function clearance(style: Resolved, top: number, edges: ReadonlyArray<Edge>) {
  const clear = style.clear;
  if (clear === undefined || clear === 'none') {
    return 0;
  }
  let bottom = 0;
  for (const edge of edges) {
    if (clear === 'both' || clear === edge.side) {
      bottom = Math.max(bottom, edge.bottom);
    }
  }
  return Math.max(0, bottom - top);
}

function moved<T>(node: Flow<T>, offset: number): Flow<T> {
  return offset > 0 ? { ...node, box: { ...node.box, top: node.box.top + offset } } : node;
}

function placed<T>(child: Flow<T>, side: Side, parentWidth: number): Flow<T> {
  const left =
    side === 'left'
      ? numeric(child.style.marginLeft)
      : parentWidth - child.box.width - numeric(child.style.marginRight);
  return { ...child, box: { ...child.box, left } };
}

export function resolveFloats<T>(node: FlowView<T>): FlowView<T> {
  const floats = node.children.flatMap((child) => {
    const side = sideOf(child.style);
    return side === undefined ? [] : [{ side, child: placed(child, side, node.box.width) }];
  });
  const exclusions = floats.map(({ side, child }) => exclusionOf(side, child));
  const edges: Array<Edge> = [];
  let offset = 0;
  const children = node.children.map((child): Flow<T> => {
    const side = sideOf(child.style);
    if (side !== undefined) {
      const positioned = placed(child, side, node.box.width);
      edges.push({
        side,
        bottom: positioned.box.top + positioned.box.height + numeric(child.style.marginBottom),
      });
      return positioned._tag === 'View' ? resolveFloats(positioned) : positioned;
    }
    let current = moved(child, offset);
    const extra = clearance(current.style, current.box.top, edges);
    if (extra > 0) {
      offset += extra;
      current = moved(current, extra);
    }
    switch (current._tag) {
      case 'View':
        return resolveFloats(current);
      case 'Image':
        return current;
      case 'Text':
        return edges.length > 0 && !current.split ? { ...current, exclusions } : current;
    }
  });
  const box = offset > 0 ? { ...node.box, height: node.box.height + offset } : node.box;
  return { ...node, box, children };
}

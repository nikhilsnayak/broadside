// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/stylesheet/src/resolve/shapeOutside.ts

import type { ShapeOutside } from './resolvedStyle.ts';
import { pointsOf, type Container } from './units.ts';

const horizontalKeywords: Readonly<Record<string, string>> = {
  left: '0%',
  center: '50%',
  right: '100%',
};

const verticalKeywords: Readonly<Record<string, string>> = {
  top: '0%',
  center: '50%',
  bottom: '100%',
};

export function parseShapeOutside(container: Container, value: string): ShapeOutside | undefined {
  const [, name, args = ''] = /^([a-z-]+)\((.*)\)$/iu.exec(value.trim()) ?? [];
  switch (name) {
    case 'circle':
      return parseCircle(container, args);
    case 'ellipse':
      return parseEllipse(container, args);
    case 'polygon':
      return parsePolygon(container, args);
    case 'inset':
      return parseInset(container, args);
    default:
      return undefined;
  }
}

function parseCircle(container: Container, args: string): ShapeOutside {
  const [radius = '', center = ''] = args.split(/\bat\b/u);
  return {
    type: 'circle',
    ...parseCenter(container, center),
    r: pointsOf(container, radius.trim() || 'closest-side'),
  };
}

function parseEllipse(container: Container, args: string): ShapeOutside {
  const [radii = '', center = ''] = args.split(/\bat\b/u);
  const [rx = 'closest-side', ry = 'closest-side'] = wordsOf(radii);
  return {
    type: 'ellipse',
    ...parseCenter(container, center),
    rx: pointsOf(container, rx),
    ry: pointsOf(container, ry),
  };
}

function parseCenter(container: Container, center: string) {
  const [first = 'center', second = 'center'] = wordsOf(center);
  const verticalFirst =
    first === 'top' || first === 'bottom' || second === 'left' || second === 'right';
  const [x, y] = verticalFirst ? [second, first] : [first, second];
  return {
    cx: horizontalKeywords[x] ?? pointsOf(container, x),
    cy: verticalKeywords[y] ?? pointsOf(container, y),
  };
}

function parsePolygon(container: Container, args: string): ShapeOutside | undefined {
  const [first = '', ...rest] = args.split(',').map((part) => part.trim());
  const hasFillRule = first === 'nonzero' || first === 'evenodd';
  const pairs = (hasFillRule ? rest : [first, ...rest]).filter((pair) => pair !== '');
  if (pairs.length < 3) {
    return undefined;
  }
  return {
    type: 'polygon',
    points: pairs.map((pair) => {
      const [x = '0', y = '0'] = wordsOf(pair);
      return { x: pointsOf(container, x), y: pointsOf(container, y) };
    }),
  };
}

function parseInset(container: Container, args: string): ShapeOutside | undefined {
  const [offsets = ''] = args.split(/\bround\b/u);
  const words = wordsOf(offsets);
  if (words.length === 0) {
    return undefined;
  }
  const [top = '', right = top, bottom = top, left = right] = words;
  return {
    type: 'inset',
    top: pointsOf(container, top),
    right: pointsOf(container, right),
    bottom: pointsOf(container, bottom),
    left: pointsOf(container, left),
  };
}

function wordsOf(value: string) {
  return value.split(/\s+/u).filter((word) => word !== '');
}

// Ported from react-pdf's image package (packages/image/src/resolve) and layout
// (packages/layout/src/image/getSource, image/fetchImage), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

import type { ImageSet, ImageCandidate } from '../../Pdf.ts';
import type { AssetInput } from '../../PdfAssets.ts';
import type { ImageSrc } from '../tree/nodes.ts';

function select(candidates: ImageSet['srcSet'], target: number): ImageCandidate {
  const sorted = candidates.toSorted((a, b) => a.width - b.width);
  return sorted.find((candidate) => candidate.width >= target) ?? sorted.at(-1) ?? candidates[0];
}

function parseLength(value: string, container: number): number | undefined {
  const match = /^(-?\d*\.?\d+)\s*(px|pt|in|mm|cm|vw|%)?$/iu.exec(value.trim());
  if (match === null) {
    return undefined;
  }
  const scalar = Number.parseFloat(match[1] ?? '');
  if (Number.isNaN(scalar)) {
    return undefined;
  }
  switch (match[2]?.toLowerCase()) {
    case 'in':
      return scalar * 72;
    case 'mm':
      return scalar * (72 / 25.4);
    case 'cm':
      return scalar * (72 / 2.54);
    case 'vw':
    case '%':
      return (scalar / 100) * container;
    default:
      return scalar;
  }
}

function matchesCondition(condition: string, container: number) {
  const match =
    /\(\s*(min-width|max-width)\s*:\s*(-?\d*\.?\d+)\s*(px|pt|in|mm|cm|vw|%)?\s*\)/iu.exec(
      condition,
    );
  if (match === null) {
    return false;
  }
  const threshold = parseLength(`${match[2] ?? ''}${match[3] ?? ''}`, container);
  if (threshold === undefined) {
    return false;
  }
  const feature = match[1]?.toLowerCase();
  return feature === 'min-width' ? container >= threshold : container <= threshold;
}

function parseSizes(sizes: string | number | undefined, container: number) {
  if (sizes === undefined) {
    return undefined;
  }
  if (typeof sizes === 'number') {
    return sizes;
  }
  for (const entry of sizes.split(',').map((each) => each.trim())) {
    const conditional = /^\(([^)]+)\)\s+(.+)$/u.exec(entry);
    if (conditional === null) {
      return parseLength(entry, container);
    }
    if (matchesCondition(`(${conditional[1] ?? ''})`, container)) {
      return parseLength(conditional[2] ?? '', container);
    }
  }
  return undefined;
}

function isSet(src: ImageSrc): src is ImageSet {
  return typeof src === 'object' && 'srcSet' in src;
}

export function sourceOf(src: ImageSrc, pageWidth: number): AssetInput {
  return isSet(src) ? select(src.srcSet, parseSizes(src.sizes, pageWidth) || pageWidth).src : src;
}

// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/image/getSource.ts

import type { ImageSet, ImageCandidate } from '../../Pdf.ts';
import type { AssetInput } from '../../PdfAssets.ts';
import type { ImageSrc } from '../tree/nodes.ts';

function parseLength(value: string, container: number): number | undefined {
  const match = /^(-?\d*\.?\d+)\s*(px|pt|in|mm|cm|vw|%)?$/iu.exec(value.trim());
  if (match === null) {
    return undefined;
  }
  const [, number = '', unit = ''] = match;
  const scalar = Number.parseFloat(number);
  switch (unit.toLowerCase()) {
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
    /\(\s*(min-width|max-width)\s*:\s*(-?\d*\.?\d+\s*(?:px|pt|in|mm|cm|vw|%)?)\s*\)/iu.exec(
      condition,
    );
  if (match === null) {
    return false;
  }
  const [, feature = '', length = ''] = match;
  const threshold = parseLength(length, container);
  if (threshold === undefined) {
    return false;
  }
  return feature.toLowerCase() === 'min-width' ? container >= threshold : container <= threshold;
}

function parseSizes(sizes: string, container: number) {
  for (const entry of sizes.split(',').map((each) => each.trim())) {
    const conditional = /^(\([^)]+\))\s+(.+)$/u.exec(entry);
    if (conditional === null) {
      return parseLength(entry, container);
    }
    const [, condition = '', length = ''] = conditional;
    if (matchesCondition(condition, container)) {
      return parseLength(length, container);
    }
  }
  return undefined;
}

function selectCandidate({ srcSet, sizes }: ImageSet, pageWidth: number): ImageCandidate {
  const size =
    sizes === undefined || typeof sizes === 'number' ? sizes : parseSizes(sizes, pageWidth);
  const target = size || pageWidth;
  const sorted = srcSet.toSorted((a, b) => a.width - b.width);
  return sorted.find(({ width }) => width >= target) ?? sorted.at(-1) ?? srcSet[0];
}

function isSet(src: ImageSrc): src is ImageSet {
  return typeof src === 'object' && 'srcSet' in src;
}

export function sourceOf(src: ImageSrc, pageWidth: number): AssetInput {
  return isSet(src) ? selectCandidate(src, pageWidth).src : src;
}

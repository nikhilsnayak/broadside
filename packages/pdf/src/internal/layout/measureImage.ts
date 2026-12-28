// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/image/measureImage.ts

import { Edge, type MeasureFunction, MeasureMode } from '#yoga';

import { extraMargin } from './box.ts';
import type { BuiltImage } from './built.ts';

const safetyHeight = 10;

export function measureImage(
  { yogaNode, node: { image, clearance } }: BuiltImage,
  pageArea: number,
): MeasureFunction {
  return (...constraints) => {
    const [width, widthMode, height, heightMode] = constraints;
    const ratio = image.width / image.height;
    const margins = yogaNode.getComputedMargin(Edge.Top) + yogaNode.getComputedMargin(Edge.Bottom);
    const area = pageArea - margins + extraMargin(clearance) - safetyHeight;
    if (widthMode === MeasureMode.Exactly && heightMode === MeasureMode.Undefined) {
      return { width, height: Math.min(area, width / ratio) };
    }
    if (
      heightMode === MeasureMode.Exactly &&
      (widthMode === MeasureMode.AtMost || widthMode === MeasureMode.Undefined)
    ) {
      return { width: Math.min(height * ratio, width), height };
    }
    if (widthMode === MeasureMode.Exactly && heightMode === MeasureMode.AtMost) {
      return { width, height: Math.min(height, area, width / ratio) };
    }
    if (widthMode === MeasureMode.AtMost && heightMode === MeasureMode.AtMost) {
      return ratio > 1
        ? { width, height: Math.min(width / ratio, height) }
        : { width: Math.min(height * ratio, width), height };
    }
    return { width, height };
  };
}

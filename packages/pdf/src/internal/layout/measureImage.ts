// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/image/measureImage.ts

import { type MeasureFunction, MeasureMode } from '#yoga';

import type { BuiltImage } from './built.ts';
import { spacing } from './computedBox.ts';

const safetyHeight = 10;

export function measureImage(built: BuiltImage, pageArea: number): MeasureFunction {
  return (...constraints) => {
    const [width, widthMode, height, heightMode] = constraints;
    const ratio = built.node.image.width / built.node.image.height;
    const area =
      pageArea -
      spacing(built, 'margin', 'Top') -
      spacing(built, 'margin', 'Bottom') -
      safetyHeight;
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

// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/utils/resolveObjectFit.ts

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { percent } from '../style/units.ts';
import type { Rect } from '../text/attributedString.ts';

interface Size {
  readonly width: number;
  readonly height: number;
}

type Offset = number | string | undefined;

interface Fitting {
  readonly container: Size;
  readonly image: Size;
  readonly position: { readonly x: Offset; readonly y: Offset };
}

function isFiniteNumber(value: Offset): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function fixedOffset(offset: Offset) {
  return isFiniteNumber(offset) ? offset : 0;
}

function offsetWithin(freeSpace: number, offset: Offset) {
  return isFiniteNumber(offset) ? offset : freeSpace * ((percent(offset) ?? 50) / 100);
}

function fillHeight({ container, image, position }: Fitting): Rect {
  const width = container.height * (image.width / image.height);
  return {
    x: offsetWithin(container.width - width, position.x),
    y: fixedOffset(position.y),
    width,
    height: container.height,
  };
}

function fillWidth({ container, image, position }: Fitting): Rect {
  const height = container.width / (image.width / image.height);
  return {
    x: fixedOffset(position.x),
    y: offsetWithin(container.height - height, position.y),
    width: container.width,
    height,
  };
}

function naturalSize({ container, image, position }: Fitting): Rect {
  return {
    x: offsetWithin(container.width - image.width, position.x),
    y: offsetWithin(container.height - image.height, position.y),
    width: image.width,
    height: image.height,
  };
}

function isWiderThanImage({ container, image }: Fitting) {
  return container.width / container.height > image.width / image.height;
}

function contain(fitting: Fitting) {
  return isWiderThanImage(fitting) ? fillHeight(fitting) : fillWidth(fitting);
}

function cover(fitting: Fitting) {
  return isWiderThanImage(fitting) ? fillWidth(fitting) : fillHeight(fitting);
}

export function objectFit(fit: ResolvedStyle['objectFit'], fitting: Fitting): Rect {
  switch (fit) {
    case 'contain':
      return contain(fitting);
    case 'cover':
      return cover(fitting);
    case 'none':
      return naturalSize(fitting);
    case 'scale-down': {
      const contained = contain(fitting);
      return contained.width < fitting.image.width ? contained : naturalSize(fitting);
    }
    default:
      return {
        x: fixedOffset(fitting.position.x),
        y: fixedOffset(fitting.position.y),
        width: fitting.container.width,
        height: fitting.container.height,
      };
  }
}

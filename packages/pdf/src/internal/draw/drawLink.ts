// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/operations/setLink.ts,
//   packages/render/src/utils/resolveHitSlop.ts

import type { HitSlop } from '../../Pdf.ts';
import type { Laid } from '../layout/laid.ts';
import type { Canvas } from './canvas.ts';

export function resolveHitSlop(hitSlop: HitSlop | undefined) {
  if (!hitSlop) {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }
  if (typeof hitSlop === 'number') {
    return { top: hitSlop, bottom: hitSlop, left: hitSlop, right: hitSlop };
  }
  const { top = 0, bottom = 0, left = 0, right = 0 } = hitSlop;
  return { top, bottom, left, right };
}

export function drawLink(ctx: Canvas, { box, meta: { link } }: Laid) {
  if (!link?.target) {
    return;
  }
  const slop = resolveHitSlop(link.hitSlop);
  const area = {
    x: box.left - slop.left,
    y: box.top - slop.top,
    width: box.width + slop.left + slop.right,
    height: box.height + slop.top + slop.bottom,
  };
  ctx.link(area, link.target);
}

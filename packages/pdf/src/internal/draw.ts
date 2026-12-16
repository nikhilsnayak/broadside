// Ported from react-pdf's render (packages/render/src: primitives/renderNode,
// primitives/renderPage, primitives/renderBackground, primitives/renderBorders,
// primitives/renderText, primitives/renderGlyphs, operations/clipNode, operations/transform,
// operations/encodeGlyphs, operations/setLink, operations/setDestination, utils/resolveHitSlop,
// primitives/renderDebug), MIT License, Copyright (c) 2017-present
// Diego Muracciole, and pdfkit's vector, color, font and text operators
// annotations and image placement (lib/mixins/vector.js, lib/mixins/color.js,
// lib/mixins/fonts.js, lib/mixins/text.js, lib/mixins/annotations.js, lib/mixins/images.js,
// lib/document.js), MIT
// License, Copyright (c) 2014 Devon Govett.

import type { HitSlop } from '../Pdf.ts';
import { black, parseColor } from './color.ts';
import type { Color } from './color.ts';
import { helvetica } from './font.ts';
import type { Font, FontProgram, Glyph, Position } from './font.ts';
import { objectFit } from './image/fit.ts';
import type { Orientation } from './image/jpeg.ts';
import type { LoadedImage } from './images.ts';
import type { Box, Laid, LaidImage, LaidPage, LaidText, LaidView, Point, Radii } from './layout.ts';
import { number } from './object.ts';
import type { Transform } from './style.ts';
import { objectReplacementCode } from './text/run.ts';
import type { Attachment, MeasuredRun } from './text/run.ts';
import type { DecorationLine, Rect, TextLine } from './text/string.ts';
import type { Destination, ImageName, ImageObjects, Page, PageObject } from './writer.ts';

const kappa = 4 * ((Math.sqrt(2) - 1) / 3);

const points = (...values: ReadonlyArray<number>) => values.map(number).join(' ');

interface NamedFont {
  readonly name: string;
  readonly order: number;
  readonly program: FontProgram;
}

interface Shared {
  readonly opacities: Map<string, string>;
  readonly fonts: Map<Font, NamedFont>;
  readonly images: Map<ImageObjects, ImageName>;
  embedded: number;
  current: Font;
}

type Matrix = readonly [number, number, number, number, number, number];

const identity: Matrix = [1, 0, 0, 1, 0, 0];

const multiply = ([m0, m1, m2, m3, m4, m5]: Matrix, [a, b, c, d, e, f]: Matrix): Matrix => [
  m0 * a + m2 * b,
  m1 * a + m3 * b,
  m0 * c + m2 * d,
  m1 * c + m3 * d,
  m0 * e + m2 * f + m4,
  m1 * e + m3 * f + m5,
];

const namedFont = (font: Font, order: number): NamedFont => {
  const name = `F${order}`;
  return { name, order, program: font.program(name) };
};

const canvas = (shared: Shared, pageHeight: number) => {
  const { opacities, fonts } = shared;
  const content: Array<string> = [];
  const objects: Array<PageObject> = [];
  const destinations: Array<Destination> = [];
  const used = new Set<string>();
  let ctm: Matrix = [1, 0, 0, -1, 0, pageHeight];
  const stack: Array<Matrix> = [];

  const opacity = (fill: number | undefined, stroke: number | undefined) => {
    const ca = fill === undefined ? undefined : Math.max(0, Math.min(1, fill));
    const CA = stroke === undefined ? undefined : Math.max(0, Math.min(1, stroke));
    const key = `${ca}_${CA}`;
    let name = opacities.get(key);
    if (name === undefined) {
      name = `Gs${opacities.size + 1}`;
      opacities.set(key, name);
    }
    if (!used.has(name)) {
      used.add(name);
      objects.push({ category: 'ExtGState', name, value: { Type: 'ExtGState', ca, CA } });
    }
    content.push(`/${name} gs`);
  };

  const color = ({ rgb }: Color, stroke: boolean) => {
    content.push(
      `/DeviceRGB ${stroke ? 'CS' : 'cs'}`,
      `${rgb.map((channel) => channel / 255).join(' ')} ${stroke ? 'SCN' : 'scn'}`,
    );
  };

  const transform = (...matrix: Matrix) => {
    const [a, b, c, d, e, f] = matrix;
    if (!(a === 1 && b === 0 && c === 0 && d === 1 && e === 0 && f === 0)) {
      ctm = multiply(ctm, matrix);
      content.push(`${points(...matrix)} cm`);
    }
  };

  const rectOf = (x: number, y: number, w: number, h: number) => {
    const [m0, m1, m2, m3, m4, m5] = ctm;
    const ox = m0 * x + m2 * y + m4;
    const oy = m1 * x + m3 * y + m5;
    const wx = m0 * w;
    const wy = m1 * w;
    const hx = m2 * h;
    const hy = m3 * h;
    return [
      ox + (wx < 0 ? wx : 0) + (hx < 0 ? hx : 0),
      oy + (wy < 0 ? wy : 0) + (hy < 0 ? hy : 0),
      ox + (wx > 0 ? wx : 0) + (hx > 0 ? hx : 0),
      oy + (wy > 0 ? wy : 0) + (hy > 0 ? hy : 0),
    ] as const;
  };

  return {
    content,
    objects,
    destinations,
    pageHeight,
    link: (x: number, y: number, width: number, height: number, target: string) => {
      const name = /^#.+/.test(target) ? target.slice(1) : undefined;
      objects.push({
        category: 'Annotation',
        rect: rectOf(x, y, width, height),
        action: name === undefined ? { S: 'URI', URI: target } : { S: 'GoTo', D: name },
      });
    },
    embed: (image: ImageObjects): ImageName => {
      const known = shared.images.get(image);
      if (known !== undefined) {
        return known;
      }
      const name = `I${++shared.embedded}` as ImageName;
      shared.images.set(image, name);
      objects.push({ category: 'EmbedImage', name, objects: image });
      return name;
    },
    useImage: (name: ImageName) => {
      objects.push({ category: 'UseImage', name });
      content.push(`/${name} Do`);
    },
    destination: (name: string, left: number, top: number) =>
      destinations.push({ name, left, top: pageHeight - top }),
    raw: (line: string) => content.push(line),
    currentFont: () => shared.current,
    font: (font: Font) => {
      shared.current = font;
      const named = fonts.get(font) ?? namedFont(font, fonts.size + 1);
      fonts.set(font, named);
      if (!used.has(named.name)) {
        used.add(named.name);
        objects.push({ category: 'Font', ...named });
      }
      return named;
    },
    save: () => {
      stack.push(ctm);
      content.push('q');
    },
    restore: () => {
      ctm = stack.pop() ?? identity;
      content.push('Q');
    },
    transform,
    translate: (x: number, y: number) => transform(1, 0, 0, 1, x, y),
    moveTo: (x: number, y: number) => content.push(`${points(x, y)} m`),
    lineTo: (x: number, y: number) => content.push(`${points(x, y)} l`),
    bezierCurveTo: (a: number, b: number, c: number, d: number, x: number, y: number) =>
      content.push(`${points(a, b, c, d, x, y)} c`),
    rect: (x: number, y: number, width: number, height: number) =>
      content.push(`${points(x, y, width, height)} re`),
    closePath: () => content.push('h'),
    clip: () => content.push('W n'),
    fill: () => content.push('f'),
    stroke: () => content.push('S'),
    lineWidth: (width: number) => content.push(`${points(width)} w`),
    dash: (length: number, space: number) => {
      if (!(Number.isFinite(length) && length > 0 && Number.isFinite(space) && space > 0)) {
        throw new Error(`dash(${length}) invalid, lengths must be numeric and greater than zero`);
      }
      content.push(`[${points(length, space)}] 0 d`);
    },
    undash: () => content.push('[] 0 d'),
    fillColor: (value: Color) => color(value, false),
    strokeColor: (value: Color) => color(value, true),
    opacity: (value: number) => opacity(value, value),
    fillOpacity: (value: number) => opacity(value, undefined),
    strokeOpacity: (value: number) => opacity(undefined, value),
  };
};

type Canvas = ReturnType<typeof canvas>;

const clip = (ctx: Canvas, { top, left, width, height }: Box, r: Radii) => {
  const ctr = r.topRight * (1 - kappa);
  const cbr = r.bottomRight * (1 - kappa);
  const cbl = r.bottomLeft * (1 - kappa);
  const ctl = r.topLeft * (1 - kappa);
  ctx.moveTo(left + r.topRight, top);
  ctx.lineTo(left + width - r.topRight, top);
  ctx.bezierCurveTo(
    left + width - ctr,
    top,
    left + width,
    top + ctr,
    left + width,
    top + r.topRight,
  );
  ctx.lineTo(left + width, top + height - r.bottomRight);
  ctx.bezierCurveTo(
    left + width,
    top + height - cbr,
    left + width - cbr,
    top + height,
    left + width - r.bottomRight,
    top + height,
  );
  ctx.lineTo(left + r.bottomLeft, top + height);
  ctx.bezierCurveTo(
    left + cbl,
    top + height,
    left,
    top + height - cbl,
    left,
    top + height - r.bottomLeft,
  );
  ctx.lineTo(left, top + r.topLeft);
  ctx.bezierCurveTo(left, top + ctl, left + ctl, top, left + r.topLeft, top);
  ctx.closePath();
  ctx.clip();
};

const transforms = (
  ctx: Canvas,
  operations: ReadonlyArray<Transform>,
  { left: x, top: y }: Point,
) => {
  for (const { operation, value } of operations) {
    switch (operation) {
      case 'scale': {
        const [sx, sy] = value;
        ctx.transform(sx, 0, 0, sy, x - sx * x, y - sy * y);
        break;
      }
      case 'rotate': {
        const [angle, cx, cy] = value;
        const rad = (angle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        ctx.translate(cx, cy);
        ctx.transform(cos, sin, -sin, cos, x - (x * cos - y * sin), y - (x * sin + y * cos));
        ctx.translate(-cx, -cy);
        break;
      }
      case 'translate': {
        ctx.translate(...value);
        break;
      }
      case 'skew': {
        const tanx = Math.tan((value[0] * Math.PI) / 180);
        const tany = Math.tan((value[1] * Math.PI) / 180);
        ctx.transform(1, tany, tanx, 1, x - (x + tanx * y), y - (y + tany * x));
        break;
      }
      case 'matrix':
        ctx.transform(...value);
        break;
    }
  }
};

const background = (ctx: Canvas, { style, box, radii }: Laid) => {
  const color = style.backgroundColor;
  if (color === undefined) {
    return;
  }
  ctx.save();
  clip(ctx, box, radii);
  ctx.fillOpacity(Math.min(color.opacity, style.opacity ?? 1));
  ctx.fillColor(color);
  ctx.rect(box.left, box.top, box.width, box.height);
  ctx.fill();
  ctx.restore();
};

const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;
type Side = (typeof sides)[number];

interface Edge {
  readonly color: Color;
  readonly opacity: number;
  readonly width: number;
  readonly style: string;
}

type Edges = Readonly<Record<Side, Edge>>;

const strokeEdge = (ctx: Canvas, edge: Edge, widths: ReadonlyArray<number>) => {
  ctx.strokeOpacity(edge.opacity);
  ctx.strokeColor(edge.color);
  ctx.lineWidth(Math.max(...widths) * 2);
  if (edge.style === 'dashed') {
    ctx.dash(edge.width * 2, edge.width * 1.2);
  } else if (edge.style === 'dotted') {
    ctx.dash(edge.width, edge.width * 1.2);
  }
  ctx.stroke();
  ctx.undash();
};

const join = (
  ctx: Canvas,
  start: readonly [number, number],
  corners: ReadonlyArray<readonly [number, number]>,
) => {
  ctx.moveTo(...start);
  for (const corner of corners) {
    ctx.lineTo(...corner);
  }
  ctx.closePath();
  ctx.clip();
};

const borderTop = (ctx: Canvas, { top, left, width, height }: Box, edges: Edges, r: Radii) => {
  const [t, rw, lw] = [edges.Top.width, edges.Right.width, edges.Left.width];
  const { topRight: rtr, topLeft: rtl } = r;
  ctx.moveTo(left + rtl, top);
  ctx.lineTo(left + width - rtr, top);
  const c0 = rtr * (1 - kappa);
  ctx.bezierCurveTo(left + width - c0, top, left + width, top + c0, left + width, top + rtr);
  const topRightY = top + Math.max(t, rtr);
  ctx.lineTo(left + width, topRightY);
  ctx.lineTo(left + width - rw, topRightY);
  const innerTopRightX = Math.max(rtr - rw, 0);
  const c1 = innerTopRightX * (1 - kappa);
  const c2 = Math.max(rtr - t, 0) * (1 - kappa);
  ctx.bezierCurveTo(
    left + width - rw,
    top + t + c2,
    left + width - rw - c1,
    top + t,
    left + width - rw - innerTopRightX,
    top + t,
  );
  ctx.lineTo(left + Math.max(rtl, lw), top + t);
  const c3 = Math.max(rtl - lw, 0) * (1 - kappa);
  const c4 = Math.max(rtl - t, 0) * (1 - kappa);
  const topLeftY = top + Math.max(t, rtl);
  ctx.bezierCurveTo(left + lw + c3, top + t, left + lw, top + t + c4, left + lw, topLeftY);
  ctx.lineTo(left, topLeftY);
  ctx.lineTo(left, top + rtl);
  const c5 = rtl * (1 - kappa);
  ctx.bezierCurveTo(left, top + c5, left + c5, top, left + rtl, top);
  ctx.closePath();
  ctx.clip();
  if (rw) {
    join(
      ctx,
      [left + width / 2, (-t / rw) * (-width / 2) + top],
      [
        [left + width, top],
        [left, top],
        [left, top + height],
      ],
    );
  }
  if (lw) {
    join(
      ctx,
      [left + width / 2, (-t / lw) * (-width / 2) + top],
      [
        [left, top],
        [left + width, top],
        [left + width, top + height],
      ],
    );
  }
  const f0 = rtl * (1 - kappa);
  const f1 = rtr * (1 - kappa);
  ctx.moveTo(left, top + Math.max(rtl, t));
  ctx.bezierCurveTo(left, top + f0, left + f0, top, left + rtl, top);
  ctx.lineTo(left + width - rtr, top);
  ctx.bezierCurveTo(left + width - f1, top, left + width, top + f1, left + width, top + rtr);
  strokeEdge(ctx, edges.Top, [rw, t, lw]);
};

const borderRight = (ctx: Canvas, { top, left, width, height }: Box, edges: Edges, r: Radii) => {
  const [t, rw, b] = [edges.Top.width, edges.Right.width, edges.Bottom.width];
  const { topRight: rtr, bottomRight: rbr } = r;
  ctx.moveTo(left + width, top + rtr);
  ctx.lineTo(left + width, top + height - rbr);
  const c0 = rbr * (1 - kappa);
  ctx.bezierCurveTo(
    left + width,
    top + height - c0,
    left + width - c0,
    top + height,
    left + width - rbr,
    top + height,
  );
  const bottomX = left + width - Math.max(rw, rbr);
  ctx.lineTo(bottomX, top + height);
  ctx.lineTo(bottomX, top + height - b);
  const c1 = Math.max(rbr - rw, 0) * (1 - kappa);
  const c2 = Math.max(rbr - b, 0) * (1 - kappa);
  ctx.bezierCurveTo(
    left + width - rw - c1,
    top + height - b,
    left + width - rw,
    top + height - b - c2,
    left + width - rw,
    top + height - Math.max(rbr, b),
  );
  ctx.lineTo(left + width - rw, top + Math.max(rtr, t));
  const c3 = Math.max(rtr - rw, 0) * (1 - kappa);
  const c4 = Math.max(rtr - t, 0) * (1 - kappa);
  const topX = left + width - Math.max(rtr, rw);
  ctx.bezierCurveTo(
    left + width - rw,
    top + t + c4,
    left + width - rw - c3,
    top + t,
    topX,
    top + t,
  );
  ctx.lineTo(topX, top);
  ctx.lineTo(left + width - rtr, top);
  const c5 = rtr * (1 - kappa);
  ctx.bezierCurveTo(left + width - c5, top, left + width, top + c5, left + width, top + rtr);
  ctx.closePath();
  ctx.clip();
  if (t) {
    join(
      ctx,
      [left + width / 2, (-t / rw) * (-width / 2) + top],
      [
        [left + width, top],
        [left + width, top + height],
        [left, top + height],
      ],
    );
  }
  if (b) {
    join(
      ctx,
      [left + width / 2, (b / rw) * (-width / 2) + top + height],
      [
        [left + width, top + height],
        [left + width, top],
        [left, top],
      ],
    );
  }
  const f0 = rbr * (1 - kappa);
  const f1 = rtr * (1 - kappa);
  ctx.moveTo(left + width - rtr, top);
  ctx.bezierCurveTo(left + width - f1, top, left + width, top + f1, left + width, top + rtr);
  ctx.lineTo(left + width, top + height - rbr);
  ctx.bezierCurveTo(
    left + width,
    top + height - f0,
    left + width - f0,
    top + height,
    left + width - rbr,
    top + height,
  );
  strokeEdge(ctx, edges.Right, [rw, t, b]);
};

const borderBottom = (ctx: Canvas, { top, left, width, height }: Box, edges: Edges, r: Radii) => {
  const [b, rw, lw] = [edges.Bottom.width, edges.Right.width, edges.Left.width];
  const { bottomLeft: rbl, bottomRight: rbr } = r;
  ctx.moveTo(left + width - rbr, top + height);
  ctx.lineTo(left + rbl, top + height);
  const c0 = rbl * (1 - kappa);
  ctx.bezierCurveTo(left + c0, top + height, left, top + height - c0, left, top + height - rbl);
  const bottomLeftY = top + height - Math.max(b, rbl);
  ctx.lineTo(left, bottomLeftY);
  ctx.lineTo(left + lw, bottomLeftY);
  const innerBottomLeftX = Math.max(rbl - lw, 0);
  const c1 = innerBottomLeftX * (1 - kappa);
  const c2 = Math.max(rbl - b, 0) * (1 - kappa);
  ctx.bezierCurveTo(
    left + lw,
    top + height - b - c2,
    left + lw + c1,
    top + height - b,
    left + lw + innerBottomLeftX,
    top + height - b,
  );
  ctx.lineTo(left + width - Math.max(rbr, rw), top + height - b);
  const c3 = Math.max(rbr - rw, 0) * (1 - kappa);
  const c4 = Math.max(rbr - b, 0) * (1 - kappa);
  const bottomRightY = top + height - Math.max(b, rbr);
  ctx.bezierCurveTo(
    left + width - rw - c3,
    top + height - b,
    left + width - rw,
    top + height - b - c4,
    left + width - rw,
    bottomRightY,
  );
  ctx.lineTo(left + width, bottomRightY);
  ctx.lineTo(left + width, top + height - rbr);
  const c5 = rbr * (1 - kappa);
  ctx.bezierCurveTo(
    left + width,
    top + height - c5,
    left + width - c5,
    top + height,
    left + width - rbr,
    top + height,
  );
  ctx.closePath();
  ctx.clip();
  if (rw) {
    join(
      ctx,
      [left + width / 2, (b / rw) * (-width / 2) + top + height],
      [
        [left + width, top + height],
        [left, top + height],
        [left, top],
      ],
    );
  }
  if (lw) {
    join(
      ctx,
      [left + width / 2, (-b / lw) * (width / 2) + top + height],
      [
        [left, top + height],
        [left + width, top + height],
        [left + width, top],
      ],
    );
  }
  const f0 = rbl * (1 - kappa);
  const f1 = rbr * (1 - kappa);
  ctx.moveTo(left + width, top + height - rbr);
  ctx.bezierCurveTo(
    left + width,
    top + height - f1,
    left + width - f1,
    top + height,
    left + width - rbr,
    top + height,
  );
  ctx.lineTo(left + rbl, top + height);
  ctx.bezierCurveTo(left + f0, top + height, left, top + height - f0, left, top + height - rbl);
  strokeEdge(ctx, edges.Bottom, [b, rw, lw]);
};

const borderLeft = (ctx: Canvas, { top, left, width, height }: Box, edges: Edges, r: Radii) => {
  const [t, lw, b] = [edges.Top.width, edges.Left.width, edges.Bottom.width];
  const { bottomLeft: rbl, topLeft: rtl } = r;
  ctx.moveTo(left, top + height - rbl);
  ctx.lineTo(left, top + rtl);
  const c0 = rtl * (1 - kappa);
  ctx.bezierCurveTo(left, top + c0, left + c0, top, left + rtl, top);
  const topLeftX = left + Math.max(lw, rtl);
  ctx.lineTo(topLeftX, top);
  ctx.lineTo(topLeftX, top + t);
  const c1 = Math.max(rtl - lw, 0) * (1 - kappa);
  const c2 = Math.max(rtl - t, 0) * (1 - kappa);
  ctx.bezierCurveTo(
    left + lw + c1,
    top + t,
    left + lw,
    top + t + c2,
    left + lw,
    top + Math.max(rtl, t),
  );
  ctx.lineTo(left + lw, top + height - Math.max(rbl, b));
  const c3 = Math.max(rbl - lw, 0) * (1 - kappa);
  const c4 = Math.max(rbl - b, 0) * (1 - kappa);
  const bottomLeftX = left + Math.max(rbl, lw);
  ctx.bezierCurveTo(
    left + lw,
    top + height - b - c4,
    left + lw + c3,
    top + height - b,
    bottomLeftX,
    top + height - b,
  );
  ctx.lineTo(bottomLeftX, top + height);
  ctx.lineTo(left + rbl, top + height);
  const c5 = rbl * (1 - kappa);
  ctx.bezierCurveTo(left + c5, top + height, left, top + height - c5, left, top + height - rbl);
  ctx.closePath();
  ctx.clip();
  if (b) {
    join(
      ctx,
      [left + width / 2, (-b / lw) * (width / 2) + top + height],
      [
        [left, top + height],
        [left, top],
        [left + width, top],
      ],
    );
  }
  if (t) {
    join(
      ctx,
      [left + width / 2, (-t / lw) * (-width / 2) + top],
      [
        [left, top],
        [left, top + height],
        [left + width, top + height],
      ],
    );
  }
  const f0 = rbl * (1 - kappa);
  const f1 = rtl * (1 - kappa);
  ctx.moveTo(left + rbl, top + height);
  ctx.bezierCurveTo(left + f0, top + height, left, top + height - f0, left, top + height - rbl);
  ctx.lineTo(left, top + rtl);
  ctx.bezierCurveTo(left, top + f1, left + f1, top, left + rtl, top);
  strokeEdge(ctx, edges.Left, [lw, t, b]);
};

const borderSides = { Top: borderTop, Right: borderRight, Bottom: borderBottom, Left: borderLeft };

const borders = (ctx: Canvas, { style, box, radii }: Laid) => {
  const widths: Readonly<Record<Side, number>> = {
    Top: box.borderTopWidth,
    Right: box.borderRightWidth,
    Bottom: box.borderBottomWidth,
    Left: box.borderLeftWidth,
  };
  if (!sides.some((side) => widths[side])) {
    return;
  }
  const opacity = style.opacity ?? 1;
  const edge = (side: Side): Edge => {
    const color = style[`border${side}Color`] ?? black;
    return {
      color,
      opacity: Math.min(color.opacity, opacity),
      width: widths[side],
      style: style[`border${side}Style`] ?? 'solid',
    };
  };
  const edges: Edges = {
    Top: edge('Top'),
    Right: edge('Right'),
    Bottom: edge('Bottom'),
    Left: edge('Left'),
  };
  ctx.save();
  for (const side of sides) {
    if (widths[side]) {
      ctx.save();
      borderSides[side](ctx, box, edges, radii);
      ctx.restore();
    }
  }
  ctx.restore();
};

const glyphs = (
  ctx: Canvas,
  font: Font,
  size: number,
  drawn: ReadonlyArray<Glyph>,
  positions: ReadonlyArray<Position>,
  at: { readonly x: number; readonly y: number } = { x: 0, y: ctx.pageHeight },
) => {
  const { name, program } = ctx.font(font);
  const encoded = drawn.map(program.encode);
  const scale = size / 1000;
  const commands: Array<string> = [];
  let { x } = at;
  const { y } = at;
  let last = 0;
  let hadOffset = false;
  ctx.save();
  ctx.transform(1, 0, 0, -1, 0, ctx.pageHeight);
  ctx.raw('BT');
  ctx.raw(`1 0 0 1 ${points(x, y)} Tm`);
  ctx.raw(`/${name} ${points(size)} Tf`);
  const segment = (current: number) => {
    const position = positions[current - 1];
    if (last < current && position !== undefined) {
      const advance = position.xAdvance - position.advanceWidth;
      commands.push(`<${encoded.slice(last, current).join('')}> ${points(-advance)}`);
    }
    last = current;
  };
  const flush = (at: number) => {
    segment(at);
    if (commands.length > 0) {
      ctx.raw(`[${commands.join(' ')}] TJ`);
      commands.length = 0;
    }
  };
  for (const [index, position] of positions.entries()) {
    if (position.xOffset || position.yOffset) {
      flush(index);
      ctx.raw(`1 0 0 1 ${points(x + position.xOffset * scale, y + position.yOffset * scale)} Tm`);
      flush(index + 1);
      hadOffset = true;
    } else {
      if (hadOffset) {
        ctx.raw(`1 0 0 1 ${points(x, y)} Tm`);
        hadOffset = false;
      }
      if (position.xAdvance - position.advanceWidth !== 0) {
        segment(index + 1);
      }
    }
    x += position.xAdvance * scale;
  }
  flush(positions.length);
  ctx.raw('ET');
  ctx.restore();
};

const attachment = (ctx: Canvas, { width, height, image: loaded }: Attachment) => {
  ctx.translate(-width, -height);
  const ratio = loaded.width / loaded.height;
  const [w, h] = ratio > width / height ? [width, width / ratio] : [height * ratio, height];
  place(ctx, ctx.embed(loaded.objects), loaded.orientation, {
    x: width / 2 - w / 2,
    y: height - h,
    width: w,
    height: h,
  });
};

const attachments = (ctx: Canvas, target: MeasuredRun, font: Font): ReadonlyArray<Glyph> => {
  const drawn = [...target.glyphs];
  ctx.save();
  const space = font.glyph(0x20);
  const replacement = font.glyph(objectReplacementCode);
  let advance = 0;
  for (const [index, glyph] of target.glyphs.entries()) {
    const position = target.positions[index];
    advance += position?.xAdvance || 0;
    if (glyph.id === replacement.id && target.attributes.attachment) {
      ctx.translate(advance, position?.yOffset || 0);
      attachment(ctx, target.attributes.attachment);
      drawn[index] = space;
      advance = 0;
    }
  }
  ctx.restore();
  return drawn;
};

const run = (ctx: Canvas, target: MeasuredRun) => {
  const font = target.attributes.font?.[0];
  if (font === undefined) {
    return;
  }
  const size = target.attributes.fontSize ?? 12;
  const color = target.attributes.color ?? black;
  ctx.fillColor(color);
  ctx.fillOpacity(target.attributes.opacity ?? color.opacity);
  const { link } = target.attributes;
  if (link) {
    ctx.link(0, -target.height - target.descent, target.xAdvance, target.height, link);
  }
  const drawn = attachments(ctx, target, font);
  const scale = 1000 / size;
  glyphs(
    ctx,
    font,
    size,
    drawn,
    target.positions.map((position, index) => ({
      xAdvance: position.xAdvance * scale,
      yAdvance: position.yAdvance * scale,
      xOffset: position.xOffset,
      yOffset: position.yOffset,
      advanceWidth: (drawn[index]?.advanceWidth ?? 0) * (1000 / font.unitsPerEm),
    })),
  );
  ctx.translate(target.xAdvance, 0);
};

const runBackground = (ctx: Canvas, rect: Rect, color: Color) => {
  ctx.save();
  ctx.fillOpacity(color.opacity);
  ctx.rect(rect.x, rect.y, rect.width, rect.height);
  ctx.fillColor(color);
  ctx.fill();
  ctx.restore();
};

const decorationLine = (ctx: Canvas, line: DecorationLine) => {
  const color = line.color ?? black;
  const { x, y, width, height } = line.rect;
  ctx.save();
  ctx.lineWidth(height);
  ctx.strokeOpacity(line.opacity ?? color.opacity);
  if (/dashed/.test(line.style)) {
    ctx.dash(3 * height, 3 * height);
  } else if (/dotted/.test(line.style)) {
    ctx.dash(height, height);
  }
  if (/wavy/.test(line.style)) {
    const distance = Math.max(2, height);
    let step = 1.1 * distance;
    const count = Math.floor(width / (2 * step));
    step += (width - count * 2 * step) / count / 2;
    let at = x;
    ctx.moveTo(x, y);
    for (let index = 0; index < count; index += 1) {
      ctx.bezierCurveTo(at + step, y + distance, at + step, y - distance, at + 2 * step, y);
      at += 2 * step;
    }
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + width, y);
    if (/double/.test(line.style)) {
      ctx.moveTo(x, y + height * 2);
      ctx.lineTo(x + width, y + height * 2);
    }
  }
  ctx.strokeColor(color);
  ctx.stroke();
  ctx.restore();
};

const line = (ctx: Canvas, target: TextLine) => {
  const { box } = target;
  const { ascent } = target;
  ctx.save();
  ctx.translate(box.x, box.y + ascent);
  for (const [index, each] of target.runs.entries()) {
    const color = each.attributes.backgroundColor;
    if (color) {
      const overflowRight = index === target.runs.length - 1 ? target.overflowRight : 0;
      runBackground(
        ctx,
        { x: 0, y: -ascent, height: box.height, width: each.xAdvance - overflowRight },
        color,
      );
    }
    run(ctx, each);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(box.x, box.y);
  for (const decoration of target.decorationLines) {
    decorationLine(ctx, decoration);
  }
  ctx.restore();
};

const text = (ctx: Canvas, { box, lines, alignOffset }: LaidText) => {
  const initialY = lines[0]?.box.y ?? 0;
  ctx.save();
  ctx.translate(
    box.left + (box.paddingLeft || 0) - alignOffset,
    box.top + (box.paddingTop || 0) - initialY,
  );
  for (const each of lines) {
    line(ctx, each);
  }
  ctx.restore();
};

const debugColors = {
  content: parseColor('#a1c6e7'),
  padding: parseColor('#c4deb9'),
  margin: parseColor('#f8cca1'),
  slop: parseColor('#d8b4fe'),
  red: parseColor('red'),
};

const circle = (ctx: Canvas, cx: number, cy: number, r: number) => {
  const x = cx - r;
  const y = cy - r;
  const o = r * kappa;
  const xe = x + r * 2;
  const ye = y + r * 2;
  ctx.moveTo(x, cy);
  ctx.bezierCurveTo(x, cy - o, cx - o, y, cx, y);
  ctx.bezierCurveTo(cx + o, y, xe, cy - o, xe, cy);
  ctx.bezierCurveTo(xe, cy + o, cx + o, ye, cx, ye);
  ctx.bezierCurveTo(cx - o, ye, x, cy + o, x, cy);
  ctx.closePath();
};

const fillRects = (
  ctx: Canvas,
  rects: ReadonlyArray<readonly [number, number, number, number]>,
) => {
  for (const rect of rects) {
    ctx.rect(...rect);
    ctx.fill();
  }
};

const label = (ctx: Canvas, value: string, x: number, top: number) => {
  const font = ctx.currentFont();
  const size = 6;
  const { glyphs: shaped, positions } = font.layout(value);
  const dy = (font.ascender / 1000) * size;
  const scale = 1000 / font.unitsPerEm;
  glyphs(
    ctx,
    font,
    size,
    shaped,
    positions.map((position) => ({
      xAdvance: position.xAdvance * scale,
      yAdvance: position.yAdvance * scale,
      xOffset: position.xOffset * scale,
      yOffset: position.yOffset * scale,
      advanceWidth: position.advanceWidth * scale,
    })),
    { x, y: ctx.pageHeight - top - dy },
  );
};

const slopOf = (hitSlop: HitSlop | undefined) => {
  if (!hitSlop) {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }
  if (typeof hitSlop === 'number') {
    return { top: hitSlop, bottom: hitSlop, left: hitSlop, right: hitSlop };
  }
  return {
    top: hitSlop.top ?? 0,
    bottom: hitSlop.bottom ?? 0,
    left: hitSlop.left ?? 0,
    right: hitSlop.right ?? 0,
  };
};

const link = (ctx: Canvas, { box, render }: Laid) => {
  const target = render.link?.target;
  if (!target) {
    return;
  }
  const slop = slopOf(render.link?.hitSlop);
  ctx.link(
    box.left - slop.left,
    box.top - slop.top,
    box.width + slop.left + slop.right,
    box.height + slop.top + slop.bottom,
    target,
  );
};

const debugSlop = (ctx: Canvas, { box, render }: Laid) => {
  const hitSlop = render.link?.hitSlop;
  if (hitSlop === undefined) {
    return;
  }
  const slop = slopOf(hitSlop);
  if (!slop.top && !slop.bottom && !slop.left && !slop.right) {
    return;
  }
  const { left, top, width, height } = box;
  ctx.fillColor(debugColors.slop);
  ctx.opacity(0.35);
  fillRects(ctx, [
    ...(slop.top
      ? [[left - slop.left, top - slop.top, width + slop.left + slop.right, slop.top] as const]
      : []),
    ...(slop.bottom
      ? [[left - slop.left, top + height, width + slop.left + slop.right, slop.bottom] as const]
      : []),
    ...(slop.left ? [[left - slop.left, top, slop.left, height] as const] : []),
    ...(slop.right ? [[left + width, top, slop.right, height] as const] : []),
  ]);
};

const debug = (ctx: Canvas, laid: Laid) => {
  const { box, origin } = laid;
  const { left, top, width, height } = box;
  const { paddingTop, paddingRight, paddingBottom, paddingLeft } = box;
  const { borderTopWidth, borderRightWidth, borderBottomWidth, borderLeftWidth } = box;
  const { marginTop, marginRight, marginBottom, marginLeft } = box;
  const innerWidth = width - paddingRight - paddingLeft - borderLeftWidth - borderRightWidth;
  ctx.save();
  ctx.fillColor(debugColors.content);
  ctx.opacity(0.5);
  fillRects(ctx, [
    [
      left + paddingLeft + borderLeftWidth,
      top + paddingTop + borderTopWidth,
      width - paddingLeft - paddingRight - borderRightWidth - borderLeftWidth,
      height - paddingTop - paddingBottom - borderTopWidth - borderBottomWidth,
    ],
  ]);
  ctx.fillColor(debugColors.padding);
  ctx.opacity(0.5);
  fillRects(ctx, [
    [left + paddingLeft + borderLeftWidth, top + borderTopWidth, innerWidth, paddingTop],
    [
      left + borderLeftWidth,
      top + borderTopWidth,
      paddingLeft,
      height - borderTopWidth - borderBottomWidth,
    ],
    [
      left + width - paddingRight - borderRightWidth,
      top + borderTopWidth,
      paddingRight,
      height - borderTopWidth - borderBottomWidth,
    ],
    [
      left + paddingLeft + borderLeftWidth,
      top + height - paddingBottom - borderBottomWidth,
      innerWidth,
      paddingBottom,
    ],
  ]);
  ctx.fillColor(debugColors.margin);
  ctx.opacity(0.5);
  fillRects(ctx, [
    [left, top - marginTop, width, marginTop],
    [left - marginLeft, top - marginTop, marginLeft, height + marginTop + marginBottom],
    [left + width, top - marginTop, marginRight, height + marginTop + marginBottom],
    [left, top + height, width, marginBottom],
  ]);
  debugSlop(ctx, laid);
  ctx.opacity(1);
  ctx.fillColor(black);
  label(
    ctx,
    `${Math.round(width + marginLeft + marginRight)} x ${Math.round(height + marginTop + marginBottom)}`,
    left - marginLeft,
    Math.max(top - marginTop - 4, 1),
  );
  circle(ctx, origin.left, origin.top, 3);
  ctx.fillColor(debugColors.red);
  ctx.fill();
  circle(ctx, origin.left, origin.top, 5);
  ctx.strokeColor(debugColors.red);
  ctx.stroke();
  ctx.restore();
};

const placements: Readonly<
  Record<Orientation, (x: number, y: number, w: number, h: number) => readonly [Matrix, number]>
> = {
  1: (x, y, w, h) => [[w, 0, 0, -h, x, y + h], 0],
  2: (x, y, w, h) => [[-w, 0, 0, -h, x + w, y + h], 0],
  3: (x, y, w, h) => [[w, 0, 0, -h, x - w, y], 180],
  4: (x, y, w, h) => [[w, 0, 0, h, x, y], 0],
  5: (x, y, w, h) => [[h, 0, 0, w, x, y - w], 90],
  6: (x, y, w, h) => [[h, 0, 0, -w, x, y], 90],
  7: (x, y, w, h) => [[-h, 0, 0, -w, x + h, y], 90],
  8: (x, y, w, h) => [[h, 0, 0, -w, x - h, y + w], -90],
};

const place = (
  ctx: Canvas,
  name: ImageName,
  orientation: Orientation,
  { x, y, width, height }: { x: number; y: number; width: number; height: number },
) => {
  const [matrix, angle] = placements[orientation](x, y, width, height);
  ctx.save();
  if (angle !== 0) {
    const radians = (angle * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    ctx.transform(cos, sin, -sin, cos, x - (x * cos - y * sin), y - (x * sin + y * cos));
  }
  ctx.transform(...matrix);
  ctx.useImage(name);
  ctx.restore();
};

const image = (ctx: Canvas, { style, box, radii }: LaidView | LaidImage, loaded: LoadedImage) => {
  const { paddingTop, paddingRight, paddingBottom, paddingLeft } = box;
  const width = box.width - paddingLeft - paddingRight;
  const height = box.height - paddingTop - paddingBottom;
  ctx.save();
  clip(ctx, box, radii);
  const fit = objectFit(
    style.objectFit,
    width,
    height,
    loaded.width,
    loaded.height,
    style.objectPositionX,
    style.objectPositionY,
  );
  if (fit.width !== 0 && fit.height !== 0) {
    const name = ctx.embed(loaded.objects);
    ctx.fillOpacity(style.opacity ?? 1);
    place(ctx, name, loaded.orientation, {
      x: box.left + paddingLeft + fit.xOffset,
      y: box.top + paddingTop + fit.yOffset,
      width: fit.width,
      height: fit.height,
    });
  }
  ctx.restore();
};

const node = (ctx: Canvas, laid: Laid) => {
  const { style, box, origin, radii } = laid;
  ctx.save();
  if (style.overflow === 'hidden') {
    clip(ctx, box, radii);
  }
  transforms(ctx, style.transform ?? [], origin);
  background(ctx, laid);
  borders(ctx, laid);
  link(ctx, laid);
  if (laid._tag === 'Text') {
    text(ctx, laid);
  } else {
    if (laid._tag === 'Image') {
      image(ctx, laid, laid.image);
    } else if (laid.background !== undefined) {
      image(ctx, laid, laid.background);
    }
    ctx.save();
    ctx.translate(box.left, box.top);
    for (const child of laid._tag === 'View' ? laid.children : []) {
      node(ctx, child);
    }
    ctx.restore();
  }
  if (laid.render.id !== undefined) {
    ctx.destination(laid.render.id, box.left, box.top);
  }
  if (laid.render.debug) {
    debug(ctx, laid);
  }
  ctx.restore();
};

export const drawPages = (pages: ReadonlyArray<LaidPage>): ReadonlyArray<Page> => {
  const shared: Shared = {
    opacities: new Map(),
    fonts: new Map([[helvetica, namedFont(helvetica, 1)]]),
    images: new Map(),
    embedded: 0,
    current: helvetica,
  };
  return pages.map((page) => {
    const ctx = canvas(shared, page.box.height);
    node(ctx, page);
    return {
      size: [page.box.width, page.box.height],
      userUnit: page.dpi / 72,
      content: ctx.content,
      objects: ctx.objects,
      destinations: ctx.destinations,
    };
  });
};

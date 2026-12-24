/**
 * A link styled as a button, padded in Outlook too.
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-email: packages/react-email/src/components/button/button.tsx,
 *   packages/react-email/src/components/button/utils/parse-padding.ts,
 *   packages/react-email/src/components/button/utils/px-to-pt.ts
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';
import { clockwise, resolveSides, type Side } from '../internal/boxSides.ts';
import {
  type Declarations,
  joinDeclarations,
  parseDeclarations,
} from '../internal/declarations.ts';

const hairSpace = '\u200A';
const zeroWidthSpace = '\u200B';

const maxFontWidth = 5;

function toPixels(length: string): number | undefined {
  const match = /^([\d.]+)(px|pt|em|rem|%)$/u.exec(length);
  if (match === null) {
    return /^[+-]?(?:0+(?:\.0+)?|\.0+)$/u.test(length) ? 0 : undefined;
  }
  const [, digits = '', unit] = match;
  const value = Number.parseFloat(digits);
  switch (unit) {
    case 'pt': {
      return (value * 4) / 3;
    }
    case 'em':
    case 'rem': {
      return value * 16;
    }
    case '%': {
      return (value / 100) * 600;
    }
    default: {
      return value;
    }
  }
}

function toPoints(pixels: number): number {
  return (pixels * 3) / 4;
}

type Padding = Readonly<Partial<Record<Side, number>>>;

function paddingInPixels(declarations: Declarations): Padding {
  const padding: Partial<Record<Side, number>> = {};
  for (const [side, length] of resolveSides('padding', declarations, new Map())) {
    const pixels = length === undefined ? undefined : toPixels(length);
    if (pixels !== undefined) {
      padding[side] = pixels;
    }
  }
  return padding;
}

function withPaddingLonghands(declarations: Declarations, padding: Padding): string | undefined {
  const withLonghands = new Map(declarations);
  for (const side of clockwise) {
    const pixels = padding[side];
    if (pixels !== undefined) {
      const length = pixels === 0 ? '0' : `${pixels}px`;
      withLonghands.set(`padding-${side}`, `padding-${side}:${length}`);
    }
  }
  return joinDeclarations(withLonghands);
}

function outlookSpacing(width: number): {
  readonly fontWidth: number;
  readonly spaceCount: number;
} {
  if (width === 0) {
    return { fontWidth: 0, spaceCount: 0 };
  }
  let spaceCount = 1;
  while (width / spaceCount / 2 > maxFontWidth) {
    spaceCount++;
  }
  return { fontWidth: width / spaceCount / 2, spaceCount };
}

/**
 * A button: an `<a>` shown as an inline block, that opens in a new tab and
 * keeps its padding in Outlook. Chain `href`, styles, attributes and
 * children on it, as on `h.a`.
 *
 * **Details**
 *
 * The style starts from `lineHeight: 100%`, `textDecoration: none`,
 * `display: inline-block`, `maxWidth: 100%` and `msoPaddingAlt: 0px`, set
 * when it's called, so the caller's `style` merges into it: a property set
 * again keeps its place, a new one is added after, and `undefined`, `null`,
 * `false` or `""` removes it.
 *
 * Each side of the padding that reads as a `px`, `pt`, `em`, `rem` or `%`
 * length is then also written as a longhand in px, where `em` and `rem` are
 * 16px and `%` is of 600px. The button also adds hidden spacing around its
 * text that only Outlook shows, sized from that padding. A side that doesn't read as one of those lengths, such as
 * `calc(...)`, gets no Outlook spacing.
 *
 * `target` is `"_blank"` unless set with `attr`. The style and then `target`
 * are written after the other attributes.
 *
 * **Gotchas**
 *
 * `attr("style", ...)` replaces the whole style, the defaults included.
 *
 * **Example** (A call to action)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Button } from "@broadside/email/kit"
 *
 * const Confirm = Email.template({ name: "Confirm" }).make({
 *   view: (h) =>
 *     Body(h).children(
 *       Button(h)
 *         .attr("href", "https://example.com/confirm")
 *         .style({ padding: "12px 20px", backgroundColor: "#000", color: "#fff" })
 *         .children("Confirm")
 *     )
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function Button<Msg>(
  h: Pick<Email.Tags<Msg>, 'a' | 'i' | 'span' | 'mso'>,
): Email.Element<Msg, never, 'a'> {
  return h.a
    .style({
      lineHeight: '100%',
      textDecoration: 'none',
      display: 'inline-block',
      maxWidth: '100%',
      msoPaddingAlt: '0px',
    })
    .forward((node) => {
      const { style, target, ...attrs } = node.elementAttrs;
      const declarations = parseDeclarations(style);
      const padding = paddingInPixels(declarations);
      const { bottom, left = 0, right = 0, top = 0 } = padding;
      const before = outlookSpacing(left);
      const after = outlookSpacing(right);
      return h.a
        .attrs({
          ...attrs,
          style: withPaddingLonghands(declarations, padding),
          target: target ?? '_blank',
        })
        .children(
          h.span(
            h.mso(
              h.i
                .style({
                  msoFontWidth: `${before.fontWidth * 100}%`,
                  msoTextRaise: `${toPoints(top + (bottom ?? 0))}px`,
                })
                .attr('hidden', '')
                .children(hairSpace.repeat(before.spaceCount)),
            ),
          ),
          h.span
            .style({
              maxWidth: '100%',
              display: 'inline-block',
              lineHeight: '120%',
              msoPaddingAlt: '0px',
              msoTextRaise: bottom === undefined ? undefined : toPoints(bottom),
            })
            .children(...View.build(node, []).children),
          h.span(
            h.mso(
              h.i
                .style({ msoFontWidth: `${after.fontWidth * 100}%` })
                .attr('hidden', '')
                .children(hairSpace.repeat(after.spaceCount) + zeroWidthSpace),
            ),
          ),
        );
    });
}

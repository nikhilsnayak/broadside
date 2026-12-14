/**
 * A link styled as a button, padded in Outlook too.
 *
 * Ported from react-email's `Button` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';
import { join, parse } from '../internal/style.ts';

type Side = 'top' | 'right' | 'bottom' | 'left';

const sides: ReadonlyArray<Side> = ['top', 'right', 'bottom', 'left'];

const pixels = (token: string): number | undefined => {
  const match = /^([\d.]+)(px|pt|em|rem|%)$/u.exec(token);
  if (match === null) {
    return /^[+-]?(?:0+(?:\.0+)?|\.0+)$/u.test(token) ? 0 : undefined;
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
};

const tokens = (value: string): ReadonlyArray<string> => {
  const out: Array<string> = [];
  let token = '';
  let depth = 0;
  for (const char of value) {
    if (char === '(') {
      depth++;
    } else if (char === ')' && depth > 0) {
      depth--;
    }
    if (char.trim() === '' && depth === 0) {
      if (token !== '') {
        out.push(token);
        token = '';
      }
    } else {
      token += char;
    }
  }
  return token === '' ? out : [...out, token];
};

const shorthand = (value: string): ReadonlyArray<readonly [Side, number | undefined]> => {
  const [top, right, bottom, left, ...rest] = tokens(value);
  if (top === undefined || rest.length > 0) {
    return sides.map((side) => [side, undefined] as const);
  }
  return [
    ['top', pixels(top)],
    ['right', pixels(right ?? top)],
    ['bottom', pixels(bottom ?? top)],
    ['left', pixels(left ?? right ?? top)],
  ];
};

const padding = (declarations: ReadonlyMap<string, string>): Map<Side, number | undefined> => {
  const out = new Map<Side, number | undefined>();
  for (const [property, declaration] of declarations) {
    const value = declaration.slice(declaration.indexOf(':') + 1).trim();
    if (property === 'padding') {
      for (const [side, length] of shorthand(value)) {
        out.set(side, length);
      }
    } else {
      const side = sides.find((name) => property === `padding-${name}`);
      if (side !== undefined) {
        out.set(side, pixels(value));
      }
    }
  }
  return out;
};

const spaces = (width: number): readonly [number, number] => {
  if (width === 0) {
    return [0, 0];
  }
  let count = 1;
  while (width / count / 2 > 5) {
    count++;
  }
  return [width / count / 2, count];
};

const points = (px: number | undefined): number | undefined =>
  px === undefined ? undefined : (px * 3) / 4;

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
 * import { Schema } from "effect"
 *
 * const Confirm = Email.component({
 *   name: "Confirm",
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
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
export const Button = <Msg>(
  h: Pick<Email.Tags<Msg>, 'a' | 'i' | 'span' | 'mso'>,
): Email.Element<Msg, never, 'a'> =>
  h.a
    .style({
      lineHeight: '100%',
      textDecoration: 'none',
      display: 'inline-block',
      maxWidth: '100%',
      msoPaddingAlt: '0px',
    })
    .forward((node) => {
      const { style, target, ...attrs } = node.elementAttrs;
      const declarations = parse(style);
      const sizes = padding(declarations);
      for (const side of sides) {
        const length = sizes.get(side);
        if (length !== undefined) {
          declarations.set(
            `padding-${side}`,
            `padding-${side}:${length === 0 ? '0' : `${length}px`}`,
          );
        }
      }
      const [top = 0, right = 0, bottom = 0, left = 0] = sides.map((side) => sizes.get(side));
      const [leftWidth, leftCount] = spaces(left);
      const [rightWidth, rightCount] = spaces(right);
      return h.a
        .attrs({ ...attrs, style: join(declarations), target: target ?? '_blank' })
        .children(
          h.span(
            h.mso(
              h.i
                .style({
                  msoFontWidth: `${leftWidth * 100}%`,
                  msoTextRaise: `${((top + bottom) * 3) / 4}px`,
                })
                .attr('hidden', '')
                .children(' '.repeat(leftCount)),
            ),
          ),
          h.span
            .style({
              maxWidth: '100%',
              display: 'inline-block',
              lineHeight: '120%',
              msoPaddingAlt: '0px',
              msoTextRaise: points(sizes.get('bottom')),
            })
            .children(...View.build(node, []).children),
          h.span(
            h.mso(
              h.i
                .style({ msoFontWidth: `${rightWidth * 100}%` })
                .attr('hidden', '')
                .children(`${' '.repeat(rightCount)}​`),
            ),
          ),
        );
    });

/**
 * A paragraph: 14px text on a 24px line, 16px above and below.
 *
 * Ported from react-email's `Text` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';
import { memoize } from '../internal/cache.ts';
import { join, parse } from '../internal/style.ts';

type Side = 'top' | 'right' | 'bottom' | 'left';

const valueOf = (declaration: string): string =>
  declaration.slice(declaration.indexOf(':') + 1).trim();

const shorthand = (value: string): ReadonlyArray<readonly [Side, string | undefined]> => {
  const [a, b, c, d, ...rest] = value.split(/\s+/u);
  if (a === undefined || rest.length > 0) {
    return [
      ['top', undefined],
      ['bottom', undefined],
      ['left', undefined],
      ['right', undefined],
    ];
  }
  if (b === undefined) {
    return [
      ['top', a],
      ['bottom', a],
      ['left', a],
      ['right', a],
    ];
  }
  return [
    ['top', a],
    ['right', b],
    ['bottom', c ?? a],
    ['left', d ?? b],
  ];
};

const margins = (declarations: ReadonlyMap<string, string>): Map<Side, string | undefined> => {
  let result = new Map<Side, string | undefined>([
    ['top', declarations.has('margin-top') ? undefined : '16px'],
    ['right', undefined],
    ['bottom', declarations.has('margin-bottom') ? undefined : '16px'],
    ['left', undefined],
  ]);
  for (const [property, declaration] of declarations) {
    const value = valueOf(declaration);
    if (property === 'margin') {
      result = new Map(shorthand(value));
    } else if (property.startsWith('margin-')) {
      const side = property.slice('margin-'.length);
      if (side === 'top' || side === 'right' || side === 'bottom' || side === 'left') {
        result.set(side, value);
      }
    }
  }
  return result;
};

const withMargins = memoize((style) => {
  const declarations = parse(style);
  for (const [side, value] of margins(declarations)) {
    const property = `margin-${side}`;
    if (value === undefined) {
      declarations.delete(property);
    } else {
      declarations.set(property, `${property}:${value}`);
    }
  }
  return join(declarations);
});

/**
 * A paragraph: a `<p>` of 14px text on a 24px line, with 16px above and
 * below. Chain styles, attributes and children on it, as on `h.p`.
 *
 * **Details**
 *
 * The style starts from `fontSize: 14px` and `lineHeight: 24px`, set when
 * it's called, so the caller's `style` merges into it: a property set again
 * keeps its place, a new one is added after, and `undefined`, `null`,
 * `false` or `""` removes it.
 *
 * The four margins are then written as longhands, worked out from the
 * style's `margin` and `margin*` properties in the order they were set, with
 * `16px` for a top or bottom margin the style doesn't set. A longhand the
 * style has keeps its place; the others are added after. The style is
 * written after the other attributes.
 *
 * **Gotchas**
 *
 * A style can't remove the 16px top or bottom margin: a removed margin is
 * written as `16px` again. Set it to `0` for none.
 *
 * `attr("style", ...)` replaces the font size and line height, but the
 * margins are still worked out from it.
 *
 * **Example** (A grey note)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Text } from "@broadside/email/kit"
 * import { Schema } from "effect"
 *
 * const Note = Email.component({
 *   name: "Note",
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   view: (h) => Body(h).children(Text(h).style({ color: "#8898aa", margin: 0 }).children("Thanks"))
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export const Text = <Msg>(h: Pick<Email.Tags<Msg>, 'p'>): Email.Element<Msg, never, 'p'> =>
  h.p.style({ fontSize: '14px', lineHeight: '24px' }).forward((node) => {
    const { style, ...attrs } = node.elementAttrs;
    const written = withMargins(style ?? '');
    return View.withFields(node, {
      elementAttrs: { ...attrs, ...(written === undefined ? {} : { style: written }) },
    });
  });

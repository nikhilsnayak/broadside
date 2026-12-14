/**
 * A heading, `<h1>` to `<h6>`, with margin shorthands.
 *
 * Ported from react-email's `Heading` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';

type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

type Margin = 'margin' | 'marginTop' | 'marginRight' | 'marginBottom' | 'marginLeft';

/**
 * Props for `Heading`.
 *
 * **Details**
 *
 * - `as`: the heading's tag, `"h1"` (default) to `"h6"`.
 * - `m`, `mx`, `my`, `mt`, `mr`, `mb`, `ml`: margins, all sides, left and
 *   right, top and bottom, or one side. A number, or a length such as
 *   `"2rem"` or `"auto"`; a bare number gets `px`. `m` takes up to four
 *   values, the others one. A value that isn't a length or `auto` is ignored.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface HeadingProps {
  readonly as?: HeadingTag | undefined;
  readonly m?: number | string | undefined;
  readonly mx?: number | string | undefined;
  readonly my?: number | string | undefined;
  readonly mt?: number | string | undefined;
  readonly mr?: number | string | undefined;
  readonly mb?: number | string | undefined;
  readonly ml?: number | string | undefined;
}

const number = /^-?(\d+(\.\d*)?|\.\d+)$/u;

const length =
  /^auto$|^-?(\d+(\.\d*)?|\.\d+)(px|em|rem|%|vh|vw|vmin|vmax|svh|svw|lvh|lvw|dvh|dvw|in|cm|mm|pt|pc|q|ex|ch|cap|ic|lh|rlh|vi|vb|cqw|cqh|cqi|cqb|cqmin|cqmax)?$/u;

const space = (
  value: number | string | undefined,
  properties: ReadonlyArray<Margin>,
): ReadonlyArray<readonly [Margin, string]> => {
  if (value === undefined) {
    return [];
  }
  const tokens = String(value).trim().split(/\s+/u);
  if (
    tokens.length > (properties.includes('margin') ? 4 : 1) ||
    !tokens.every((token) => length.test(token))
  ) {
    return [];
  }
  const resolved = tokens.map((token) => (number.test(token) ? `${token}px` : token)).join(' ');
  return properties.map((property) => [property, resolved] as const);
};

const marginOf = (props: HeadingProps): Partial<Record<Margin, string>> =>
  Object.fromEntries([
    ...space(props.m, ['margin']),
    ...space(props.mx, ['marginLeft', 'marginRight']),
    ...space(props.my, ['marginTop', 'marginBottom']),
    ...space(props.mt, ['marginTop']),
    ...space(props.mr, ['marginRight']),
    ...space(props.mb, ['marginBottom']),
    ...space(props.ml, ['marginLeft']),
  ]);

/**
 * A heading: an `<h1>`, or the tag `as` names, with the margins its props
 * set. Chain styles, attributes and children on it, as on `h.h1`.
 *
 * **Details**
 *
 * The margin props set the style when it's called, so the caller's `style`
 * merges into them: a property set again keeps its place, a new one is added
 * after, and `undefined`, `null`, `false` or `""` removes it. The style is
 * written after the other attributes.
 *
 * **Gotchas**
 *
 * `attr("style", ...)` replaces the whole style, the margins included.
 *
 * **Example** (A centred title)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Heading } from "@broadside/email/kit"
 * import { Schema } from "effect"
 *
 * const Welcome = Email.component({
 *   name: "Welcome",
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   view: (h) =>
 *     Body(h).children(Heading(h, { props: { as: "h2", mx: "auto", my: 24 } }).children("Welcome"))
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export const Heading = <Msg>(
  h: Pick<Email.Tags<Msg>, HeadingTag>,
  options: { readonly props?: HeadingProps | undefined } = {},
): Email.Element<Msg, never, HeadingTag> => {
  const props = options.props ?? {};
  const heading: Email.Element<Msg, never, HeadingTag> = h[props.as ?? 'h1'];
  return heading.style(marginOf(props)).forward((node) => {
    const { style, ...attrs } = node.elementAttrs;
    return style === undefined
      ? node
      : View.withFields(node, { elementAttrs: { ...attrs, style } });
  });
};

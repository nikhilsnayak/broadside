/**
 * A heading, `<h1>` to `<h6>`, with margin shorthands.
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-email: packages/react-email/src/components/heading/heading.tsx,
 *   packages/react-email/src/components/heading/utils/spaces.ts
 *
 * @stability experimental
 * @since 0.1.0
 */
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

const bareNumber = /^-?(\d+(\.\d*)?|\.\d+)$/u;

const lengthOrAuto =
  /^auto$|^-?(\d+(\.\d*)?|\.\d+)(px|em|rem|%|vh|vw|vmin|vmax|svh|svw|lvh|lvw|dvh|dvw|in|cm|mm|pt|pc|q|ex|ch|cap|ic|lh|rlh|vi|vb|cqw|cqh|cqi|cqb|cqmin|cqmax)?$/u;

function margin(
  value: number | string | undefined,
  properties: ReadonlyArray<Margin>,
): ReadonlyArray<readonly [Margin, string]> {
  if (value === undefined) {
    return [];
  }
  const maxLengths = properties.includes('margin') ? 4 : 1;
  const lengths = String(value).trim().split(/\s+/u);
  if (lengths.length > maxLengths || !lengths.every((length) => lengthOrAuto.test(length))) {
    return [];
  }
  const withUnits = lengths
    .map((length) => (bareNumber.test(length) ? `${length}px` : length))
    .join(' ');
  return properties.map((property) => [property, withUnits] as const);
}

function marginStyle(props: HeadingProps): Partial<Record<Margin, string>> {
  return Object.fromEntries([
    ...margin(props.m, ['margin']),
    ...margin(props.mx, ['marginLeft', 'marginRight']),
    ...margin(props.my, ['marginTop', 'marginBottom']),
    ...margin(props.mt, ['marginTop']),
    ...margin(props.mr, ['marginRight']),
    ...margin(props.mb, ['marginBottom']),
    ...margin(props.ml, ['marginLeft']),
  ]);
}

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
 *
 * const Welcome = Email.template({ name: "Welcome" }).make({
 *   view: (h) =>
 *     Body(h).children(Heading(h, { props: { as: "h2", mx: "auto", my: 24 } }).children("Welcome"))
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function Heading<Msg>(
  h: Pick<Email.Tags<Msg>, HeadingTag>,
  options: { readonly props?: HeadingProps | undefined } = {},
): Email.Element<Msg, never, HeadingTag> {
  const props = options.props ?? {};
  const heading: Email.Element<Msg, never, HeadingTag> = h[props.as ?? 'h1'];
  return heading
    .style(marginStyle(props))
    .forward((node) => node.attr('style', node.elementAttrs.style));
}

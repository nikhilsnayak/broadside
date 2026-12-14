/**
 * An image, as a block without a border or outline.
 *
 * Ported from react-email's `Img` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';

/**
 * An image: an `<img>` displayed as a block, without a border, outline or
 * underline. Chain `src`, `alt`, `width`, `height`, styles and attributes on
 * it, as on `h.img`.
 *
 * **Details**
 *
 * `alt` is `""` unless set. The style starts from `display: block`,
 * `outline: none`, `border: none` and `textDecoration: none`, set when it's
 * called, so the caller's `style` merges into it: a property set again keeps
 * its place, a new one is added after, and `undefined`, `null`, `false` or
 * `""` removes it. `alt`, `height`, `src`, the style and `width` are written
 * in that order, after the other attributes.
 *
 * **Gotchas**
 *
 * `attr("style", ...)` replaces the whole style, the defaults included.
 *
 * **Example** (A logo)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Img } from "@broadside/email/kit"
 * import { Schema } from "effect"
 *
 * const Branded = Email.component({
 *   name: "Branded",
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   view: (h) =>
 *     Body(h).children(
 *       Img(h).attr("src", "https://example.com/logo.png").attr("alt", "Example").attr("width", "120")
 *     )
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export const Img = <Msg>(h: Pick<Email.Tags<Msg>, 'img'>): Email.VoidElement<Msg, never, 'img'> =>
  h.img
    .style({ display: 'block', outline: 'none', border: 'none', textDecoration: 'none' })
    .forward((node) => {
      const { alt, height, src, style, width, ...attrs } = node.elementAttrs;
      const last = Object.entries({ alt: alt ?? '', height, src, style, width }).filter(
        (entry): entry is [string, string] => entry[1] !== undefined,
      );
      return View.withFields(node, { elementAttrs: { ...attrs, ...Object.fromEntries(last) } });
    });

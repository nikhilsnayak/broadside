/**
 * The email's `<body>`, with its content in a full-width table cell.
 *
 * Ported from react-email's `Body` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';
import { join, parse } from '../internal/style.ts';

const spacing = ['margin', 'padding'].flatMap((side) => [
  side,
  `${side}-top`,
  `${side}-bottom`,
  `${side}-right`,
  `${side}-left`,
  `${side}-inline`,
  `${side}-block`,
  `${side}-block-start`,
  `${side}-block-end`,
  `${side}-inline-start`,
  `${side}-inline-end`,
]);

/**
 * The email's `<body>`. Chain styles, attributes and children on it, as on
 * `h.body`.
 *
 * **Details**
 *
 * The children go in the one cell of a full-width presentation table, which
 * gets the whole style, because some clients turn `<body>` into a `<div>`
 * and drop its styles. The `<body>` keeps the other attributes, the
 * background, and `0` for each margin and padding the style sets, so a
 * client's own body spacing doesn't add to it.
 *
 * The `<body>` and the cell take `dir` and `lang`: `"ltr"` and `"en"` unless
 * they're set with `attr`.
 *
 * **Example** (A grey email body)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body } from "@broadside/email/kit"
 * import { Schema } from "effect"
 *
 * const Welcome = Email.component({
 *   name: "Welcome",
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   view: (h) => Body(h).style({ backgroundColor: "#f6f9fc" }).children(h.p("Hi"))
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export const Body = <Msg>(
  h: Pick<Email.Tags<Msg>, 'body' | 'table' | 'tbody' | 'tr' | 'td'>,
): Email.Element<Msg, never, 'body'> =>
  h.body.forward((node) => {
    const { style, ...attrs } = node.elementAttrs;
    const declarations = parse(style);
    const kept = new Map<string, string>();
    for (const property of ['background', 'background-color']) {
      const declaration = declarations.get(property);
      if (declaration !== undefined) {
        kept.set(property, declaration);
      }
    }
    for (const property of spacing) {
      if (declarations.has(property)) {
        kept.set(property, `${property}:0`);
      }
    }
    const dir = attrs.dir ?? 'ltr';
    const lang = attrs.lang ?? 'en';
    return h.body.attrs({ ...attrs, dir, lang, style: join(kept) }).children(
      h.table
        .attrs({
          border: '0',
          width: '100%',
          cellPadding: '0',
          cellSpacing: '0',
          role: 'presentation',
          align: 'center',
        })
        .children(
          h.tbody(
            h.tr(h.td.attrs({ dir, lang, style }).children(...View.build(node, []).children)),
          ),
        ),
    );
  });

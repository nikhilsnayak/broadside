/**
 * A row of `Column`s: a full-width presentation table with one row.
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-email: packages/react-email/src/components/row/row.tsx
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';

/**
 * A row of columns: a centred, full-width presentation table whose one row
 * holds the children, which are `Column`s. Chain styles, attributes and
 * children on it, as on `h.table`.
 *
 * **Details**
 *
 * The table's attributes default to `align="center"`, `width="100%"`,
 * `border="0"`, `cellPadding="0"`, `cellSpacing="0"` and
 * `role="presentation"`, and the caller's override them. The table takes the
 * whole style.
 *
 * **Example** (Two columns in a footer)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Column, Row, Section } from "@broadside/email/kit"
 *
 * const Footer = Email.template({ name: "Footer" }).make({
 *   view: (h) =>
 *     Body(h).children(
 *       Section(h).style({ padding: 20 }).children(
 *         Row(h).children(
 *           Column(h).style({ width: "50%" }).children("Unsubscribe"),
 *           Column(h).children("Preferences")
 *         )
 *       )
 *     )
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function Row<Msg>(
  h: Pick<Email.Tags<Msg>, 'table' | 'tbody' | 'tr'>,
): Email.Element<Msg, never, 'table'> {
  return h.table.forward((node) => {
    const { style, ...attrs } = node.elementAttrs;
    return h.table
      .attrs({
        align: 'center',
        width: '100%',
        border: '0',
        cellPadding: '0',
        cellSpacing: '0',
        role: 'presentation',
        ...attrs,
        style,
      })
      .children(
        h.tbody
          .style({ width: '100%' })
          .children(h.tr.style({ width: '100%' }).children(...View.build(node, []).children)),
      );
  });
}

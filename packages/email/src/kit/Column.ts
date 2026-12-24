/**
 * A column of a `Row`: a table cell.
 *
 * Ported from react-email's `Column` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';

/**
 * A column of a `Row`: a `<td>`. Chain styles, attributes and children on
 * it, as on `h.td`.
 *
 * **Details**
 *
 * The cell's `style` is written after its other attributes, wherever it was
 * chained.
 *
 * **Example** (A half-width column)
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
export function Column<Msg>(h: Pick<Email.Tags<Msg>, 'td'>): Email.Element<Msg, never, 'td'> {
  return h.td.forward((node) => {
    const { style, ...attrs } = node.elementAttrs;
    return style === undefined
      ? node
      : View.withFields(node, { elementAttrs: { ...attrs, style } });
  });
}

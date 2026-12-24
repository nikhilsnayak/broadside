/**
 * A horizontal rule: a thin grey line across the content.
 *
 * Ported from react-email's `Hr` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';
import { join, parse } from '../internal/style.ts';

function withBorderColor(style: string): string | undefined {
  const declarations = parse(style);
  if (declarations.has('border-color')) {
    return style;
  }
  const out = new Map<string, string>();
  for (const [property, declaration] of declarations) {
    if (property === 'border-top') {
      out.set('border-color', 'border-color:transparent');
    }
    out.set(property, declaration);
  }
  return join(out);
}

/**
 * A horizontal rule: an `<hr>` drawn as a 1px `#eaeaea` top border across
 * the full width. Chain styles and attributes on it, as on `h.hr`.
 *
 * **Details**
 *
 * The style starts from `width: 100%`, `border: none` and
 * `borderTop: 1px solid #eaeaea`, set when it's called, so the caller's
 * `style` merges into it: a property set again keeps its place, a new one is
 * added after, and `undefined`, `null`, `false` or `""` removes it. The
 * style is written after the other attributes.
 *
 * `borderColor` colors the line. A style without one gets
 * `borderColor: transparent` before its `borderTop`.
 *
 * **Gotchas**
 *
 * `attr("style", ...)` replaces the width and borders, but
 * `borderColor: transparent` is still added before a `border-top` in it.
 *
 * **Example** (A red divider)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Hr } from "@broadside/email/kit"
 *
 * const Divided = Email.template({ name: "Divided" }).make({
 *   view: (h) =>
 *     Body(h).children(h.p("Above"), Hr(h).style({ borderTop: "2px solid red" }), h.p("Below"))
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function Hr<Msg>(h: Pick<Email.Tags<Msg>, 'hr'>): Email.VoidElement<Msg, never, 'hr'> {
  return h.hr
    .style({
      width: '100%',
      border: 'none',
      borderTop: '1px solid #eaeaea',
    })
    .forward((node) => {
      const { style, ...attrs } = node.elementAttrs;
      const written = withBorderColor(style ?? '');
      return View.withFields(node, {
        elementAttrs: { ...attrs, ...(written === undefined ? {} : { style: written }) },
      });
    });
}

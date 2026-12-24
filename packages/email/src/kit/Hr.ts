/**
 * A horizontal rule: a thin grey line across the content.
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-email: packages/react-email/src/components/hr/hr.tsx
 *
 * @stability experimental
 * @since 0.1.0
 */
import type * as Email from '../Email.ts';
import { parseDeclarations } from '../internal/declarations.ts';

function withBorderColor(style: string): string | undefined {
  const declarations = parseDeclarations(style);
  if (declarations.has('border-color')) {
    return style;
  }
  const colored = [...declarations].flatMap(([property, declaration]) =>
    property === 'border-top' ? ['border-color:transparent', declaration] : [declaration],
  );
  return colored.join(';') || undefined;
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
    .forward((node) => node.attr('style', withBorderColor(node.elementAttrs.style ?? '')));
}

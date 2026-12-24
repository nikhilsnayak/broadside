/**
 * A paragraph: 14px text on a 24px line, 16px above and below.
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-email: packages/react-email/src/components/text/text.tsx
 *
 * @stability experimental
 * @since 0.1.0
 */
import type * as Email from '../Email.ts';
import { resolveSides, type SideValues } from '../internal/boxSides.ts';
import { memoize } from '../internal/cache.ts';
import { joinDeclarations, parseDeclarations } from '../internal/declarations.ts';

const defaultMargins: SideValues = new Map([
  ['top', '16px'],
  ['right', undefined],
  ['bottom', '16px'],
  ['left', undefined],
]);

const withMargins = memoize((style) => {
  const declarations = parseDeclarations(style);
  for (const [side, value] of resolveSides('margin', declarations, defaultMargins)) {
    const property = `margin-${side}`;
    if (value === undefined) {
      declarations.delete(property);
    } else {
      declarations.set(property, `${property}:${value}`);
    }
  }
  return joinDeclarations(declarations);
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
 *
 * const Note = Email.template({ name: "Note" }).make({
 *   view: (h) => Body(h).children(Text(h).style({ color: "#8898aa", margin: 0 }).children("Thanks"))
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function Text<Msg>(h: Pick<Email.Tags<Msg>, 'p'>): Email.Element<Msg, never, 'p'> {
  return h.p
    .style({ fontSize: '14px', lineHeight: '24px' })
    .forward((node) => node.attr('style', withMargins(node.elementAttrs.style ?? '')));
}

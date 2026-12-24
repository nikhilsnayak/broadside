/**
 * A large, faint, rotated text across every page.
 *
 * @stability experimental
 * @since 0.1.0
 */
import type * as Pdf from '../Pdf.ts';

/**
 * Props of `Watermark`: its text.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface WatermarkProps {
  readonly text: string;
}

/**
 * A `fixed` `view` covering the page, with its text centred and turned 45
 * degrees: 72 points, gray, at 20% opacity, which a chained `.style()`
 * overrides.
 *
 * **Details**
 *
 * Put it first among the page's children to draw it under the content, or
 * last to draw it over. The view's text styles, such as `color`, `fontSize`
 * and `fontFamily`, reach its text.
 *
 * **Example** (A draft)
 *
 * ```ts
 * import { Pdf } from "@broadside/pdf"
 * import { Watermark } from "@broadside/pdf/kit"
 *
 * const draft = <Msg>(h: Pdf.H<Msg>) =>
 *   Watermark(h, { props: { text: "DRAFT" } }).style({ color: "#cc0000", opacity: 0.12 })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function Watermark<Msg>(
  h: Pick<Pdf.Tags<Msg>, 'view' | 'text'>,
  options: { readonly props: WatermarkProps },
): Pdf.Element<Msg, never, 'view', Pdf.ViewProps> {
  return h.view
    .props({ fixed: true })
    .style({
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 72,
      color: '#888888',
      opacity: 0.2,
    })
    .children(h.text.style({ transform: 'rotate(-45deg)' }).children(options.props.text));
}

/**
 * The PDF element vocabulary for `effect/ui`: a document, its pages and the
 * views laid out on them, with styles that merge.
 *
 * Define a PDF template with `Pdf.template`, and type reusable view
 * functions with `Pdf.H<Msg>`.
 *
 * **Example** (A template)
 *
 * ```ts
 * import { Pdf } from "@broadside/pdf"
 * import { Schema } from "effect"
 *
 * export const Invoice = Pdf.template({
 *   name: "Invoice",
 *   props: Schema.Struct({ number: Schema.Finite })
 * }).make({
 *   view: (h) =>
 *     h.document
 *       .props({ title: `Invoice ${h.props.number}` })
 *       .children(
 *         h.page
 *           .props({ size: "A4" })
 *           .style({ padding: 40 })
 *           .children(h.view.style({ flexDirection: "row", gap: 12 }))
 *       )
 * })
 * ```
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as Context from 'effect/Context';
import * as Schema from 'effect/Schema';
import type * as Command from 'effect/ui/Command';
import * as Component from 'effect/ui/Component';
import * as View from 'effect/ui/View';

import type { AssetRequest, AssetInput } from './PdfAssets.ts';

/**
 * The PDF host marker. A document is rendered, never mounted, so the marker
 * has no operations.
 *
 * @stability experimental
 * @category services
 * @since 0.1.0
 */
export class Host extends Context.Service<Host, Record<never, never>>()(
  '@broadside/pdf/Pdf/Host',
) {}

/**
 * A border shorthand: a width, a `BorderStyle` and a color, all three, such
 * as `"1 solid #ccc"`. For a width alone, use `borderWidth`.
 *
 * @stability experimental
 * @category styles
 * @since 0.1.0
 */
export type Border =
  `${number}${'' | 'pt' | 'in' | 'mm' | 'cm' | 'px' | 'vh' | 'vw' | 'rem'} ${BorderStyle} ${string}`;

/**
 * A length: a number of points, or a string with a unit, `pt`, `in`, `mm`,
 * `cm`, `px`, `vh`, `vw` or `rem`. A string without a unit is in points.
 *
 * @stability experimental
 * @category styles
 * @since 0.1.0
 */
export type Length = number | string;

/**
 * Styles: camelCase properties with lengths in points or with units, and
 * percentages where flexbox takes them.
 *
 * **Details**
 *
 * Shorthands expand to their longhands where they appear: `margin` and
 * `padding` take one to four values, `gap` one or two and `flex` one to
 * three, as in CSS, and `borderWidth`, `borderColor`, `borderStyle` and
 * `borderRadius` set every side. `rem` is 18 points, and `vh` and `vw` are
 * relative to the page's size. `px` converts at the page's `dpi`.
 *
 * Children are laid out in a column unless `flexDirection` says otherwise,
 * and `flex: 1` means `flexGrow: 1, flexShrink: 1, flexBasis: 0`.
 *
 * Colors are names, `#rgb`, `#rrggbb` with an optional alpha, `rgb()`,
 * `rgba()`, `hsl()`, `hsla()` or `hwb()`; a color that doesn't parse is
 * black. `border` and its sides take `"width style color"`, such as
 * `"1 solid #ccc"`. A border is drawn wherever it has a width, black and
 * solid unless set. `borderRadius` takes a length or a percentage of the
 * box's shorter side.
 *
 * `transform` takes `scale`, `scaleX`, `scaleY`, `rotate` (in degrees, or
 * `rad`), `translate`, `translateX`, `translateY`, `skew`, `skewX`, `skewY`
 * and `matrix`, applied about `transformOrigin`, the center by default.
 *
 * `float: "left"` or `"right"` takes a box out of the flow, to the left or
 * right edge inside its parent's padding. A `text` after a float among its siblings flows around
 * every float among them, including later ones. `shapeOutside` sets the
 * shape they flow around instead of its box: `circle()`, `ellipse()`,
 * `polygon()` or `inset()`, as in CSS; any other value is ignored. `clear`
 * moves a box below the floats before it on that side.
 *
 * `objectFit` sizes an `image`, or an `imageBackground`'s image, in its
 * content box as in CSS, `"fill"` by default, and `objectPosition` places
 * it: lengths, percentages or keywords, the center by default. A length
 * offsets the image from the box's left or top edge.
 *
 * Text is Helvetica at 18 points unless set. `fontFamily` takes a standard
 * font, or a list tried in order for each character, and `fontWeight` and
 * `fontStyle` pick its face. A unitless or percentage `lineHeight`, and a
 * percentage `letterSpacing`, are relative to the element's own `fontSize`.
 * `maxLines` drops the lines after it, and `textOverflow: "ellipsis"` ends a
 * cut text with an ellipsis.
 *
 * `hyphens: "none"` keeps words whole: a line breaks only at spaces, after a
 * hyphen the text has and between Chinese or Japanese characters, and soft
 * hyphens are ignored. It is `"auto"` by default, which hyphenates English.
 * A `text`'s `hyphenationCallback` is used whatever `hyphens` is, and a nested
 * `text` follows the `text` it is in.
 *
 * Children inherit `color`, the font, `hyphens`, `letterSpacing`,
 * `lineHeight`, `opacity`, `textAlign`, `textDecoration` and
 * `textTransform` unless they set their own, and a nested `text` inherits
 * `backgroundColor` too. A child's own `textDecoration` adds to the one it
 * inherits, and `"none"` doesn't remove it. A `link` passes on all but
 * `backgroundColor`, so text in a link has no background unless a `text`
 * inside the link sets one.
 *
 * @stability experimental
 * @category styles
 * @since 0.1.0
 */
export interface Style {
  readonly display?: 'flex' | 'none' | undefined;
  readonly position?: 'absolute' | 'relative' | 'static' | undefined;
  readonly top?: Length | undefined;
  readonly right?: Length | undefined;
  readonly bottom?: Length | undefined;
  readonly left?: Length | undefined;
  readonly overflow?: 'hidden' | undefined;
  readonly zIndex?: number | string | undefined;
  readonly float?: 'left' | 'right' | 'none' | undefined;
  readonly clear?: 'left' | 'right' | 'both' | 'none' | undefined;
  readonly shapeOutside?: string | undefined;
  readonly aspectRatio?: number | string | undefined;

  readonly width?: Length | undefined;
  readonly height?: Length | undefined;
  readonly minWidth?: Length | undefined;
  readonly minHeight?: Length | undefined;
  readonly maxWidth?: Length | undefined;
  readonly maxHeight?: Length | undefined;

  readonly margin?: Length | undefined;
  readonly marginHorizontal?: Length | undefined;
  readonly marginVertical?: Length | undefined;
  readonly marginTop?: Length | undefined;
  readonly marginRight?: Length | undefined;
  readonly marginBottom?: Length | undefined;
  readonly marginLeft?: Length | undefined;

  readonly padding?: Length | undefined;
  readonly paddingHorizontal?: Length | undefined;
  readonly paddingVertical?: Length | undefined;
  readonly paddingTop?: Length | undefined;
  readonly paddingRight?: Length | undefined;
  readonly paddingBottom?: Length | undefined;
  readonly paddingLeft?: Length | undefined;

  readonly flex?: number | string | undefined;
  readonly flexDirection?: 'row' | 'row-reverse' | 'column' | 'column-reverse' | undefined;
  readonly flexWrap?: 'nowrap' | 'wrap' | 'wrap-reverse' | undefined;
  readonly flexGrow?: number | string | undefined;
  readonly flexShrink?: number | string | undefined;
  readonly flexBasis?: Length | undefined;
  readonly alignContent?:
    | 'flex-start'
    | 'flex-end'
    | 'center'
    | 'stretch'
    | 'space-between'
    | 'space-around'
    | 'space-evenly'
    | undefined;
  readonly alignItems?: 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline' | undefined;
  readonly alignSelf?:
    | 'auto'
    | 'flex-start'
    | 'flex-end'
    | 'center'
    | 'baseline'
    | 'stretch'
    | undefined;
  readonly justifyContent?:
    | 'flex-start'
    | 'flex-end'
    | 'center'
    | 'space-around'
    | 'space-between'
    | 'space-evenly'
    | undefined;
  readonly gap?: Length | undefined;
  readonly rowGap?: Length | undefined;
  readonly columnGap?: Length | undefined;

  readonly backgroundColor?: string | undefined;
  readonly opacity?: number | string | undefined;

  readonly border?: Border | undefined;
  readonly borderTop?: Border | undefined;
  readonly borderRight?: Border | undefined;
  readonly borderBottom?: Border | undefined;
  readonly borderLeft?: Border | undefined;
  readonly borderWidth?: Length | undefined;
  readonly borderTopWidth?: Length | undefined;
  readonly borderRightWidth?: Length | undefined;
  readonly borderBottomWidth?: Length | undefined;
  readonly borderLeftWidth?: Length | undefined;
  readonly borderColor?: string | undefined;
  readonly borderTopColor?: string | undefined;
  readonly borderRightColor?: string | undefined;
  readonly borderBottomColor?: string | undefined;
  readonly borderLeftColor?: string | undefined;
  readonly borderStyle?: BorderStyle | undefined;
  readonly borderTopStyle?: BorderStyle | undefined;
  readonly borderRightStyle?: BorderStyle | undefined;
  readonly borderBottomStyle?: BorderStyle | undefined;
  readonly borderLeftStyle?: BorderStyle | undefined;
  readonly borderRadius?: Length | undefined;
  readonly borderTopLeftRadius?: Length | undefined;
  readonly borderTopRightRadius?: Length | undefined;
  readonly borderBottomRightRadius?: Length | undefined;
  readonly borderBottomLeftRadius?: Length | undefined;

  readonly transform?: string | undefined;
  readonly transformOrigin?: string | undefined;
  readonly transformOriginX?: Length | undefined;
  readonly transformOriginY?: Length | undefined;

  readonly objectFit?: 'fill' | 'contain' | 'cover' | 'none' | 'scale-down' | undefined;
  readonly objectPosition?: string | number | undefined;
  readonly objectPositionX?: Length | undefined;
  readonly objectPositionY?: Length | undefined;

  readonly color?: string | undefined;
  readonly fontFamily?: FontFamily | ReadonlyArray<FontFamily> | undefined;
  readonly fontSize?: Length | undefined;
  readonly fontStyle?: 'normal' | 'italic' | undefined;
  readonly fontWeight?: FontWeight | undefined;
  readonly hyphens?: 'auto' | 'none' | undefined;
  readonly letterSpacing?: Length | undefined;
  readonly lineHeight?: Length | undefined;
  readonly maxLines?: number | undefined;
  readonly textAlign?: 'left' | 'right' | 'center' | 'justify' | undefined;
  readonly textDecoration?: TextDecoration | undefined;
  readonly textDecorationColor?: string | undefined;
  readonly textDecorationStyle?: 'solid' | 'dashed' | 'dotted' | 'double' | 'wavy' | undefined;
  readonly textIndent?: Length | undefined;
  readonly textOverflow?: 'ellipsis' | undefined;
  readonly textTransform?:
    | 'none'
    | 'uppercase'
    | 'lowercase'
    | 'capitalize'
    | 'upperfirst'
    | undefined;
  readonly verticalAlign?: 'sub' | 'super' | undefined;
}

/**
 * A font family: a standard PDF one, or one loaded with `PdfAssets.layerFonts`.
 *
 * **Details**
 *
 * Each standard family has a regular, bold, italic and bold italic face; the
 * faces are also families of their own. They draw Western European
 * characters.
 *
 * @stability experimental
 * @category styles
 * @since 0.1.0
 */
export type FontFamily =
  | 'Helvetica'
  | 'Helvetica-Bold'
  | 'Helvetica-Oblique'
  | 'Helvetica-BoldOblique'
  | 'Courier'
  | 'Courier-Bold'
  | 'Courier-Oblique'
  | 'Courier-BoldOblique'
  | 'Times-Roman'
  | 'Times-Bold'
  | 'Times-Italic'
  | 'Times-BoldItalic'
  | (string & {});

/**
 * A font weight: a number from 100 to 900, or a keyword such as `"bold"`.
 *
 * @stability experimental
 * @category styles
 * @since 0.1.0
 */
export type FontWeight =
  | number
  | 'thin'
  | 'hairline'
  | 'ultralight'
  | 'extralight'
  | 'light'
  | 'normal'
  | 'medium'
  | 'semibold'
  | 'demibold'
  | 'bold'
  | 'ultrabold'
  | 'extrabold'
  | 'heavy'
  | 'black';

/**
 * Lines drawn with text.
 *
 * @stability experimental
 * @category styles
 * @since 0.1.0
 */
export type TextDecoration =
  | 'none'
  | 'underline'
  | 'line-through'
  | 'underline line-through'
  | 'line-through underline';

/**
 * How a border is drawn.
 *
 * @stability experimental
 * @category styles
 * @since 0.1.0
 */
export type BorderStyle = 'solid' | 'dashed' | 'dotted';

/**
 * A named page size, at 72 points to the inch.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export type StandardPageSize =
  | '4A0'
  | '2A0'
  | 'A0'
  | 'A1'
  | 'A2'
  | 'A3'
  | 'A4'
  | 'A5'
  | 'A6'
  | 'A7'
  | 'A8'
  | 'A9'
  | 'A10'
  | 'B0'
  | 'B1'
  | 'B2'
  | 'B3'
  | 'B4'
  | 'B5'
  | 'B6'
  | 'B7'
  | 'B8'
  | 'B9'
  | 'B10'
  | 'C0'
  | 'C1'
  | 'C2'
  | 'C3'
  | 'C4'
  | 'C5'
  | 'C6'
  | 'C7'
  | 'C8'
  | 'C9'
  | 'C10'
  | 'RA0'
  | 'RA1'
  | 'RA2'
  | 'RA3'
  | 'RA4'
  | 'SRA0'
  | 'SRA1'
  | 'SRA2'
  | 'SRA3'
  | 'SRA4'
  | 'EXECUTIVE'
  | 'FOLIO'
  | 'LEGAL'
  | 'LETTER'
  | 'TABLOID'
  | 'ID1';

/**
 * A page size: a name such as `"A4"` or `"letter"`, in upper or lower case;
 * a number, for a square page; `[width, height]`; or `{ width, height }`.
 * Lengths are in points or take `in`, `mm`, `cm` or `px`.
 *
 * **Details**
 *
 * Leaving the height out, or setting it to `0` or `"auto"`, makes the page as
 * tall as its content.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export type PageSize =
  | StandardPageSize
  | Lowercase<StandardPageSize>
  | number
  | readonly [width: Length, height?: Length]
  | { readonly width: Length; readonly height?: Length | undefined };

/**
 * The view of a page with which pages are laid out.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export type PageLayout =
  | 'singlePage'
  | 'oneColumn'
  | 'twoColumnLeft'
  | 'twoColumnRight'
  | 'twoPageLeft'
  | 'twoPageRight';

/**
 * What a viewer shows beside the pages when it opens the document.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export type PageMode =
  | 'useNone'
  | 'useOutlines'
  | 'useThumbs'
  | 'fullScreen'
  | 'useOC'
  | 'useAttachments';

/**
 * Props of `document`: the document's metadata.
 *
 * **Details**
 *
 * `creator` and `producer` default to `@broadside/pdf`, and `creationDate`
 * to the time of the render, read from the `Clock`.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface DocumentProps {
  readonly title?: string | undefined;
  readonly author?: string | undefined;
  readonly subject?: string | undefined;
  readonly keywords?: string | undefined;
  readonly creator?: string | undefined;
  readonly producer?: string | undefined;
  readonly language?: string | undefined;
  readonly creationDate?: Date | undefined;
  readonly modificationDate?: Date | undefined;
  readonly pageMode?: PageMode | undefined;
  readonly pageLayout?: PageLayout | undefined;
}

/**
 * Props of `page`.
 *
 * **Details**
 *
 * `size` defaults to `"A4"`, and `orientation` to `"portrait"`;
 * `"landscape"` swaps the width and height. `dpi`, 72 by default, sets the
 * page's user unit and how `px` converts. `debug` shades the page's box
 * model, and `id` names the page's top left as a destination, as on `view`.
 *
 * Content that doesn't fit continues on a new page of the same size, unless
 * `wrap` is `false`: then it overflows the page. A page without a height
 * never splits: it grows to fit its content.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface PageProps {
  readonly size?: PageSize | undefined;
  readonly orientation?: 'portrait' | 'landscape' | undefined;
  readonly dpi?: number | undefined;
  readonly wrap?: boolean | undefined;
  readonly id?: string | undefined;
  readonly bookmark?: Bookmark | undefined;
  readonly debug?: boolean | undefined;
}

/**
 * An entry in the document outline, the table of contents a PDF viewer
 * shows beside the pages.
 *
 * **Details**
 *
 * The entry nests under the nearest element around it that has one, and
 * `expanded` shows its own entries open. It goes to the element's top left,
 * measured from its parent as an `id` is, or to `top` and `left` points from
 * the page's top left, at `zoom`, where `0` keeps the viewer's zoom. `fit`
 * shows the whole page instead.
 *
 * A nested text, a link inside a text or an image inside a text goes to
 * its text's top left.
 *
 * An element that continues on further pages, or repeats as a fixed one,
 * adds its entry once, on its first page. A `render` prop's output is new
 * on each page, so its bookmarks add an entry on every page it's on.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export type Bookmark =
  | {
      readonly title: string;
      readonly expanded?: boolean | undefined;
      readonly fit?: false | undefined;
      readonly top?: number | undefined;
      readonly left?: number | undefined;
      readonly zoom?: number | undefined;
    }
  | {
      readonly title: string;
      readonly expanded?: boolean | undefined;
      readonly fit: true;
      readonly top?: undefined;
      readonly left?: undefined;
      readonly zoom?: undefined;
    };

/**
 * The page numbers a `render` prop is called with.
 *
 * **Details**
 *
 * While content is split into pages, `render` is called with `Splitting`,
 * which knows only the page's number. Once every page exists, it is called
 * again with `Final`, and that output is drawn. Output cut by the end of a
 * page keeps what the `Splitting` call returned. `subPageNumber` and
 * `subPageTotalPages` count the pages one `page` element made.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export type PageNumbers =
  | { readonly _tag: 'Splitting'; readonly pageNumber: number }
  | {
      readonly _tag: 'Final';
      readonly pageNumber: number;
      readonly totalPages: number;
      readonly subPageNumber: number;
      readonly subPageTotalPages: number;
    };

/**
 * How an element is placed across pages.
 *
 * **Details**
 *
 * `fixed` repeats the element on every page its page element makes, and
 * can't be set with the other three. `break` starts the element on a new
 * page; inside another element, only when that one doesn't fit on its page.
 * `wrap: false` keeps it whole, moving it to the next page when it
 * doesn't fit. With `minPresenceAhead`, an element can move to the next page
 * when fewer than that many points are left below it, so a heading isn't left
 * alone at the end of a page. The prop doesn't move it when it has later
 * siblings, not counting `fixed` ones, and they all fit, or when it is the
 * first of its siblings on the page. An element taller than a page that can't
 * split overflows it with a logged warning.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface PlacementProps {
  readonly fixed?: boolean | undefined;
  readonly break?: boolean | undefined;
  readonly wrap?: boolean | undefined;
  readonly minPresenceAhead?: number | undefined;
}

/**
 * Props of `view`.
 *
 * **Details**
 *
 * `debug` shades the box's content, padding and margin, labels it with its
 * size including margins, and marks its transform origin.
 *
 * `id` names the box as a destination a `link` can go to with `src: "#id"`.
 * The destination is the box's top left relative to its parent, ignoring
 * transforms. When two elements share an `id`, the one
 * drawn last wins, and a parent is drawn after its children.
 *
 * `render` draws the view's children from the page numbers, for each page
 * the view is on, so a view with `render` holds no other children. Its
 * output is rendered as the template is, with its own `h`.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface ViewProps extends PlacementProps {
  readonly id?: string | undefined;
  readonly bookmark?: Bookmark | undefined;
  readonly debug?: boolean | undefined;
  readonly render?: ((page: PageNumbers) => NoTextInput<unknown>) | undefined;
}

/**
 * The builder every PDF element extends: `prop` and `props` set the
 * element's props, typed by `Props`.
 *
 * **Details**
 *
 * Every method returns a copy.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export class PropsElement<
  out Msg,
  out R = never,
  out Tag extends string = string,
  in out Props extends object = object,
> extends View.ElementBuilder<Msg, R, Record<never, never>, unknown, Tag> {
  /**
   * Phantom: keeps the PDF methods through `View.WithRequirements`.
   *
   * @since 0.1.0
   */
  declare readonly '~With'?: PropsElement<Msg, R | this['~Add'], Tag, Props>;
  /**
   * Sets a prop, or removes it with `undefined`.
   *
   * @since 0.1.0
   */
  override prop<K extends keyof Props & string>(name: K, value: Props[K]): this {
    return super.prop(name, value);
  }
  /**
   * Sets several props, as one `prop` call per key.
   *
   * @since 0.1.0
   */
  override props<A extends object>(
    properties: A & { readonly [K in keyof A]: K extends keyof Props ? Props[K] : never },
  ): this {
    return super.props(properties);
  }
  /**
   * Takes no value: a PDF element reads props, not attributes. Use `prop`.
   *
   * @since 0.1.0
   */
  override attr(name: string, value: undefined): this {
    return super.attr(name, value);
  }
  /**
   * Takes no values: a PDF element reads props, not attributes. Use `props`.
   *
   * @since 0.1.0
   */
  override attrs(attributes: Readonly<Record<string, undefined>>): this {
    return super.attrs(attributes);
  }
}

/**
 * The builder of an element without children, such as `image`. `style`
 * merges styles. `Element` adds children.
 *
 * **Details**
 *
 * Every method returns a copy. A builder is itself a valid child, so
 * `h.image.prop("src", url)` needs no terminal call.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export class VoidElement<
  out Msg,
  out R = never,
  out Tag extends string = string,
  in out Props extends object = ImageProps,
> extends PropsElement<Msg, R, Tag, Props> {
  /**
   * Phantom: keeps the PDF methods through `View.WithRequirements`.
   *
   * @since 0.1.0
   */
  declare readonly '~With'?: VoidElement<Msg, R | this['~Add'], Tag, Props>;
  /**
   * Merges style properties into the element's style. A property set again
   * takes the new value, and `undefined` removes it.
   *
   * @since 0.1.0
   */
  style(style: Style): this {
    const current = this.elementProps.style as Style | undefined;
    return View.withFields(this, {
      elementProps: { ...this.elementProps, style: { ...current, ...style } },
    });
  }
}

/**
 * The builder of a PDF element with children: `page`, `view` and
 * `imageBackground`, and, through its subclasses, `text` and `link`.
 *
 * **Details**
 *
 * Every method returns a copy. Children can't be text.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export class Element<
  out Msg,
  out R = never,
  out Tag extends string = string,
  in out Props extends object = ViewProps,
> extends VoidElement<Msg, R, Tag, Props> {
  /**
   * Phantom: keeps the PDF methods through `View.WithRequirements`.
   *
   * @since 0.1.0
   */
  declare readonly '~With'?: Element<Msg, R | this['~Add'], Tag, Props>;
  /**
   * Adds children. Text is rejected when the view is built.
   *
   * @since 0.1.0
   */
  children<This, const C extends ReadonlyArray<NoTextInput<Msg, unknown>>>(
    this: This,
    ...inputs: C
  ): View.WithRequirements<This, View.Requirements<C[number]>>;
  children(...inputs: ReadonlyArray<View.Input<Msg, unknown>>): unknown {
    return View.withNoTextContent(this, inputs, vocabulary);
  }
}

/**
 * The builder of `document`, the template's root: its props are the file's
 * metadata and its children are `page`s. A document has no style.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export class DocumentElement<out Msg, out R = never> extends PropsElement<
  Msg,
  R,
  'document',
  DocumentProps
> {
  /**
   * Phantom: keeps the document methods through `View.WithRequirements`.
   *
   * @since 0.1.0
   */
  declare readonly '~With'?: DocumentElement<Msg, R | this['~Add']>;
  /**
   * Adds children: the document's pages. Text is rejected when the view is
   * built.
   *
   * @since 0.1.0
   */
  children<This, const C extends ReadonlyArray<NoTextInput<Msg, unknown>>>(
    this: This,
    ...inputs: C
  ): View.WithRequirements<This, View.Requirements<C[number]>>;
  children(...inputs: ReadonlyArray<View.Input<Msg, unknown>>): unknown {
    return View.withNoTextContent(this, inputs, vocabulary);
  }
}

/**
 * Props of `text`.
 *
 * **Details**
 *
 * `hyphenationCallback` splits a word into the parts a line may break
 * between. It receives the word and the built-in hyphenation, which splits
 * with American English patterns and is used when the prop isn't set, unless
 * the `hyphens` style is `"none"`. A part
 * is a string, followed by a hyphen when a line breaks after it unless it ends
 * in `-`, or `{ string, hyphen }`, where `hyphen: null` breaks without one.
 *
 * `hyphenationPenalty` is the cost of breaking a line at a hyphen: higher
 * values hyphenate less. It is 600 by default, and 100 for justified text.
 *
 * `debug` shades the text's box model, and `id` names it as a destination,
 * as on `view`. A nested `text` has no box, so it ignores both, and the
 * placement props.
 *
 * `orphans` and `widows`, 2 by default, are the fewest lines a text split
 * across pages leaves at the bottom of one page and the top of the next.
 * `render` draws the text's content from the page numbers, as on `view`; a
 * nested `text` can't have one.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface TextProps extends PlacementProps {
  readonly orphans?: number | undefined;
  readonly widows?: number | undefined;
  readonly render?: ((page: PageNumbers) => View.Input<unknown>) | undefined;
  readonly hyphenationCallback?:
    | ((
        word: string,
        fallback: (word: string) => ReadonlyArray<string>,
      ) => ReadonlyArray<string | HyphenatedPart>)
    | undefined;
  readonly hyphenationPenalty?: number | undefined;
  readonly id?: string | undefined;
  readonly bookmark?: Bookmark | undefined;
  readonly debug?: boolean | undefined;
}

/**
 * How far a link's clickable area reaches past its box: one distance for
 * every side, or one per side.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export type HitSlop =
  | number
  | {
      readonly top?: number | undefined;
      readonly bottom?: number | undefined;
      readonly left?: number | undefined;
      readonly right?: number | undefined;
    };

/**
 * Props of `link`.
 *
 * **Details**
 *
 * `src` is a URL, or `"#id"` to go to the element with that `id`. A link is
 * blue and underlined unless styled. Its clickable area is its box, grown
 * by `hitSlop`; inside a `text`, it is each run of its text. `id` and
 * `debug` are as on `view`, and `debug` also shades the `hitSlop`. Inside a
 * `text` a link has no box, so it ignores `id`, `debug` and `hitSlop`.
 *
 * A link's strings are wrapped in a `text`, so a link that
 * holds strings may hold `text`s beside them but not views.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface LinkProps extends PlacementProps {
  readonly src: string;
  readonly hitSlop?: HitSlop | undefined;
  readonly id?: string | undefined;
  readonly bookmark?: Bookmark | undefined;
  readonly debug?: boolean | undefined;
}

/**
 * One candidate of an `ImageSet`: an image and its width in pixels.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface ImageCandidate {
  readonly src: string | AssetRequest;
  readonly width: number;
}

/**
 * Images of different widths to pick from, as HTML's `srcset` and `sizes`.
 *
 * **Details**
 *
 * The image picked is the narrowest at least as wide as `sizes`, or the
 * widest when none is. `sizes` is in points, or takes media conditions on
 * the page's width, such as `"(max-width: 400px) 100px, 200px"`; without
 * it, the page's width is used.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface ImageSet {
  readonly srcSet: readonly [ImageCandidate, ...ReadonlyArray<ImageCandidate>];
  readonly sizes?: string | number | undefined;
}

/**
 * Props of `image`.
 *
 * **Details**
 *
 * `src` is the image: its bytes, a `data:` URL, a URL or path, a request
 * with a method, headers and a body, or an `ImageSet` to pick from.
 * `PdfAssets` loads URLs and paths. Images are PNG or JPEG, and a JPEG's
 * EXIF orientation is applied.
 *
 * Without a width or height, an image fills the space its parent gives it,
 * keeping its ratio, and with one of them set it keeps its ratio; its height
 * stays within the page. `id` and `debug` are as on
 * `view`. An image is never split across pages.
 *
 * Inside a text, an image is one character of its line, sitting on the
 * baseline. Only its style's `width` and `height` apply, each the font size
 * when unset, `0` or a percentage, and the image fits inside them. Its
 * `bookmark` goes to the text; its other props are ignored.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface ImageProps extends Omit<PlacementProps, 'wrap'> {
  readonly src: AssetInput | ImageSet;
  readonly id?: string | undefined;
  readonly bookmark?: Bookmark | undefined;
  readonly debug?: boolean | undefined;
}

/**
 * Props of `imageBackground`, a `view` with an image behind its children.
 *
 * **Details**
 *
 * `src` takes what an `image`'s does. The image fills the content box, the
 * box inside its padding, under the children and over the background color
 * and borders, clipped by the corners' radii; `objectFit` and
 * `objectPosition` size and place it. It's laid out and split across pages
 * as a `view`, and each page's piece draws the whole image in its own box.
 * The other props are as on `view`.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface ImageBackgroundProps extends ViewProps {
  readonly src: AssetInput | ImageSet;
}

/**
 * A part of a hyphenated word, with the hyphen drawn when a line breaks
 * after it: `"-"`, or `null` for none.
 *
 * @stability experimental
 * @category props
 * @since 0.1.0
 */
export interface HyphenatedPart {
  readonly string: string;
  readonly hyphen?: '-' | null | undefined;
}

/**
 * The builder of `text`: an element whose children are strings, nested
 * `text` elements and links.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export class TextElement<out Msg, out R = never> extends Element<Msg, R, 'text', TextProps> {
  /**
   * Phantom: keeps the text methods through `View.WithRequirements`.
   *
   * @since 0.1.0
   */
  declare readonly '~With'?: TextElement<Msg, R | this['~Add']>;
  /**
   * Adds children: strings, nested `text` elements and links.
   *
   * @since 0.1.0
   */
  override children<This, const C extends ReadonlyArray<View.Input<Msg, unknown>>>(
    this: This,
    ...inputs: C
  ): View.WithRequirements<This, View.Requirements<C[number]>>;
  override children(...inputs: ReadonlyArray<View.Input<Msg, unknown>>): unknown {
    return View.withContent(this, inputs);
  }
}

/**
 * The builder of `link`: an element whose children are views, `text`s,
 * links and strings, or, inside a `text`, strings, `text`s and links.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export class LinkElement<out Msg, out R = never> extends Element<Msg, R, 'link', LinkProps> {
  /**
   * Phantom: keeps the link methods through `View.WithRequirements`.
   *
   * @since 0.1.0
   */
  declare readonly '~With'?: LinkElement<Msg, R | this['~Add']>;
  /**
   * Adds children: views, `text`s, links and strings.
   *
   * @since 0.1.0
   */
  override children<This, const C extends ReadonlyArray<View.Input<Msg, unknown>>>(
    this: This,
    ...inputs: C
  ): View.WithRequirements<This, View.Requirements<C[number]>>;
  override children(...inputs: ReadonlyArray<View.Input<Msg, unknown>>): unknown {
    return View.withContent(this, inputs);
  }
}

/**
 * An `image`, `imageBackground` or `link` before its `src` is set. It isn't a
 * child yet: setting `src` gives the element's builder.
 *
 * **Example** (Setting the source)
 *
 * ```ts
 * import { Pdf } from "@broadside/pdf"
 *
 * const logo = <M>(h: Pdf.H<M>) =>
 *   h.image.props({ src: "https://example.com/logo.png" }).style({ width: 80 })
 * ```
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Unsourced<out Builder, in Props extends { readonly src: unknown }> {
  /**
   * Sets the source.
   *
   * @since 0.1.0
   */
  readonly prop: (name: 'src', value: Props['src']) => Builder;
  /**
   * Sets the source and any other props.
   *
   * @since 0.1.0
   */
  readonly props: (properties: Props) => Builder;
}

/**
 * Any child of a PDF element: an element, a child component, an outlet, a
 * builder, or a hole. Text isn't one.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type NoTextInput<Msg, R = never> =
  | View.Element<Msg, R>
  | View.Child<Msg, R>
  | View.Outlet
  | View.ElementBuilder<Msg, R, any, any>
  | false
  | null
  | undefined
  | ReadonlyArray<
      | View.Element<Msg, R>
      | View.Child<Msg, R>
      | View.Outlet
      | View.ElementBuilder<Msg, R, any, any>
      | false
      | null
      | undefined
    >;

/**
 * The element builders the vocabulary adds to `h`, bound to a component's
 * message type.
 *
 * **Details**
 *
 * A template's root is one `document`, whose children are `page`s. Pages,
 * views, image backgrounds and links hold views, `text`s, links, images and
 * image backgrounds, and `text` holds strings, `text`s, links and images.
 * Only `text` and `link` hold strings.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export interface Tags<Msg> {
  readonly document: View.Shorthand<DocumentElement<Msg>>;
  readonly page: View.Shorthand<Element<Msg, never, 'page', PageProps>>;
  readonly view: View.Shorthand<Element<Msg, never, 'view'>>;
  readonly text: View.Shorthand<TextElement<Msg>>;
  readonly link: Unsourced<LinkElement<Msg>, LinkProps>;
  readonly image: Unsourced<VoidElement<Msg, never, 'image'>, ImageProps>;
  readonly imageBackground: Unsourced<
    Element<Msg, never, 'imageBackground', ImageBackgroundProps>,
    ImageBackgroundProps
  >;
}

/**
 * The type-level PDF vocabulary.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export interface Elements extends View.Elements {
  readonly Tags: Tags<this['Msg']>;
  readonly Host: Host;
}

/**
 * The view helper for reusable view functions, without a component
 * definition: `<M>(h: Pdf.H<M>, ...)`.
 *
 * @stability experimental
 * @category utility types
 * @since 0.1.0
 */
export type H<Msg> = View.WithTags<Msg, unknown, Elements>;

/**
 * The vocabulary's name.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export const name = 'pdf';

const builders = {
  document: View.shorthand(new DocumentElement<never>('document')),
  page: View.shorthand(new Element<never, never, 'page', PageProps>('page')),
  view: View.shorthand(new Element<never, never, 'view'>('view')),
  text: View.shorthand(new TextElement<never>('text')),
  link: new LinkElement<never>('link'),
  image: new VoidElement<never, never, 'image'>('image'),
  imageBackground: new Element<never, never, 'imageBackground', ImageBackgroundProps>(
    'imageBackground',
  ),
};

/**
 * The root element builders installed on `h`, one per tag.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export const tags: { readonly [K in keyof Tags<never>]: Tags<never>[K] } = builders;

/**
 * The vocabulary alone: its name and its tags. Pass it to effect/ui's
 * `Component.define`, as `elements`, for a document that `Pdf.template` can't
 * write, such as one that runs a query.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export const vocabulary: View.Vocabulary<Elements> = {
  name,
  tags: builders,
  textParents: ['text', 'link'],
};

/**
 * What `template` returns: a template's name and props, finished by `make`.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Definition<Name extends string, Props> {
  /** Finishes the template. */
  readonly make: <UV extends View.Content<never, any>>(options: {
    /** What the template renders. Its props are `h.props`. */
    readonly view: (h: View.WithTags<never, Props, Elements>) => UV;
  }) => Component.Component<
    Name,
    Props,
    {},
    never,
    never,
    Exclude<View.Requirements<UV>, Command.FrameworkService>,
    Elements
  >;
}

/**
 * Defines a stateless PDF template: its name and props, then its view in
 * `make`, as effect/ui's `Component.define` does.
 *
 * **When to use**
 *
 * Use it for a template that needs only its props, and a plain function of `h`
 * for a piece of its view. A template that runs queries, has slots, reads
 * shared state, or handles a child's events or a Layer's failure is written
 * with effect/ui's `Component.define`, given `Pdf.vocabulary`.
 *
 * **Details**
 *
 * `make` returns an effect/ui component with an empty Model and no messages, so
 * it renders, nests, loads lazily and takes provided Layers as any component
 * does. The services its children need are the template's too.
 *
 * A template has no message for `Component.provide`'s `onFailure`, so a Layer
 * that can fail is provided through `Layer.orDie`: its failure then fails the
 * render with `RenderError`.
 *
 * **Example** (A one-page invoice)
 *
 * ```ts
 * import { Pdf } from "@broadside/pdf"
 * import { Schema } from "effect"
 *
 * export const Invoice = Pdf.template({
 *   name: "Invoice",
 *   props: Schema.Struct({ number: Schema.Finite })
 * }).make({
 *   view: (h) => h.document(h.page(h.text(`Invoice ${h.props.number}`)))
 * })
 * ```
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export function template<const Name extends string, Props = {}>({
  name,
  props,
}: {
  /** Names the template in a `RenderError`. */
  readonly name: Name;
  /** The Schema of the props. None by default. */
  readonly props?: Schema.Codec<Props, any> | undefined;
}): Definition<Name, Props> {
  return {
    make: ({ view }) =>
      Component.define({
        name,
        props,
        // oxlint-disable-next-line broadside/prefer-null-model -- The published template type names `{}` as its Model
        model: Schema.Struct({}),
        message: Schema.Never,
        elements: vocabulary,
      }).make({ init: () => ({}), update: {}, view }),
  };
}

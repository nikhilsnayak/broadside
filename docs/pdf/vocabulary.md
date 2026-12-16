# PDF vocabulary

Owns the elements `@broadside/pdf` puts on `h`, their props and where text may go. `h.document`,
`h.page`, `h.view`, `h.text`, `h.link`, `h.image` and `h.imageBackground` are built.

The precedent is `@effect/ui-native` (`vendor/effect/packages/ui/native/src/Native.ts`), which
declares its own `text` element. The reference is react-pdf's primitives and their types
(`vendor/react-pdf/packages/primitives`, `vendor/react-pdf/packages/types`).

- The vocabulary module is `Pdf.ts`, shaped like `Email.ts`.
- The elements are react-pdf's primitives under lower-case names: `h.document`, `h.page`, `h.view`,
  `h.text`, `h.image`, `h.imageBackground` and `h.link`. Their props keep react-pdf's names and
  values, with one prop per fact: an alias react-pdf accepts beside another prop, such as `href`
  beside `src` on a link or `source` beside `src` on an image or image background, is left out,
  and props that only mean something together are one value, so a model can't state something
  invalid.
- `h.image`, `h.imageBackground` and `h.link` need a `src`, optional in react-pdf, so each is a child
  only once `.prop` or `.props` has set it: `h.image.props({ src }).style(…)`. From untyped code, a
  missing `src` is a defect. An empty link `src` links nowhere, as in react-pdf.
- `h.text` is react-pdf's `Text` element, replacing effect/ui's text-node helper, as `ui-native`'s
  `text` does. Strings go where react-pdf allows them; anywhere else is rejected when the view is
  built, as in `ui-native`.
- Props are set with `.prop(name, value)` or `.props({...})`, typed by each element's props, as
  `ui-native` types its props; any other name doesn't compile. `.style()` merges into the `style`
  prop, a later call overriding and `undefined` removing a property.
- The builder types rule out children on an image, a style on the document, and attributes, which the
  renderer doesn't read. A wrong element in a parent, such as a view in the document, compiles and
  dies when rendered. A border shorthand's type asks for its width, style and color, because
  react-pdf's parser ignores any other form.
- A template's root is one `h.document`, whose children are pages. Pages, views and links hold
  views, texts, links, images and image backgrounds, and so do image backgrounds; a text holds
  strings, texts, links and images, as in react-pdf. A link may hold strings beside texts but not
  beside views, since react-pdf wraps them in a text; react-pdf drops such strings, and the port
  dies instead. The renderer dies on any other shape, since it's a programming error rather than
  a failure to report.
- `h.document` is the root. Its props are the document's metadata, with react-pdf's names: `title`,
  `author`, `subject`, `keywords`, `creator`, `producer`, `language`, `creationDate`,
  `modificationDate`, `pageMode` and `pageLayout`. There is no head module: react-pdf keeps metadata
  on `Document`, not in the tree.
- `.style()` takes react-pdf's style object, camelCase properties with numbers in points or unit
  strings, typed after react-pdf's style types. Its layout meaning is in [Layout](layout.md).
- `h.text` takes react-pdf's `hyphenationCallback` and `hyphenationPenalty` props. The callback
  receives the word and the built-in hyphenation, and returns parts as strings or
  `{ string, hyphen }`, as in react-pdf. A callback that throws is a defect, like a style that
  doesn't parse: the render dies with its error.
- `h.page`, `h.view` and `h.text` take react-pdf's `debug` prop, which shades the box model and
  labels the box with its size. A nested `text` has no box of its own, so it ignores `debug`, as
  in react-pdf.
- `h.link` takes react-pdf's `src` and `hitSlop` props. `src` is a URL, or `#id` to go to the
  element whose `id` prop names it; `h.page`, `h.view`, `h.text` and `h.link` take `id`. The
  destination is the box's top left relative to its parent, ignoring transforms, as in react-pdf.
  A nested text and a link inside a text have no box, so they ignore `id`, `debug` and `hitSlop`.
  A link is blue and underlined unless its style says otherwise. A link whose children include
  strings has them wrapped in a text, as react-pdf's link substitution does. Its
  clickable area is its box grown by `hitSlop`; inside a text, each run of its text is clickable.
- `h.page`, `h.view`, `h.imageBackground`, `h.text`, `h.link` and `h.image` take react-pdf's
  `bookmark` prop, an entry in the document outline that nests under the nearest element around
  it with one. It takes react-pdf's object form only, without the string shorthand, and its type
  rules out `fit` beside `top`, `left` or `zoom`, which react-pdf ignores; from untyped code, that
  is a defect.
  The entry goes to the element's top left, measured from its parent as an `id` is; a nested
  text or a link inside a text goes to its text's.
- Bookmarks differ from react-pdf where it misplaces entries: the port keeps an explicit `0` for
  `top` and `left`, which react-pdf reads as unset; it writes `left` as given, where pdfkit writes
  the page's width minus it, so its comparison files come from react-pdf with that line fixed; a
  nested text or a link inside a text goes to its text, where react-pdf goes to the page's top
  left; it adds an element's entry once, where react-pdf repeats a fixed element's on every page
  and a split text's on each page it reaches; and it nests the bookmarks in `render` output under
  the one around the element, one entry per page, where react-pdf nests each under the last such
  entry before it, titled "undefined" when given as a string. `false` and `null` mean no
  bookmark, as in react-pdf. Like pdfkit, an expanded entry counts its own entries, not every
  open one below it.
- A link passes its styles on to its text as a view does, without `backgroundColor`, so linked text
  has no background unless a text inside the link sets one, as in react-pdf.
- `h.link` takes `debug` too, which also shades its `hitSlop`, as in react-pdf.
- `h.image` takes `src`: bytes, a `data:` URL, a URL or path, a request with react-pdf's `method`,
  `headers`, `body` and `credentials`, or an image set. The image set holds react-pdf's `srcSet`
  as a non-empty list of `{ src, width }` and its `sizes`, so `sizes` can't be given without a
  set. A `GET` request can't have a body, and `HEAD`, which never returns a file, is left out. An
  image takes `id` and `debug` as a view does.
- An image inside a text sits in its line as one character as wide as the image, its bottom on
  the baseline, as in react-pdf. It reads only `width` and `height` from its style, each the font
  size when unset, `0` or a percentage, and fits the image inside that box, keeping its
  proportions. Like a nested text, it ignores its other props, except `bookmark`, which goes to
  its text. It loads and embeds as a block image does: [Assets](assets.md). An image in a
  text's `render` output is drawn, where react-pdf draws nothing.
- `h.imageBackground` is a view with an image behind its children, as react-pdf's
  `ImageBackground`. It takes a view's props and `src` as an image does, without react-pdf's
  `imageStyle`, which react-pdf never reads, and `cache`. Its image fills its box inside the
  padding, over its background color and borders and under its children, clipped by its radii,
  and sized and placed by `objectFit` and `objectPosition`. Each piece of a split one draws the
  whole image in its own box, as in react-pdf. It loads as an image does: [Assets](assets.md).
- `h.view`, `h.imageBackground`, `h.text`, `h.link` and `h.image` take react-pdf's `fixed`,
  `break`, `wrap` and `minPresenceAhead` props, except `wrap` on an image, which never splits.
  `h.text` takes `orphans` and `widows`, and `h.page` takes `wrap`. `h.view`,
  `h.imageBackground` and `h.text` take `render`, called with `PageNumbers`: [Layout](layout.md)
  owns how they paginate.

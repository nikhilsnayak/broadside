# PDF layout

Owns how a document is laid out: styles, units, flexbox, fonts, text and page breaking. Page sizes,
units, the flexbox layout of views, the styles boxes are drawn with, fonts and text are built;
floats and page breaking are not yet: [Status](../status.md) tracks it.

The references are react-pdf's `layout`, `stylesheet`, `textkit`, `font` and `hyphenate` packages
(`vendor/react-pdf/packages/`) and pdfkit's fonts (`vendor/pdfkit/lib/font`).

- Layout ports react-pdf's layout steps in their order, leaving out SVG, page templates and the
  experimental pagination engine. Until page breaking lands, a page is laid out once, at its
  size's height or, without one, as tall as its content: the layout react-pdf's pagination ends
  with for a page whose content fits.
- Each step is a function from one immutable tree to the next. Yoga's nodes live only while a page
  is measured, and are freed after it.
- Flexbox is computed by `yoga-layout`, the engine react-pdf uses, loaded through its asynchronous
  WebAssembly entry so it works in browsers. [Conventions](../engineering/conventions.md) says why it
  is a dependency.
- Styles and units follow react-pdf's stylesheet: `pt` by default, and `in`, `mm`, `cm`, `px`, `vh`,
  `vw` and `rem`. Media queries in styles are left out until someone needs them.
- Colors are parsed once, while styles resolve, into channels and an opacity, as react-pdf's
  stylesheet and renderer parse them between them with `color-string`. That package and its
  named colors are ported rather than depended on.
- After layout, percentage radii resolve against the box's shorter side and transform origins
  against its size, and children inherit react-pdf's inheritable styles: `color`, the font,
  `letterSpacing`, `lineHeight`, `opacity`, `textAlign`, `textDecoration` and `textTransform`, and,
  within text, `backgroundColor`. Nested decorations combine, as in react-pdf. A border width is set
  on the yoga node, so it takes room; a percentage border width is a defect.
- Fonts are the 12 standard fonts react-pdf can use: Helvetica, Times and Courier, each regular,
  bold, italic and bold italic. Their metrics and kerning are pdfkit's pre-converted tables, ported
  as data. A character outside the WinAnsi encoding has no glyph, as in react-pdf.
- Text ports react-pdf's text engine for left-to-right text: Knuth–Plass line breaking,
  justification, decoration and truncation. Built-ins replace its Unicode libraries:
  - text direction is always left to right, so right-to-left text renders left to right;
  - script detection uses `\p{Script=…}` regular expressions, and must split text into the same
    runs as react-pdf, since a split changes kerning;
  - emoji detection ports emoji-regex-xs's pattern, the one react-pdf uses, only so text splits
    into react-pdf's runs; drawing emoji is left out.
- Hyphenation is English, on by default, as in react-pdf: Liang's algorithm with react-pdf's
  English patterns, ported as data. A text's `hyphenationCallback` replaces it. Hyphenated words
  are cached for one render, where react-pdf caches them for the process, so the cache can't grow
  with every document a server renders.
- A text is measured by yoga with react-pdf's measure function, so its lines are those of the
  first width yoga asks about, and a text in a shrinking container keeps react-pdf's alignment
  offset.
- Page breaking ports react-pdf's default engine: `wrap`, `break`, `fixed`, `minPresenceAhead`,
  `orphans`, `widows`, and the `render` prop that draws page numbers.
  react-pdf 4.9.2 hangs paginating some multi-line text with a tall line height, such as
  `lineHeight: 20` at `fontSize: 10`; the port must not.

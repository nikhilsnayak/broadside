# Status and open decisions

Owns unfinished work and unanswered decisions. Requirements live in their owning topics; this page
links to them. Remove an entry once it's resolved.

## Unfinished work

`@broadside/pdf` is being built in slices, each reviewed and committed on its own. Its package stays
private until the last one lands. Its rules are in [Product](product.md#pdf) and the
[PDF topics](README.md#find-the-owner).

1. Drawing boxes: colors, backgrounds, opacity, borders and their radii, rounded clipping,
   transforms and `debug`: [Layout](pdf/layout.md), [Vocabulary](pdf/vocabulary.md). Border widths
   land here rather than with the layout, because react-pdf draws a border wherever one has a
   width.
2. Text: the standard fonts, line breaking, hyphenation, floats and drawing:
   [Layout](pdf/layout.md). The fonts land here because pdfkit writes a font only once text uses
   it, and floats because they shape the text around them.
3. Images, links and `PdfAssets`: [Assets](pdf/assets.md).
4. Page breaking: [Layout](pdf/layout.md).

## Open questions

None.

# Status and open decisions

Owns unfinished work and unanswered decisions. Requirements live in their owning topics; this page
links to them. Remove an entry once it's resolved.

## Unfinished work

`@broadside/pdf` is being built in slices, each reviewed and committed on its own. Its package stays
private until the last one lands. Its rules are in [Product](product.md#pdf) and the
[PDF topics](README.md#find-the-owner).

1. Text: the standard fonts, line breaking, hyphenation, floats, drawing and `debug`:
   [Layout](pdf/layout.md). The fonts land here because pdfkit writes a font only once text uses
   it, floats because they shape the text around them, and `debug` because it labels each box with
   its size in text.
2. Images, links and `PdfAssets`: [Assets](pdf/assets.md).
3. Page breaking: [Layout](pdf/layout.md).

## Open questions

None.

# Status and open decisions

Owns unfinished work and unanswered decisions. Requirements live in their owning topics; this page
links to them. Remove an entry once it's resolved.

## Unfinished work

`@broadside/pdf` is being built in slices, each reviewed and committed on its own. Its package stays
private until the last one lands. Its rules are in [Product](product.md#pdf) and the
[PDF topics](README.md#find-the-owner).

1. Page breaking: [Layout](pdf/layout.md).
2. Bookmarks: react-pdf's `bookmark` prop, which builds the document outline.
3. Images inside text, which react-pdf lays out as glyphs within a line.
4. `ImageBackground` and SVG images.

## Open questions

None.

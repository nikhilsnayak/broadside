# Status and open decisions

Owns unfinished work and unanswered decisions. Requirements live in their owning topics; this page
links to them. Remove an entry once it's resolved.

## Unfinished work

1. `@broadside/pdf` is private: its `package.json` sets `private`, so releases skip it. Making it
   public adds it to the root README beside `@broadside/email`. Its rules are in
   [Product](product.md#pdf) and the [PDF topics](README.md#find-the-owner).
2. The [PDF kit](pdf/kit.md) has no `TableOfContents`: it needs the renderer to report the page
   each `id` lands on, which it doesn't yet.

## Open questions

None.

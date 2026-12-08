# Status and open decisions

Owns unfinished work and unanswered decisions. Requirements live in their owning topics; this page
links to them. Remove an entry once it's resolved.

## Unfinished

- **Kit**: `Markdown`. ([Kit](library/kit.md))
- **Plain text and pretty output**: `render`'s `plainText` and `pretty`, without dependencies.
- **Preview server**: a Vite plugin with `Case` sample data. ([Product](product.md#scope))

## Open questions

- **CodeBlock highlighter**: react-email uses Prism, a third-party dependency the library can't take.
- **Publishing**: the package is private, and its `effect` peer range comes from the workspace
  catalog, which pins one version when published.

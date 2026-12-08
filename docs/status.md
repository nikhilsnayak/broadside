# Status and open decisions

Owns unfinished work and unanswered decisions. Requirements live in their owning topics; this page
links to them. Remove an entry once it's resolved.

## Unfinished

- **Render failures**: `RenderError` for failed children, missed instances, a nested `<body>` and
  unsettled head conflicts. ([Failure](library/rendering.md#failure))
- **Requirement guard**: reject a template with requirements at compile time, and document that
  `Component.provide` hides them. ([Failure](library/rendering.md#failure))
- **Kit**: the structural components, then `Button` and `CodeInline`, then `Markdown`. ([Kit](library/kit.md))
- **Plain text and pretty output**: `render`'s `plainText` and `pretty`, without dependencies.
- **Preview server**: a Vite plugin with `Case` sample data. ([Product](product.md#scope))

## Open questions

- **Outlook markup in `h.mso`**: react-email's `Button` writes a bare `hidden` attribute and raw
  `&#8202;` entities inside its MSO comment, which the vocabulary can't produce. Decide before `Button`.
- **CodeBlock highlighter**: react-email uses Prism, a third-party dependency the library can't take.
- **Publishing**: the package is private, and its `effect` peer range comes from the workspace
  catalog, which pins one version when published.

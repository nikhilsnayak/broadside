# PDF kit

Owns the components in `@broadside/pdf/kit`. react-pdf has no components to port, so each one
earns its place by a layout that templates otherwise rebuild by hand. Precedents: the
[email kit](../email/kit.md) and effect/ui's kit `Button` in
`vendor/effect/packages/effect/src/ui/kit/Button.ts`.

- A kit component is a CapitalCase view function, `(h, options)`, as in the email kit. `h` is typed
  by the tags it uses, and `options` is `{ props }`, with `props` optional when every prop is.
- It returns the builder of its outermost element, so a caller chains `style` and `props` on it,
  as on the tag. It sets the styles its layout needs, and may set defaults for the rest, such as
  `Watermark`'s size, color and opacity, which a chained `.style()` overrides. Otherwise colors,
  fonts and borders come from the caller.
- A component that only sets one prop or style isn't a component: `h.image.prop('src', …)` and a
  styled `h.view` say it as well.
- Each component has an example in `examples/pdf` whose react-pdf twin builds the same tree by
  hand, so parity proves the output. The kit's tests cover the cases the examples don't reach.
- `Table` and `List` infer the services their cells and items need, as `.children()` does, so the
  template requires them. A `Table` row's type has one cell per column.
- `Watermark` is `100vw` by `100vh` rather than inset: a page is first laid out as tall as its content,
  and a text that doesn't fit an inset box then is left out, as in react-pdf.
- No kit component has state.

| Component    | What it owns                                                                   |
| ------------ | ------------------------------------------------------------------------------ |
| `Table`      | One width and alignment per column; the header `fixed`, each row `wrap: false` |
| `List`       | A marker column beside the content, so wrapped lines hang; numbers by index    |
| `PageNumber` | A `fixed` text that writes the numbers once they are final                     |
| `Watermark`  | A `fixed` view covering the page, its text centred and turned 45 degrees       |

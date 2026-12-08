# Email kit

Owns how react-email's components are rebuilt on the vocabulary. Precedents: the kit
`Button` in `vendor/effect/packages/effect/src/ui/kit/Button.ts`, native's kit under
`vendor/effect/packages/ui/native/src/kit/`, and react-email's components under
`vendor/react-email/packages/react-email/src/components/`.

- A kit component is a CapitalCase view function, `(h, options?)`, as effect/ui's kit `Button` is.
  `h` is typed by the tags it uses. `options` is `{ props? }`, with `props` required only when it holds a
  required value, as `Markdown`'s `source` is. `props` holds only what
  react-email's component adds to its element, under react-email's names and defaults. There is no
  `element` option: effect/ui's exists to stack headless parts, which email doesn't have.
- It returns the builder of its outermost element, so a caller chains `style`, `attr`, `class` and
  `children` on it, as on the tag. Its `forward` builds the markup from what the caller chained:
  where react-email splits the caller's style and props between elements, such as `Body` giving its
  cell the style and its `<body>` the background, `forward` splits them the same way.
- The output is byte-for-byte react-email's for the same props, in attribute order too, apart from
  the [differences from react-email](rendering.md#differences-from-react-email). Tests take it from
  rendering react-email.
- No kit component has state.
- `Html`, `Head`, `Preview` and `Font` aren't components: the renderer and [Head](head.md) cover
  them. `Tailwind` is out, and `CodeBlock` waits on its highlighter.

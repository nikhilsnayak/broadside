# Kit

Owns how react-email's components are rebuilt on the vocabulary. Unimplemented. Precedents: the kit
`Button` in `vendor/effect/packages/effect/src/ui/kit/Button.ts`, native's kit under
`vendor/effect/packages/ui/native/src/kit/`, and react-email's components under
`vendor/react-email/packages/react-email/src/components/`.

- A kit component is a CapitalCase view function, `(h, options)`, as effect/ui's kit `Button` is.
  `options` is `{ props, element? }`, and `props` keeps react-email's names and defaults.
- It returns the builder, so a caller chains `style`, `attr` and `children` on it. Whatever depends on
  the caller's chain, such as styles derived from padding, is written in `forward`.
- No kit component has state.
- `Html`, `Head`, `Preview` and `Font` aren't components: the renderer and [Head](head.md) cover
  them. `Tailwind` is out, and `CodeBlock` waits on its highlighter.

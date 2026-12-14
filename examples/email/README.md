# Email examples

Email templates written with `@broadside/email`, each beside its twin written with react-email.
Both render the same HTML and plain text, apart from the differences
[Email rendering](../../docs/email/rendering.md#differences-from-react-email) lists, and
`parity.test.ts` checks it.

| Example                            | What it shows                                                                          |
| ---------------------------------- | -------------------------------------------------------------------------------------- |
| [`welcome`](welcome)               | An image, a heading, a button and an inline link                                       |
| [`password-reset`](password-reset) | A web font in the head, inline code and a button                                       |
| [`receipt`](receipt)               | Rows and columns of order items, with thumbnails and a computed total                  |
| [`newsletter`](newsletter)         | A hero image, two-column articles, sub-headings and a `lang`                           |
| [`digest`](digest)                 | Markdown: lists, a table, code, an image, a rule and a block quote                     |
| [`security-alert`](security-alert) | A title and meta tags, dark-mode CSS with classes, raw table tags, Outlook-only markup |
| [`invitation-rtl`](invitation-rtl) | Right-to-left Arabic, with `dir` and `lang`                                            |

All but `invitation-rtl` end with [`shared/footer`](shared/footer), a child component with its own
props, beside its React twin.

Each folder holds `broadside.ts` and `react-email.tsx`. The same button in each:

```ts
Button(h)
  .attr('href', 'https://example.com/start')
  .style(styles.button)
  .children('Open your workspace');
```

```tsx
<Button style={styles.button} href="https://example.com/start">
  Open your workspace
</Button>
```

## Running

From the repository root, after `pnpm install`:

```sh
pnpm --filter @broadside/examples-email render
pnpm --filter @broadside/examples-email test
```

`render` writes each example to `out/` as HTML and plain text. `test` renders each with both
libraries and compares them.

Waiting on Layers, queries and `Component.lazy`, and failing with `RenderError`, have no react-email
counterpart to compare against, so they aren't examples; the package's own tests cover them.

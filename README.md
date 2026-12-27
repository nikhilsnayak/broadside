# Broadside

Renders [Effect UI](https://ui.effect.website/) components to documents that are rendered once, not
kept live: emails and PDFs. Templates are written with the builder `h`, no JSX.

| Package                              | What it renders                                                             |
| ------------------------------------ | --------------------------------------------------------------------------- |
| [`@broadside/email`](packages/email) | Email, as HTML and plain text: a port of [react-email](https://react.email) |
| [`@broadside/pdf`](packages/pdf)     | PDF files: a port of [react-pdf](https://react-pdf.org)                     |

Each package's README covers its modules and usage.

- [examples/email](examples/email) and [examples/pdf](examples/pdf) hold templates written with
  Broadside, each beside its react-email or react-pdf twin. Tests check that both render the same:
  the same bytes for PDFs, except four that are [laid out differently](docs/engineering/examples.md),
  and the same HTML and plain text for emails, apart from the
  [documented differences](docs/email/rendering.md#differences-from-react-email).
- [benchmarks](benchmarks) compares render time, startup time and bundle size with react-email and
  react-pdf.
- [docs/](docs/README.md) holds the design intent, constraints and differences from the projects
  ported.

## Development

Use the Node.js version in [.node-version](.node-version) and the pnpm version in
[package.json](package.json).

```sh
pnpm install
pnpm run ready
```

`pnpm run ready` checks formatting, lint and types, builds the packages and runs the tests.
`pnpm vendor:sync all` refreshes the pinned Effect, react-email, react-pdf and pdfkit sources under
`vendor/`, which are read-only reference material.

## Credits

Broadside's packages are ports, mainly of these projects:

| Package            | Ported from                                          | License                                          |
| ------------------ | ---------------------------------------------------- | ------------------------------------------------ |
| `@broadside/email` | [react-email](https://github.com/resend/react-email) | MIT, Copyright 2024 Plus Five Five, Inc.         |
| `@broadside/pdf`   | [react-pdf](https://github.com/diegomura/react-pdf)  | MIT, Copyright (c) 2017-present Diego Muracciole |
| `@broadside/pdf`   | [pdfkit](https://github.com/foliojs/pdfkit)          | MIT, Copyright (c) 2014 Devon Govett             |

Each package's notices list everything it ports, with the license texts:
[email](packages/email/THIRD_PARTY_NOTICES.md) and [PDF](packages/pdf/THIRD_PARTY_NOTICES.md).

## License

[MIT](LICENSE)

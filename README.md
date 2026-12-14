# Broadside

Renders [Effect UI](https://ui.effect.website/) components to documents that are rendered once, not
kept live. Components are written with the builder `h`, no JSX.

| Package                              | What it renders                                                             |
| ------------------------------------ | --------------------------------------------------------------------------- |
| [`@broadside/email`](packages/email) | Email, as HTML and plain text: a port of [react-email](https://react.email) |

Each package's README covers its modules and usage. [examples/email](examples/email) holds email
templates written with Broadside, each beside its react-email twin, rendering the same HTML apart
from the documented differences. [docs/](docs/README.md) holds the design intent, constraints and
differences from the projects ported.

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

The email components, their props, defaults and rendered output, and the plain-text conversion are
ported from [react-email](https://github.com/resend/react-email), MIT License, Copyright 2024 Plus
Five Five, Inc.

## License

[MIT](LICENSE)

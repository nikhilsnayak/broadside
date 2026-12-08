# effect-ui-email

Email templates for [Effect UI](https://ui.effect.website/): a port of
[react-email](https://react.email) to `effect/ui`, written with the builder `h`, no JSX.

The library is [`packages/email`](packages/email), published as `effect-ui-email`; its
[README](packages/email/README.md) covers the modules and usage. [docs/](docs/README.md) holds the
design intent, constraints and differences from react-email.

## Development

Use the Node.js version in [.node-version](.node-version) and the pnpm version in
[package.json](package.json).

```sh
pnpm install
pnpm run ready
```

`pnpm run ready` checks formatting, lint and types, and runs the tests. `pnpm vendor:sync all`
refreshes the pinned Effect and react-email sources under `vendor/`, which are read-only reference material.

## Credits

The email components, their props, defaults and rendered output, and the plain-text conversion are
ported from [react-email](https://github.com/resend/react-email), MIT License, Copyright 2024 Plus
Five Five, Inc.

## License

[MIT](LICENSE)

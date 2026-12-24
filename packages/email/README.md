# `@broadside/email`

Email templates for `effect/ui`: an email vocabulary, head entries and a renderer to HTML and plain
text.

## Install

```sh
pnpm add @broadside/email effect
```

It needs the `effect` version its peer dependency names. The package is experimental, as `effect/ui`
is: while it is on 0.x, a breaking change bumps the minor version.

## A template

```ts
// Welcome.ts
import { Email, EmailHead } from '@broadside/email';
import { Body, Button, Container, Heading, Text } from '@broadside/email/kit';
import { Schema } from 'effect';

export const Welcome = Email.template({
  name: 'Welcome',
  props: Schema.Struct({ name: Schema.String }),
}).make({
  head: ({ props }) => [EmailHead.preview(`Welcome, ${props.name}`)],
  view: (h) =>
    Body(h).children(
      Container(h).children(
        Heading(h).children(`Hi ${h.props.name}`),
        Text(h).children('Your account is ready.'),
        Button(h).attr('href', 'https://example.com').children('Get started'),
      ),
    ),
});
```

## Modules

- `Email`: `Email.template`, `Email.H`, the email-safe tags on `h` (`table`, `td`, `a`, `p`, `img` and
  more), `h.mso` for Outlook-only markup, `Email.Host`, and `Email.vocabulary`, for a template that
  needs effect/ui's `Component.define`, such as one that runs a query
- `EmailHead`: head entries (`preview`, `font`, `meta`, `style`, `lang` and `dir`), and the fold that
  merges a template tree's entries into one `EmailHead`
- `EmailRender`: `render`, which renders a template with its props to the HTML document a mail
  client reads, `plainText`, which renders it to the email's text part, and `renderParts`, which
  renders it once to both
- `@broadside/email/kit`: email components, called with the template's `h`, such as `Body`,
  `Container`, `Section`, `Row`, `Column`, `Heading`, `Text`, `Hr`, `Img`, `Link`, `Button`,
  `CodeInline` and `Markdown`

## Previewing

Render a template's HTML and text parts to files, and open the HTML in a browser:

```ts
import { writeFileSync } from 'node:fs';

import { EmailRender } from '@broadside/email';
import { Effect } from 'effect';

import { Welcome } from './Welcome.ts';

const { html, text } = await Effect.runPromise(EmailRender.renderParts(Welcome, { name: 'Ada' }));
writeFileSync('welcome.html', html);
writeFileSync('welcome.txt', text);
```

## Credits

`@broadside/email` is a port. Each ported module credits its source, and the full license texts are
in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

| Ported from                                          | What                                                                                  | License                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| [react-email](https://github.com/resend/react-email) | Components, their props, defaults and rendered output, and the plain-text conversion  | MIT, Copyright 2024 Plus Five Five, Inc.               |
| [React](https://github.com/facebook/react)           | Rules for writing tags, attributes and CSS, escaping, and the unitless CSS properties | MIT, Copyright (c) Meta Platforms, Inc. and affiliates |

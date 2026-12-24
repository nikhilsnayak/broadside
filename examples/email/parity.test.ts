import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { render } from 'react-email';

import { Digest } from './digest/react-email.tsx';
import { examples } from './examples.ts';
import { Invitation } from './invitation-rtl/react-email.tsx';
import { Newsletter } from './newsletter/react-email.tsx';
import { PasswordReset } from './password-reset/react-email.tsx';
import { props } from './props.ts';
import { Receipt } from './receipt/react-email.tsx';
import { SecurityAlert } from './security-alert/react-email.tsx';
import { Welcome } from './welcome/react-email.tsx';

const twins: Record<keyof typeof props, ReactElement> = {
  welcome: createElement(Welcome, props.welcome),
  'password-reset': createElement(PasswordReset, props['password-reset']),
  receipt: createElement(Receipt, props.receipt),
  newsletter: createElement(Newsletter, props.newsletter),
  'security-alert': createElement(SecurityAlert, props['security-alert']),
  'invitation-rtl': createElement(Invitation, props['invitation-rtl']),
  digest: createElement(Digest, props.digest),
};

const headingsAsWritten = {
  selectors: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((selector) => ({
    selector,
    options: { uppercase: false },
  })),
};

function comparable(html: string) {
  return html
    .replaceAll(/<!--(?:\$|\/\$|html|head|body| )-->/gu, '')
    .replaceAll(' data-id="__react-email-column"', '')
    .replaceAll(' data-id="react-email-markdown"', '')
    .replaceAll('<hr />', '<hr/>')
    .replaceAll(/<img([^>]*[^/])>/gu, '<img$1/>')
    .replaceAll(' hidden>', ' hidden="">')
    .replaceAll('&#8202;', ' ')
    .replaceAll('&#8203;', '​');
}

describe('the examples render as their react-email twins do', () => {
  for (const example of examples) {
    it.effect(example.name, () =>
      Effect.gen(function* () {
        const html = yield* example.html;
        const expected = yield* Effect.promise(() => render(twins[example.name]));
        assert.strictEqual(html, comparable(expected));
      }),
    );

    it.effect(`${example.name} as plain text`, () =>
      Effect.gen(function* () {
        const text = yield* example.text;
        const expected = yield* Effect.promise(() =>
          render(twins[example.name], {
            plainText: true,
            htmlToTextOptions: headingsAsWritten,
          }),
        );
        assert.strictEqual(text, expected);
      }),
    );
  }
});

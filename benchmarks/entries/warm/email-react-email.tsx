import { Digest } from '@broadside/examples-email/digest/react-email.tsx';
import { props } from '@broadside/examples-email/props.ts';
import { Receipt } from '@broadside/examples-email/receipt/react-email.tsx';
import { createElement } from 'react';
import { render } from 'react-email';

export const documents = {
  receipt: () => render(createElement(Receipt, props.receipt)),
  digest: () => render(createElement(Digest, props.digest)),
};

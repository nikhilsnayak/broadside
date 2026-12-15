import { props } from '@broadside/examples-email/props.ts';
import { Receipt } from '@broadside/examples-email/receipt/react-email.tsx';
import { createElement } from 'react';
import { render } from 'react-email';

export const main = () => render(createElement(Receipt, props.receipt));

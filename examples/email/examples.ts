import { EmailRender } from '@broadside/email';

import { Digest } from './digest/broadside.ts';
import { Invitation } from './invitation-rtl/broadside.ts';
import { Newsletter } from './newsletter/broadside.ts';
import { PasswordReset } from './password-reset/broadside.ts';
import { props } from './props.ts';
import { Receipt } from './receipt/broadside.ts';
import { SecurityAlert } from './security-alert/broadside.ts';
import { Welcome } from './welcome/broadside.ts';

export const examples = [
  { name: 'welcome', parts: EmailRender.renderParts(Welcome, props.welcome) },
  {
    name: 'password-reset',
    parts: EmailRender.renderParts(PasswordReset, props['password-reset']),
  },
  { name: 'receipt', parts: EmailRender.renderParts(Receipt, props.receipt) },
  { name: 'newsletter', parts: EmailRender.renderParts(Newsletter, props.newsletter) },
  {
    name: 'security-alert',
    parts: EmailRender.renderParts(SecurityAlert, props['security-alert']),
  },
  { name: 'invitation-rtl', parts: EmailRender.renderParts(Invitation, props['invitation-rtl']) },
  { name: 'digest', parts: EmailRender.renderParts(Digest, props.digest) },
] as const;

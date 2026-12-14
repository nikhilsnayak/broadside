import { EmailRender } from '@broadside/email';

import { Digest } from './digest/broadside.ts';
import { Invitation } from './invitation-rtl/broadside.ts';
import { Newsletter } from './newsletter/broadside.ts';
import { PasswordReset } from './password-reset/broadside.ts';
import { Receipt } from './receipt/broadside.ts';
import { SecurityAlert } from './security-alert/broadside.ts';
import { articles, digest, items } from './shared/data.ts';
import { Welcome } from './welcome/broadside.ts';

export const props = {
  welcome: { name: 'Ada' },
  'password-reset': { name: 'Ada', code: '482913' },
  receipt: { order: 'A-10482', date: 'December 14, 2026', items },
  newsletter: { month: 'December', articles },
  'security-alert': {
    name: 'Ada',
    device: 'Firefox on Linux',
    location: 'Berlin, Germany',
    time: 'December 14, 2026, 09:42 UTC',
  },
  'invitation-rtl': { name: 'سارة', team: 'التصميم', inviter: 'عمر' },
  digest: { source: digest },
};

export const examples = [
  {
    name: 'welcome',
    html: EmailRender.render(Welcome, props.welcome),
    text: EmailRender.plainText(Welcome, props.welcome),
  },
  {
    name: 'password-reset',
    html: EmailRender.render(PasswordReset, props['password-reset']),
    text: EmailRender.plainText(PasswordReset, props['password-reset']),
  },
  {
    name: 'receipt',
    html: EmailRender.render(Receipt, props.receipt),
    text: EmailRender.plainText(Receipt, props.receipt),
  },
  {
    name: 'newsletter',
    html: EmailRender.render(Newsletter, props.newsletter),
    text: EmailRender.plainText(Newsletter, props.newsletter),
  },
  {
    name: 'security-alert',
    html: EmailRender.render(SecurityAlert, props['security-alert']),
    text: EmailRender.plainText(SecurityAlert, props['security-alert']),
  },
  {
    name: 'invitation-rtl',
    html: EmailRender.render(Invitation, props['invitation-rtl']),
    text: EmailRender.plainText(Invitation, props['invitation-rtl']),
  },
  {
    name: 'digest',
    html: EmailRender.render(Digest, props.digest),
    text: EmailRender.plainText(Digest, props.digest),
  },
] as const;

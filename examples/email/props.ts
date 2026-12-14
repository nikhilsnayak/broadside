import { articles, digest, items } from './shared/data.ts';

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

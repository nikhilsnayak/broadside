import * as Schema from 'effect/Schema';

export const Item = Schema.Struct({
  name: Schema.String,
  detail: Schema.String,
  image: Schema.String,
  cents: Schema.Int,
});

export type Item = typeof Item.Type;

export const Article = Schema.Struct({
  title: Schema.String,
  summary: Schema.String,
  image: Schema.String,
  href: Schema.String,
});

export type Article = typeof Article.Type;

export const FooterProps = Schema.Struct({ reason: Schema.String });

export const WelcomeProps = Schema.Struct({ name: Schema.String });

export const PasswordResetProps = Schema.Struct({ name: Schema.String, code: Schema.String });

export const ReceiptProps = Schema.Struct({
  order: Schema.String,
  date: Schema.String,
  items: Schema.Array(Item),
});

export const NewsletterProps = Schema.Struct({
  month: Schema.String,
  articles: Schema.Array(Article),
});

export const SecurityAlertProps = Schema.Struct({
  name: Schema.String,
  device: Schema.String,
  location: Schema.String,
  time: Schema.String,
});

export const InvitationProps = Schema.Struct({
  name: Schema.String,
  team: Schema.String,
  inviter: Schema.String,
});

export const DigestProps = Schema.Struct({ source: Schema.String });

export const price = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export const total = (items: ReadonlyArray<Item>) =>
  price(items.reduce((sum, item) => sum + item.cents, 0));

export const pairs = <A>(values: ReadonlyArray<A>): ReadonlyArray<ReadonlyArray<A>> =>
  Array.from({ length: Math.ceil(values.length / 2) }, (_, index) =>
    values.slice(index * 2, index * 2 + 2),
  );

export const items: ReadonlyArray<Item> = [
  {
    name: 'Canvas tote',
    detail: 'Natural, one size',
    image: 'https://example.com/products/tote.png',
    cents: 2400,
  },
  {
    name: 'Ceramic mug',
    detail: 'Slate, 350 ml',
    image: 'https://example.com/products/mug.png',
    cents: 1800,
  },
  {
    name: 'Notebook set',
    detail: 'Dot grid, 3 pack',
    image: 'https://example.com/products/notebooks.png',
    cents: 1500,
  },
];

export const articles: ReadonlyArray<Article> = [
  {
    title: 'Faster builds',
    summary: 'Builds now reuse their cache across branches, so most finish in under a minute.',
    image: 'https://example.com/news/builds.png',
    href: 'https://example.com/news/builds',
  },
  {
    title: 'Shared views',
    summary: 'Pin a filtered view and share it with your team, who see it update live.',
    image: 'https://example.com/news/views.png',
    href: 'https://example.com/news/views',
  },
  {
    title: 'Audit log export',
    summary: 'Export a month of audit events as CSV from the settings page.',
    image: 'https://example.com/news/audit.png',
    href: 'https://example.com/news/audit',
  },
  {
    title: 'New regions',
    summary: 'Projects can now run in Frankfurt and Singapore, close to your users.',
    image: 'https://example.com/news/regions.png',
    href: 'https://example.com/news/regions',
  },
];

export const digest = `# This week in Acme

Three things shipped, and one is on the way.

## Shipped

- **Faster builds**: most builds finish in under a minute.
- **Shared views**: pin a filtered view for your team.
- ~~Legacy exports~~ are replaced by [audit log export](https://example.com/news/audit).

## Usage

| Project | Builds | Minutes |
| ------- | -----: | ------: |
| web     |    128 |     214 |
| api     |     96 |     131 |

Run \`acme upgrade\` to get the new CLI.

## Coming next

![Regions map](https://example.com/news/regions-map.png)

1. Frankfurt and Singapore regions.
2. Per-branch build caches.
3. A new CLI login flow.

### Try it early

\`\`\`sh
acme upgrade --channel beta
acme login
\`\`\`

---

> Questions? Reply to this email.
`;

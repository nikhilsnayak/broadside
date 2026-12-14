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

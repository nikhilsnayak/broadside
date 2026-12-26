import { Email, EmailHead, EmailRender } from '@broadside/email';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Layer from 'effect/Layer';
import * as AsyncResult from 'effect/reactivity/AsyncResult';
import * as Schema from 'effect/Schema';
import * as Component from 'effect/ui/Component';
import * as Feature from 'effect/ui/Feature';
import * as Query from 'effect/ui/Query';

type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

class Offer extends Feature.Service<Offer>()('Offer', {
  props: Schema.Struct({}),
  events: Schema.Never,
}) {}

const OfferLive = Email.template({ name: 'OfferLive' }).make({ view: (h) => h.p('20% off') });

const Footer = Email.template({
  name: 'Footer',
  props: Schema.Struct({ year: Schema.Finite }),
}).make({
  head: ({ props }) => [EmailHead.preview(`Since ${props.year}`)],
  view: (h) => h.p(`Since ${h.props.year}`),
});

const Page = Email.template({
  name: 'Page',
  props: Schema.Struct({ name: Schema.String }),
}).make({
  view: (h) =>
    h.body(
      h.p(`Hi ${h.props.name}`),
      Offer.render(h, { key: 'offer', props: {}, fallback: () => h.p('No offer') }),
      Footer(h, { key: 'footer', props: { year: 2026 } }),
    ),
});

class GetUser extends Query.Service<GetUser>()('User/GetUser', {
  args: { id: Schema.String },
  success: Schema.Struct({ name: Schema.String }),
  error: Schema.Never,
  staleTime: '1 minute',
}) {}

describe('template', () => {
  it.effect('renders its props, its head, and the templates and features in its view', () =>
    Effect.gen(function* () {
      const html = yield* EmailRender.render(Component.provide(Page, Offer.toLayer(OfferLive)), {
        name: 'Ada',
      });
      assert.include(html, '<p>Hi Ada</p><p>20% off</p><p>Since 2026</p>');
      assert.match(html, /Since 2026.*<p>Hi Ada/su);
    }),
  );

  it.effect('loads lazily', () =>
    Effect.gen(function* () {
      const Lazy = Component.lazy('Lazy', () => Promise.resolve(Footer));
      const Host = Email.template({ name: 'Host' }).make({
        view: (h) => h.body(Lazy(h, { props: { year: 2026 }, fallback: () => h.p('Loading') })),
      });
      const html = yield* EmailRender.render(Host, {});
      assert.include(html, '<p>Since 2026</p>');
    }),
  );

  it.effect('fails the render when a Layer provided through orDie fails', () =>
    Effect.gen(function* () {
      const FailingLayer = Offer.toLayer(OfferLive).pipe(
        Layer.merge(Layer.effectDiscard(Effect.fail('down'))),
      );
      // @ts-expect-error the Layer can fail, and a template has no message for it
      Component.provide(Page, FailingLayer);
      const Provided = Component.provide(Page, FailingLayer.pipe(Layer.orDie));
      const error = yield* EmailRender.render(Provided, { name: 'Ada' }).pipe(Effect.flip);
      assert.include(error.message, '/Page failed in layer');
      assert.include(error.message, 'down');
    }),
  );

  it.effect('is named in the error when its view throws', () =>
    Effect.gen(function* () {
      const Broken = Email.template({ name: 'Broken' }).make({
        view: () => {
          throw new Error('boom');
        },
      });
      const error = yield* EmailRender.render(Broken, {}).pipe(Effect.flip);
      assert.include(error.message, '/Broken failed in view: Error: boom');
    }),
  );

  it.effect('takes a name and props only, whatever else its options hold', () =>
    Effect.gen(function* () {
      const options = {
        name: 'Extra',
        queries: { user: { query: GetUser, args: () => ({ id: '1' }) } },
      };
      const Extra = Email.template(options).make({ view: (h) => h.p('Hi') });
      const Plain = Email.template({ name: 'Plain' }).make({ view: (h) => h.p('Hi') });
      const actual = yield* EmailRender.render(Extra, {});
      const expected = yield* EmailRender.render(Plain, {});
      assert.deepStrictEqual(actual, expected);
    }),
  );

  it('requires its props and the services of its view', () => {
    const services: [
      Same<Component.Requirements<typeof Page>, Offer>,
      Same<Component.Requirements<typeof Footer>, never>,
    ] = [true, true];
    assert.lengthOf(services, 2);

    // @ts-expect-error the year is missing
    void EmailRender.render(Footer, {});
    // @ts-expect-error the year is a number
    void EmailRender.render(Footer, { year: '2026' });
  });
});

describe('vocabulary', () => {
  it.effect('lets Component.define write a template that runs a query', () =>
    Effect.gen(function* () {
      const Welcome = Component.define({
        name: 'Welcome',
        props: Schema.Struct({ id: Schema.String }),
        model: Schema.Null,
        message: Schema.Never,
        queries: { user: { query: GetUser, args: ({ props }) => ({ id: props.id }) } },
        elements: Email.vocabulary,
      }).make({
        init: () => null,
        update: {},
        view: (h) => {
          const { user } = h.queries;
          const greeting = AsyncResult.isSuccess(user) ? `Hi ${user.value.name}` : 'Hi';
          return h.body(h.p(greeting));
        },
      });
      const html = yield* EmailRender.render(
        Component.provide(
          Welcome,
          GetUser.toLayer(() => Effect.succeed({ name: 'Ada' })),
        ),
        { id: '1' },
      );
      assert.include(html, '<p>Hi Ada</p>');
    }),
  );

  it.effect('lets Component.define take the module itself', () =>
    Effect.gen(function* () {
      const Welcome = Component.define({
        name: 'Welcome',
        model: Schema.Null,
        message: Schema.Never,
        elements: Email,
      }).make({
        init: () => null,
        update: {},
        head: () => [EmailHead.preview('Hello')],
        view: (h) => h.body(h.p('Hi')),
      });
      const html = yield* EmailRender.render(Welcome, {});
      assert.include(html, '<title>Hello</title>');
      assert.include(html, '<p>Hi</p>');
    }),
  );
});

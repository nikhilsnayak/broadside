import { Pdf, PdfRender } from '@broadside/pdf';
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

const OfferLive = Pdf.template({ name: 'OfferLive' }).make({ view: (h) => h.text('20% off') });

const Invoice = Pdf.template({
  name: 'Invoice',
  props: Schema.Struct({ number: Schema.Finite }),
}).make({
  view: (h) =>
    h.document(
      h.page(
        h.text(`Invoice ${h.props.number}`),
        Offer.render(h, { key: 'offer', props: {}, fallback: () => h.text('No offer') }),
      ),
    ),
});

class GetUser extends Query.Service<GetUser>()('User/GetUser', {
  args: { id: Schema.String },
  success: Schema.Struct({ name: Schema.String }),
  error: Schema.Never,
  staleTime: '1 minute',
}) {}

describe('template', () => {
  it.effect('renders its props and the features in its view', () =>
    Effect.gen(function* () {
      const expected = Pdf.template({ name: 'Expected' }).make({
        view: (h) => h.document(h.page(h.text('Invoice 42'), h.text('20% off'))),
      });
      const actual = yield* PdfRender.render(Component.provide(Invoice, Offer.toLayer(OfferLive)), {
        number: 42,
      });
      const bytes = yield* PdfRender.render(expected, {});
      assert.deepStrictEqual(actual, bytes);
    }),
  );

  it.effect('fails the render when a Layer provided through orDie fails', () =>
    Effect.gen(function* () {
      const FailingLayer = Offer.toLayer(OfferLive).pipe(
        Layer.merge(Layer.effectDiscard(Effect.fail('down'))),
      );
      // @ts-expect-error the Layer can fail, and a template has no message for it
      Component.provide(Invoice, FailingLayer);
      const Provided = Component.provide(Invoice, FailingLayer.pipe(Layer.orDie));
      const error = yield* PdfRender.render(Provided, { number: 42 }).pipe(Effect.flip);
      assert.include(error.message, '/Invoice failed in layer');
      assert.include(error.message, 'down');
    }),
  );

  it.effect('is named in the error when its view throws', () =>
    Effect.gen(function* () {
      const Broken = Pdf.template({ name: 'Broken' }).make({
        view: () => {
          throw new Error('boom');
        },
      });
      const error = yield* PdfRender.render(Broken, {}).pipe(Effect.flip);
      assert.include(error.message, '/Broken failed in view: Error: boom');
    }),
  );

  it.effect('takes a name and props only, whatever else its options hold', () =>
    Effect.gen(function* () {
      const options = {
        name: 'Extra',
        queries: { user: { query: GetUser, args: () => ({ id: '1' }) } },
      };
      const Extra = Pdf.template(options).make({ view: (h) => h.document(h.page(h.text('Hi'))) });
      const Plain = Pdf.template({ name: 'Plain' }).make({
        view: (h) => h.document(h.page(h.text('Hi'))),
      });
      const actual = yield* PdfRender.render(Extra, {});
      const expected = yield* PdfRender.render(Plain, {});
      assert.deepStrictEqual(actual, expected);
    }),
  );

  it('requires its props and the services of its view', () => {
    const services: Same<Component.Requirements<typeof Invoice>, Offer> = true;
    assert.isTrue(services);

    // @ts-expect-error the number is missing
    void PdfRender.render(Invoice, {});
    // @ts-expect-error the number is a number
    void PdfRender.render(Invoice, { number: '42' });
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
        elements: Pdf.vocabulary,
      }).make({
        init: () => null,
        update: {},
        view: (h) => {
          const { user } = h.queries;
          const greeting = AsyncResult.isSuccess(user) ? `Hi ${user.value.name}` : 'Hi';
          return h.document(h.page(h.text(greeting)));
        },
      });
      const expected = Pdf.template({ name: 'Expected' }).make({
        view: (h) => h.document(h.page(h.text('Hi Ada'))),
      });
      const actual = yield* PdfRender.render(
        Component.provide(
          Welcome,
          GetUser.toLayer(() => Effect.succeed({ name: 'Ada' })),
        ),
        { id: '1' },
      );
      const bytes = yield* PdfRender.render(expected, {});
      assert.deepStrictEqual(actual, bytes);
    }),
  );
});

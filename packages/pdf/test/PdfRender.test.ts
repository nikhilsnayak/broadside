import { Pdf, PdfRender } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import * as Tracer from 'effect/Tracer';

import { dies, fixed, latin1, render, template } from './utils/render.ts';

describe('rendering', () => {
  it.effect(
    'names @broadside/pdf as creator and producer, and dates the document by the Clock',
    () =>
      Effect.gen(function* () {
        const pdf = yield* render((h) => h.document.children(h.page));
        assert.include(pdf, '(@broadside/pdf)');
        assert.include(pdf, '(D:19700101000000Z)');
      }),
  );

  it.effect('compresses content streams by default', () =>
    Effect.gen(function* () {
      const bytes = yield* PdfRender.render(
        template((h) => h.document.children(h.page)),
        {},
      );
      assert.include(latin1(bytes), '/Filter /FlateDecode');
    }),
  );

  it.effect('runs in one PdfRender.render span', () =>
    Effect.gen(function* () {
      const spans: Array<string> = [];
      yield* render((h) => h.document.children(h.page)).pipe(
        Effect.withTracer(
          Tracer.make({
            span: (options) => {
              spans.push(options.name);
              return new Tracer.NativeSpan(options);
            },
          }),
        ),
      );
      assert.deepStrictEqual(
        spans.filter((name) => name.startsWith('PdfRender')),
        ['PdfRender.render'],
      );
    }),
  );

  it.effect("lays out a child template's views in place", () =>
    Effect.gen(function* () {
      const Box = Pdf.component({
        name: 'Box',
        model: Schema.Struct({}),
        message: Schema.Never,
      }).make({
        init: () => ({}),
        update: {},
        view: (h) => h.view.style({ height: 20, margin: 5 }),
      });
      const nested = yield* render((h) =>
        h.document.props(fixed).children(h.page.children(h.view.style({ height: 10 }), Box(h, {}))),
      );
      const inline = yield* render((h) =>
        h.document
          .props(fixed)
          .children(
            h.page.children(h.view.style({ height: 10 }), h.view.style({ height: 20, margin: 5 })),
          ),
      );
      assert.strictEqual(nested, inline);
    }),
  );

  it.effect('fails with every instance that failed, and its cause', () =>
    Effect.gen(function* () {
      const Broken = Pdf.component({
        name: 'Broken',
        model: Schema.Struct({}),
        message: Schema.Never,
      }).make({
        init: () => ({}),
        update: {},
        view: () => {
          throw new Error('boom');
        },
      });
      const error = yield* Effect.flip(
        render((h) => h.document.children(h.page.children(Broken(h, { key: 'a' })))),
      );
      assert(error._tag === 'RenderError');
      assert.deepStrictEqual(
        error.failures.map((failure) => failure.path),
        ['/Template/Broken[a]'],
      );
      assert.match(error.message, /^\/Template\/Broken\[a\] failed in view: Error: boom/u);
    }),
  );

  it.effect('dies when the root is not one document of pages of views', () =>
    Effect.gen(function* () {
      yield* dies(
        render((h) => h.page),
        'A PDF template renders one document element',
      );
      yield* dies(
        render((h) => h.document.children(h.view)),
        'A document holds page elements, not view',
      );
      yield* dies(
        render((h) => h.document.children(h.page.children(h.page))),
        'A page holds view, text, link, image and imageBackground elements, not page',
      );
      yield* dies(
        render((h) => h.document.children(h.page.children(h.text.children(h.view)))),
        'A text holds strings, text, link and image elements, not view',
      );
    }),
  );
});

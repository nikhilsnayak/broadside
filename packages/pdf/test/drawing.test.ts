import { readFile } from 'node:fs/promises';

import { Pdf, PdfRender } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import { Cause, Effect, Exit, Schema } from 'effect';
import type { View } from 'effect/ui';

const fixed = {
  creationDate: new Date(Date.UTC(2026, 0, 2, 3, 4, 5)),
  creator: 'test',
  producer: 'test',
} as const;

const text = (bytes: Uint8Array) => Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');

const reactPdf = (name: string) =>
  Effect.promise(() => readFile(new URL(`fixtures/draw-${name}.pdf`, import.meta.url))).pipe(
    Effect.map(text),
  );

const template = (view: (h: Pdf.H<never>) => View.Content<never, never>) =>
  Pdf.component({ name: 'Template', model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: {},
    view,
  });

const render = (view: (h: Pdf.H<never>) => View.Content<never, never>) =>
  PdfRender.render(template(view), {}, { compress: false }).pipe(Effect.map(text));

const box = { width: 60, height: 40, margin: 6 } as const;

const matches = (name: string, view: (h: Pdf.H<never>) => View.Content<never, never>) =>
  Effect.gen(function* () {
    const pdf = yield* render(view);
    const expected = yield* reactPdf(name);
    assert.strictEqual(pdf, expected);
  });

describe("react-pdf 4.9.2's drawing", () => {
  it.effect('background colors in every notation', () =>
    matches('colors', (h) =>
      h.document.props(fixed).children(
        h.page
          .props({ size: [400, 400] })
          .style({ flexDirection: 'row', flexWrap: 'wrap', backgroundColor: 'ivory' })
          .children(
            ...[
              'red',
              'RebeccaPurple',
              '#abc',
              '#a1b2c3',
              '#a1b2c380',
              '#abc8',
              'rgb(10, 20, 30)',
              'rgba(10, 20, 30, 0.5)',
              'rgb(10% 50% 100% / 25%)',
              'rgb(300, -5, 12.6)',
              'hsl(120, 50%, 50%)',
              'hsla(200.6, 40.4%, 30.5%, 0.3)',
              'hsl(-30, 100%, 50%)',
              'hwb(90 10% 20%)',
              'hwb(0 60% 60% 0.4)',
              'transparent',
              'nonsense',
              '  blue  ',
              '#12345',
            ].map((backgroundColor) => h.view.style({ ...box, backgroundColor })),
          ),
      ),
    ),
  );

  it.effect('opacity, inherited and shared across pages', () =>
    matches('opacity', (h) =>
      h.document
        .props(fixed)
        .children(
          h.page
            .props({ size: [300, 300] })
            .children(
              h.view
                .style({ ...box, backgroundColor: 'red', opacity: 0.5 })
                .children(
                  h.view.style({ height: 10, backgroundColor: 'blue' }),
                  h.view.style({ height: 10, backgroundColor: 'green', opacity: 0.8 }),
                ),
              h.view.style({ ...box, backgroundColor: 'rgba(0,0,0,0.5)', opacity: 0.2 }),
              h.view.style({ ...box, backgroundColor: 'red', opacity: '0.5' }),
              h.view.style({ ...box, border: '2 solid rgba(255,0,0,0.3)', opacity: 0.6 }),
            ),
          h.page
            .props({ size: [300, 300] })
            .children(
              h.view.style({ ...box, backgroundColor: 'blue', opacity: 0.5 }),
              h.view.style({ ...box, backgroundColor: 'blue', opacity: 0.25 }),
            ),
        ),
    ),
  );

  it.effect('borders: shorthands, sides, styles, colors and radii', () =>
    matches('borders', (h) =>
      h.document.props(fixed).children(
        h.page
          .props({ size: [500, 700] })
          .style({ padding: 10, flexDirection: 'row', flexWrap: 'wrap' })
          .children(
            h.view.style({ ...box, border: '1 solid red' }),
            h.view.style({ ...box, borderWidth: 3 }),
            h.view.style({ ...box, borderTop: '4 dashed blue', borderBottom: '2pt dotted #0f0' }),
            h.view.style({
              ...box,
              borderLeftWidth: 5,
              borderLeftColor: 'orange',
              borderRightWidth: 1,
            }),
            h.view.style({
              ...box,
              borderWidth: '2',
              borderColor: 'teal',
              borderStyle: 'dashed',
              borderRadius: 8,
            }),
            h.view.style({ ...box, border: '6 solid navy', borderRadius: '50%' }),
            h.view.style({
              ...box,
              border: '2 solid black',
              borderTopLeftRadius: 4,
              borderTopRightRadius: 10,
              borderBottomRightRadius: 30,
              borderBottomLeftRadius: '20%',
            }),
            h.view.style({
              ...box,
              borderTopWidth: 1,
              borderRightWidth: 2,
              borderBottomWidth: 3,
              borderLeftWidth: 4,
              borderTopColor: 'red',
              borderRightColor: 'green',
              borderBottomColor: 'blue',
              borderLeftColor: 'purple',
              borderRadius: 12,
            }),
            h.view.style({ ...box, border: '1mm solid gray', backgroundColor: 'yellow' }),
            h.view
              .style({
                ...box,
                border: '3 dotted red',
                borderRadius: 20,
                backgroundColor: 'pink',
                padding: 5,
              })
              .children(h.view.style({ flex: 1, backgroundColor: 'white' })),
            h.view.style({ ...box, borderWidth: 2, borderStyle: 'dotted' }),
            h.view.style({ ...box, borderBottom: '2 solid red', borderBottomColor: 'blue' }),
          ),
      ),
    ),
  );

  it.effect('overflow clipped to rounded corners', () =>
    matches('clipping', (h) =>
      h.document.props(fixed).children(
        h.page
          .props({ size: [300, 300] })
          .style({ padding: 10 })
          .children(
            h.view
              .style({
                width: 100,
                height: 100,
                overflow: 'hidden',
                borderRadius: 20,
                backgroundColor: 'gold',
              })
              .children(h.view.style({ width: 200, height: 200, backgroundColor: 'red' })),
            h.view
              .style({
                width: 80,
                height: 50,
                overflow: 'hidden',
                borderTopLeftRadius: '50%',
                border: '2 solid black',
              })
              .children(h.view.style({ height: 100, backgroundColor: 'blue' })),
          ),
      ),
    ),
  );

  it.effect('transforms about their origins', () =>
    matches('transforms', (h) =>
      h.document.props(fixed).children(
        h.page
          .props({ size: [400, 600] })
          .style({ padding: 20 })
          .children(
            h.view.style({ ...box, backgroundColor: 'red', transform: 'rotate(45deg)' }),
            h.view.style({
              ...box,
              backgroundColor: 'green',
              transform: 'scale(1.5) translate(10, 5)',
              transformOrigin: 'top left',
            }),
            h.view.style({
              ...box,
              backgroundColor: 'blue',
              transform: 'rotate(0.5rad)',
              transformOrigin: '10 20',
            }),
            h.view.style({
              ...box,
              backgroundColor: 'gray',
              transform: 'skew(10deg, 5deg)',
              transformOrigin: 'bottom right',
            }),
            h.view.style({
              ...box,
              backgroundColor: 'black',
              transform: 'matrix(1, 0.2, 0.1, 1, 5, 6)',
            }),
            h.view.style({
              ...box,
              backgroundColor: 'orange',
              transform: 'scaleX(2) scaleY(0.5) translateX(3) translateY(4) skewX(5) skewY(6)',
              transformOrigin: '25% 75%',
            }),
            h.view.style({
              ...box,
              backgroundColor: 'teal',
              transform: 'rotate(30, 10, 10)',
              transformOrigin: 'top',
            }),
            h.view.style({
              ...box,
              backgroundColor: 'navy',
              transform: 'translate(5)',
              transformOriginX: 'right',
              transformOriginY: 10,
            }),
            h.view.style({ ...box, backgroundColor: 'purple', transform: 'skew(10deg)' }),
          ),
      ),
    ),
  );
});

describe('drawing defects', () => {
  it.effect('dies on a percentage border width', () =>
    Effect.gen(function* () {
      const exit = yield* Effect.exit(
        render((h) =>
          h.document.children(h.page.children(h.view.style({ borderTopWidth: '10%' }))),
        ),
      );
      assert.isTrue(Exit.isFailure(exit) && Cause.hasDies(exit.cause));
      assert.include(
        String(Exit.isFailure(exit) && Cause.squash(exit.cause)),
        "You can't pass percentage values to border property",
      );
    }),
  );
});

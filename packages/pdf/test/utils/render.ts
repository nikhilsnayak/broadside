import { readFile } from 'node:fs/promises';

import { Pdf, PdfRender } from '@broadside/pdf';
import { assert } from '@effect/vitest';
import * as Cause from 'effect/Cause';
import * as Effect from 'effect/Effect';
import * as Exit from 'effect/Exit';
import * as Schema from 'effect/Schema';
import type { View } from 'effect/ui';

export type Template = (h: Pdf.H<never>) => View.Content<never, never>;

export const fixed = {
  creationDate: new Date(Date.UTC(2026, 0, 2, 3, 4, 5)),
  creator: 'test',
  producer: 'test',
} as const;

export const latin1 = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');

export const template = (view: Template) =>
  Pdf.component({ name: 'Template', model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: {},
    view,
  });

export const render = (view: Template, options: PdfRender.Options = { compress: false }) =>
  PdfRender.render(template(view), {}, options).pipe(Effect.map(latin1));

export const matchesFixture = (name: string, view: Template, options?: PdfRender.Options) =>
  Effect.gen(function* () {
    const pdf = yield* render(view, options);
    const expected = yield* Effect.promise(() =>
      readFile(new URL(`../fixtures/${name}.pdf`, import.meta.url)),
    );
    assert.strictEqual(pdf, latin1(expected));
  });

export const dies = <A, E, R>(effect: Effect.Effect<A, E, R>, message?: string) =>
  Effect.gen(function* () {
    const exit = yield* Effect.exit(effect);
    assert.isTrue(Exit.hasDies(exit));
    if (message !== undefined && Exit.isFailure(exit)) {
      assert.strictEqual(String(Cause.squash(exit.cause)), `Error: ${message}`);
    }
  });

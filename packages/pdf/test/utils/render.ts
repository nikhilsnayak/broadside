import { readFile } from 'node:fs/promises';

import { Pdf, PdfRender } from '@broadside/pdf';
import { assert } from '@effect/vitest';
import * as Cause from 'effect/Cause';
import * as Effect from 'effect/Effect';
import * as Exit from 'effect/Exit';
import type { View } from 'effect/ui';

export type Template = (h: Pdf.H<never>) => View.Content<never>;

export const fixed = {
  creationDate: new Date(Date.UTC(2026, 0, 2, 3, 4, 5)),
  creator: 'test',
  producer: 'test',
} as const;

export function latin1(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
}

export function template(view: Template) {
  return Pdf.template({ name: 'Template' }).make({ view });
}

export function render(view: Template, options: PdfRender.Options = { compress: false }) {
  return PdfRender.render(template(view), {}, options).pipe(Effect.map(latin1));
}

export const drawsTheSame = Effect.fnUntraced(function* <E1, R1, E2, R2>(
  actual: Effect.Effect<string, E1, R1>,
  expected: Effect.Effect<string, E2, R2>,
) {
  const [pdf, other] = yield* Effect.all([actual, expected], { concurrency: 1 });
  assert.strictEqual(pdf, other);
});

export const matchesFixture = Effect.fnUntraced(function* (
  name: string,
  view: Template,
  options?: PdfRender.Options,
) {
  const pdf = yield* render(view, options);
  const expected = yield* Effect.promise(() =>
    readFile(new URL(`../fixtures/${name}.pdf`, import.meta.url)),
  );
  assert.strictEqual(pdf, latin1(expected));
});

export const dies = Effect.fnUntraced(function* <A, E, R>(
  effect: Effect.Effect<A, E, R>,
  message?: string,
) {
  const exit = yield* effect.pipe(Effect.exit);
  assert.isTrue(Exit.hasDies(exit));
  if (message !== undefined && Exit.isFailure(exit)) {
    assert.strictEqual(String(Cause.squash(exit.cause)), `Error: ${message}`);
  }
});

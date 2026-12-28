import { Pdf, PdfRender } from '@broadside/pdf';
import { assert } from '@effect/vitest';
import * as Cause from 'effect/Cause';
import * as Effect from 'effect/Effect';
import * as Exit from 'effect/Exit';
import type { View } from 'effect/ui';

import { readFixture } from './assets.ts';

export type Template = (h: Pdf.H<never>) => View.Content<never>;

export const fixed = {
  creationDate: new Date(Date.UTC(2026, 0, 2, 3, 4, 5)),
  creator: 'test',
  producer: 'test',
} as const;

export function latin1(bytes: Uint8Array) {
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('latin1');
}

export function template(view: Template) {
  return Pdf.template({ name: 'Template' }).make({ view });
}

export function render(view: Template, options: PdfRender.Options = { compress: false }) {
  return PdfRender.render(template(view), {}, options).pipe(Effect.map(latin1));
}

export function renderInPage(view: (h: Pdf.H<never>) => Pdf.NoTextInput<never>) {
  return render((h) => h.document.children(h.page.children(view(h))));
}

export function renderText(style: Pdf.Style, text: string) {
  return renderInPage((h) => h.text.style(style).children(text));
}

export function renderImage(src: Pdf.ImageProps['src']) {
  return renderInPage((h) => h.image.props({ src }));
}

export function smallPage(h: Pdf.H<never>) {
  return h.page.props({ size: [200, 300] }).style({ padding: 20, fontSize: 10 });
}

export function renderInSmallPage(view: (h: Pdf.H<never>) => Pdf.NoTextInput<never>) {
  return render((h) => h.document.children(smallPage(h).children(view(h))));
}

export function largePage(h: Pdf.H<never>) {
  return h.page.props({ size: [400, 600] }).style({ padding: 20 });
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
  assert.strictEqual(pdf, latin1(readFixture(`${name}.pdf`)));
});

export const dies = Effect.fnUntraced(function* <A, E, R>(
  effect: Effect.Effect<A, E, R>,
  message: string,
) {
  const exit = yield* effect.pipe(Effect.exit);
  assert.isTrue(Exit.hasDies(exit));
  assert(Exit.isFailure(exit));
  assert.strictEqual(String(Cause.squash(exit.cause)), `Error: ${message}`);
});

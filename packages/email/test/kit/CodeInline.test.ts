import { CodeInline } from '@broadside/email/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { bodyOf } from '../utils/render.ts';

describe('CodeInline', () => {
  it.effect('is a code element', () =>
    Effect.gen(function* () {
      const html = yield* bodyOf((h) => CodeInline(h).class('c').children('x'));
      assert.strictEqual(html, '<body><code class="c">x</code></body>');
    }),
  );
});

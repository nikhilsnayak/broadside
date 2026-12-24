import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import * as Component from 'effect/ui/Component';

export function main() {
  return Effect.runPromise(Effect.succeed([Schema.String, Component.define] as const));
}

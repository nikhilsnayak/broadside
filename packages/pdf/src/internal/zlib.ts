import * as Cause from 'effect/Cause';
import * as Effect from 'effect/Effect';
import * as Stream from 'effect/Stream';

import { CorruptError } from '../PdfAssets.ts';

function through<E>(
  bytes: Uint8Array<ArrayBuffer>,
  transform: CompressionStream | DecompressionStream,
  onError: (cause: unknown) => E,
): Effect.Effect<Uint8Array<ArrayBuffer>, E> {
  return Effect.suspend(() => {
    const writer = transform.writable.getWriter();
    const write = Effect.tryPromise({
      try: () => Promise.all([writer.write(bytes), writer.close()]),
      catch: onError,
    });
    const read = Stream.mkUint8Array(
      Stream.fromReadableStream({ evaluate: () => transform.readable, onError }),
    );
    return Effect.all([read, write], { concurrency: 2 }).pipe(Effect.map(([out]) => out));
  });
}

export function deflate(bytes: Uint8Array<ArrayBuffer>): Effect.Effect<Uint8Array<ArrayBuffer>> {
  return through(
    bytes,
    new CompressionStream('deflate'),
    (cause) => new Cause.UnknownError(cause),
  ).pipe(Effect.orDie);
}

export function inflate(
  bytes: Uint8Array<ArrayBuffer>,
): Effect.Effect<Uint8Array<ArrayBuffer>, CorruptError> {
  return through(
    bytes,
    new DecompressionStream('deflate'),
    (cause) => new CorruptError({ message: 'its compressed PNG data is corrupt', cause }),
  );
}

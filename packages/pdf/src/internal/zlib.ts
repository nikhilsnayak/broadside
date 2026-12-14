import * as Effect from 'effect/Effect';
import * as Stream from 'effect/Stream';

import { DecodeError, decodeError } from './image/error.ts';

const through = <E>(
  bytes: Uint8Array<ArrayBuffer>,
  transform: CompressionStream | DecompressionStream,
  onError: (cause: unknown) => E,
): Effect.Effect<Uint8Array<ArrayBuffer>, E> =>
  Effect.suspend(() => {
    const writer = transform.writable.getWriter();
    const write = Effect.tryPromise({
      try: () => Promise.all([writer.write(bytes), writer.close()]),
      catch: onError,
    });
    const read = Stream.mkUint8Array(
      Stream.fromReadableStream({ evaluate: () => transform.readable, onError }),
    );
    return Effect.map(Effect.all([read, write], { concurrency: 2 }), ([out]) => out);
  });

export const deflate = (bytes: Uint8Array<ArrayBuffer>): Effect.Effect<Uint8Array<ArrayBuffer>> =>
  through(bytes, new CompressionStream('deflate'), decodeError).pipe(Effect.orDie);

export const inflate = (
  bytes: Uint8Array<ArrayBuffer>,
): Effect.Effect<Uint8Array<ArrayBuffer>, DecodeError> =>
  through(
    bytes,
    new DecompressionStream('deflate'),
    (cause) => new DecodeError({ reason: 'its compressed PNG data is corrupt', cause }),
  );

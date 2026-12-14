import * as Data from 'effect/Data';

import { reasonOf } from '../bytes.ts';

export class DecodeError extends Data.TaggedError('DecodeError')<{
  readonly reason: string;
  readonly cause?: unknown;
}> {}

export const decodeError = (cause: unknown) => new DecodeError({ reason: reasonOf(cause), cause });

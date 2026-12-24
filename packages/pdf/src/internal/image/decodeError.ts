import * as Result from 'effect/Result';

import { type UnsupportedError, CorruptError } from '../../PdfAssets.ts';

export type DecodeError = UnsupportedError | CorruptError;

export function corrupt(message: string) {
  return Result.fail(new CorruptError({ message }));
}

import * as Result from 'effect/Result';

import { CorruptError } from '../../PdfAssets.ts';
import type { UnsupportedError } from '../../PdfAssets.ts';

export type DecodeError = UnsupportedError | CorruptError;

export function corrupt(message: string) {
  return Result.fail(new CorruptError({ message }));
}

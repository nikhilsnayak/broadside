import * as Result from 'effect/Result';

import { CorruptError } from '../../PdfAssets.ts';
import type { UnsupportedError } from '../../PdfAssets.ts';

export type DecodeError = UnsupportedError | CorruptError;

export const corrupt = (message: string) => Result.fail(new CorruptError({ message }));

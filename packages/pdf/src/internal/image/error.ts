import { CorruptError, UnsupportedError } from '../../PdfAssets.ts';
import { reasonOf } from '../bytes.ts';

export type DecodeError = UnsupportedError | CorruptError;

export const decodeError = (cause: unknown): DecodeError =>
  cause instanceof UnsupportedError ? cause : new CorruptError({ message: reasonOf(cause), cause });

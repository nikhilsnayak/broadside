import * as Base64 from 'effect/encoding/Base64';

export const owned = (bytes: Uint8Array): Uint8Array<ArrayBuffer> =>
  bytes.buffer instanceof ArrayBuffer
    ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    : new Uint8Array(bytes);

export const reasonOf = (cause: unknown): string => {
  const message = cause instanceof Error ? cause.message : String(cause);
  return message === '' ? 'an unknown error' : message;
};

export const dataUrlPrefix = (uri: string): string =>
  uri.slice(0, uri.indexOf(',') + 1 || 32).slice(0, 48);

export const decodeBase64 = (text: string) => Base64.decodeLenient(text.replace(/\s+/g, ''));

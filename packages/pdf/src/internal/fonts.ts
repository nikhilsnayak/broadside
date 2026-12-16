import * as Context from 'effect/Context';
import * as Effect from 'effect/Effect';

import { parseEmbedded, unsupportedFont } from './embedded.ts';
import { fontResolver } from './font.ts';
import type { Font, ResolveFont } from './font.ts';

export const Fonts: Context.Reference<ResolveFont> = Context.Reference<ResolveFont>(
  '@broadside/pdf/PdfAssets/Fonts',
  { defaultValue: () => fontResolver(new Map()) },
);

const signatures = ['\0\x01\0\0', 'OTTO', 'true', 'wOFF'];

export type ParseFont = (bytes: Uint8Array, family: string) => Font;

export const fontParser: Effect.Effect<ParseFont> = Effect.map(
  Effect.promise(() => import('fontkit')),
  ({ create }): ParseFont =>
    (bytes, family) => {
      if (!signatures.includes(String.fromCharCode(...bytes.subarray(0, 4)))) {
        throw unsupportedFont(family);
      }
      return parseEmbedded(create, bytes, family);
    },
);

import { assert, describe, it } from '@effect/vitest';
import { type DocumentProps, renderToBuffer } from '@react-pdf/renderer';
import * as Effect from 'effect/Effect';
import type { ReactElement } from 'react';

import { DuplicatedImages } from './duplicated-images/react-pdf.tsx';
import { Ellipsis } from './ellipsis/react-pdf.tsx';
import { examples } from './examples.ts';
import { FontsExample } from './fonts/react-pdf.tsx';
import { GoTo } from './go-to/react-pdf.tsx';
import { ImageBackgroundExample } from './image-background/react-pdf.tsx';
import { Invoice } from './invoice/react-pdf.tsx';
import { JpgOrientation } from './jpg-orientation/react-pdf.tsx';
import { Knobs } from './knobs/react-pdf.tsx';
import { LinkExample } from './link/react-pdf.tsx';
import { ListExample } from './list/react-pdf.tsx';
import { MinPresenceAhead } from './min-presence-ahead/react-pdf.tsx';
import { MultilineText } from './multiline-text/react-pdf.tsx';
import { ObjectFit } from './object-fit/react-pdf.tsx';
import { PageWrap } from './page-wrap/react-pdf.tsx';
import { QuickStart } from './quick-start/react-pdf.tsx';
import { Resume } from './resume/react-pdf.tsx';
import { SoftHyphens } from './soft-hyphens/react-pdf.tsx';
import { TableExample } from './table/react-pdf.tsx';
import { TransformOrigin } from './transform-origin/react-pdf.tsx';
import { WatermarkExample } from './watermark/react-pdf.tsx';

const twins: Record<(typeof examples)[number]['name'], () => ReactElement<DocumentProps>> = {
  'quick-start': QuickStart,
  table: TableExample,
  list: ListExample,
  watermark: WatermarkExample,
  invoice: Invoice,
  resume: Resume,
  'page-wrap': PageWrap,
  'min-presence-ahead': MinPresenceAhead,
  'multiline-text': MultilineText,
  ellipsis: Ellipsis,
  'soft-hyphens': SoftHyphens,
  fonts: FontsExample,
  knobs: Knobs,
  'transform-origin': TransformOrigin,
  link: LinkExample,
  'go-to': GoTo,
  'object-fit': ObjectFit,
  'image-background': ImageBackgroundExample,
  'jpg-orientation': JpgOrientation,
  'duplicated-images': DuplicatedImages,
};

const laidOutDifferently: ReadonlySet<string> = new Set([
  'invoice',
  'resume',
  'page-wrap',
  'watermark',
]);

function pageCount(pdf: string) {
  return pdf.match(/^\/Type \/Page$/gmu)?.length;
}

function latin1(bytes: Uint8Array) {
  return Buffer.from(bytes).toString('latin1');
}

describe('the examples render as their react-pdf twins do', () => {
  for (const example of examples) {
    it.effect(example.name, () =>
      Effect.gen(function* () {
        const pdf = yield* example.pdf.pipe(Effect.map(latin1));
        const twin = yield* Effect.promise(() =>
          renderToBuffer(twins[example.name]()).then(latin1),
        );
        if (laidOutDifferently.has(example.name)) {
          assert.notStrictEqual(pdf, twin);
          assert.strictEqual(pageCount(pdf), pageCount(twin));
        } else {
          assert.strictEqual(pdf, twin);
        }
      }),
    );
  }
});

import { PdfRender } from '@broadside/pdf';
import * as Effect from 'effect/Effect';

import { DuplicatedImages } from './duplicated-images/broadside.ts';
import { Ellipsis } from './ellipsis/broadside.ts';
import { FontsExample, FontsLayer } from './fonts/broadside.ts';
import { GoTo } from './go-to/broadside.ts';
import { ImageBackgroundExample } from './image-background/broadside.ts';
import { Invoice } from './invoice/broadside.ts';
import { JpgOrientation } from './jpg-orientation/broadside.ts';
import { Knobs } from './knobs/broadside.ts';
import { LinkExample } from './link/broadside.ts';
import { ListExample } from './list/broadside.ts';
import { MinPresenceAhead } from './min-presence-ahead/broadside.ts';
import { MultilineText } from './multiline-text/broadside.ts';
import { ObjectFit } from './object-fit/broadside.ts';
import { PageWrap } from './page-wrap/broadside.ts';
import { QuickStart } from './quick-start/broadside.ts';
import { Resume } from './resume/broadside.ts';
import { SoftHyphens } from './soft-hyphens/broadside.ts';
import { TableExample } from './table/broadside.ts';
import { TransformOrigin } from './transform-origin/broadside.ts';
import { WatermarkExample } from './watermark/broadside.ts';

export const examples = [
  { name: 'quick-start', pdf: PdfRender.render(QuickStart, {}) },
  { name: 'invoice', pdf: PdfRender.render(Invoice, {}) },
  { name: 'resume', pdf: PdfRender.render(Resume, {}) },
  { name: 'page-wrap', pdf: PdfRender.render(PageWrap, {}) },
  { name: 'min-presence-ahead', pdf: PdfRender.render(MinPresenceAhead, {}) },
  { name: 'multiline-text', pdf: PdfRender.render(MultilineText, {}) },
  { name: 'ellipsis', pdf: PdfRender.render(Ellipsis, {}) },
  { name: 'soft-hyphens', pdf: PdfRender.render(SoftHyphens, {}) },
  {
    name: 'fonts',
    pdf: PdfRender.render(FontsExample, {}).pipe(Effect.provide(FontsLayer)),
  },
  { name: 'knobs', pdf: PdfRender.render(Knobs, {}) },
  { name: 'transform-origin', pdf: PdfRender.render(TransformOrigin, {}) },
  { name: 'link', pdf: PdfRender.render(LinkExample, {}) },
  { name: 'go-to', pdf: PdfRender.render(GoTo, {}) },
  { name: 'object-fit', pdf: PdfRender.render(ObjectFit, {}) },
  { name: 'image-background', pdf: PdfRender.render(ImageBackgroundExample, {}) },
  { name: 'jpg-orientation', pdf: PdfRender.render(JpgOrientation, {}) },
  { name: 'duplicated-images', pdf: PdfRender.render(DuplicatedImages, {}) },
  { name: 'table', pdf: PdfRender.render(TableExample, {}) },
  { name: 'list', pdf: PdfRender.render(ListExample, {}) },
  { name: 'watermark', pdf: PdfRender.render(WatermarkExample, {}) },
] as const;

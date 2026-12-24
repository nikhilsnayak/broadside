// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import type { LoadedImage } from '../image/loadedImage.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import type { TextLine } from '../text/attributedString.ts';
import type { NodeMeta, OutlineEntry } from '../tree/nodes.ts';
import type { Box, Point, Radii } from './box.ts';

interface Frame {
  readonly style: ResolvedStyle;
  readonly meta: NodeMeta;
  readonly box: Box;
  readonly origin: Point;
  readonly radii: Radii;
}

export interface LaidView extends Frame {
  readonly _tag: 'View';
  readonly background: LoadedImage | undefined;
  readonly children: ReadonlyArray<Laid>;
}

export interface LaidText extends Frame {
  readonly _tag: 'Text';
  readonly lines: ReadonlyArray<TextLine>;
  readonly alignOffset: number;
  readonly bookmarks: ReadonlyArray<OutlineEntry>;
}

export interface LaidImage extends Frame {
  readonly _tag: 'Image';
  readonly image: LoadedImage;
}

export type Laid = LaidView | LaidText | LaidImage;

export interface LaidPage extends LaidView {
  readonly dpi: number;
}

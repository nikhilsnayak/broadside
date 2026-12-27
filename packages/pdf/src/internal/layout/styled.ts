import type { LoadedImage } from '../image/loadedImage.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import type { Dynamic, LineBreaks, NodeMeta, Placement } from '../tree/nodes.ts';
import type { Clearance, Corners, Pin } from './box.ts';
import type { Paragraph, TextSplit, Typeset } from './textParagraph.ts';

interface Frame {
  readonly style: ResolvedStyle;
  readonly meta: NodeMeta;
  readonly placement: Placement;
  readonly corners: Corners | undefined;
  readonly clearance: Clearance | undefined;
  readonly pinned: Pin | undefined;
}

export interface StyledView extends Frame {
  readonly _tag: 'View';
  readonly dynamic: Dynamic | undefined;
  readonly background: LoadedImage | undefined;
  readonly split: boolean;
  readonly children: ReadonlyArray<Styled>;
}

export interface StyledText extends Frame {
  readonly _tag: 'Text';
  readonly dynamic: Dynamic | undefined;
  readonly lineBreaks: LineBreaks;
  readonly paragraph: Paragraph;
  readonly typeset: Omit<Typeset, 'paragraph'> | undefined;
  readonly split: TextSplit;
  readonly besideFloats: boolean;
}

export interface StyledImage extends Frame {
  readonly _tag: 'Image';
  readonly image: LoadedImage;
}

export type Styled = StyledView | StyledText | StyledImage;

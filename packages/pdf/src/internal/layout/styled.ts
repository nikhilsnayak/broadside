import type { LoadedImage } from '../image/loadedImage.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import type { Dynamic, LineBreaks, NodeMeta, Placement } from '../tree/nodes.ts';
import type { Corners, Spacing } from './box.ts';
import type { Paragraph, Typeset } from './textParagraph.ts';

interface Frame {
  readonly style: ResolvedStyle;
  readonly meta: NodeMeta;
  readonly placement: Placement;
  readonly previous: { readonly box: Spacing; readonly corners: Corners } | undefined;
}

export interface StyledView extends Frame {
  readonly _tag: 'View';
  readonly dynamic: Dynamic | undefined;
  readonly background: LoadedImage | undefined;
  readonly children: ReadonlyArray<Styled>;
}

export interface StyledText extends Frame {
  readonly _tag: 'Text';
  readonly dynamic: Dynamic | undefined;
  readonly lineBreaks: LineBreaks;
  readonly paragraph: Paragraph;
  readonly typeset: Omit<Typeset, 'paragraph'> | undefined;
  readonly split: boolean;
}

export interface StyledImage extends Frame {
  readonly _tag: 'Image';
  readonly image: LoadedImage;
}

export type Styled = StyledView | StyledText | StyledImage;

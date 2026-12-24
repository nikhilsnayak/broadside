import type { LoadedImage } from '../image/loadedImage.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import type { Dynamic, LineBreaks, NodeMeta, Placement } from '../tree/nodes.ts';
import type { Box, Corners } from './box.ts';
import type { Typeset } from './textParagraph.ts';

interface Frame {
  readonly style: ResolvedStyle;
  readonly meta: NodeMeta;
  readonly placement: Placement;
  readonly box: Box;
  readonly corners: Corners;
}

export interface FlowView extends Frame {
  readonly _tag: 'View';
  readonly dynamic: Dynamic | undefined;
  readonly background: LoadedImage | undefined;
  readonly children: ReadonlyArray<Flow>;
}

export interface FlowText extends Frame {
  readonly _tag: 'Text';
  readonly dynamic: Dynamic | undefined;
  readonly lineBreaks: LineBreaks;
  readonly text: Typeset;
  readonly split: boolean;
}

interface FlowImage extends Frame {
  readonly _tag: 'Image';
  readonly image: LoadedImage;
}

export type Flow = FlowView | FlowText | FlowImage;

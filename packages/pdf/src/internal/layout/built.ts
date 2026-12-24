import type { Node as YogaNode } from '#yoga';

import type { StyledImage, StyledText, StyledView } from './styled.ts';
import type { Measured } from './textParagraph.ts';

export interface BuiltView {
  readonly _tag: 'View';
  readonly yogaNode: YogaNode;
  readonly node: StyledView;
  readonly children: ReadonlyArray<Built>;
}

export interface BuiltText {
  readonly _tag: 'Text';
  readonly yogaNode: YogaNode;
  readonly node: StyledText;
  readonly measured: Measured;
}

export interface BuiltImage {
  readonly _tag: 'Image';
  readonly yogaNode: YogaNode;
  readonly node: StyledImage;
}

export type Built = BuiltView | BuiltText | BuiltImage;

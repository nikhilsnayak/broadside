import type { LoadedImage } from '../image/loadedImage.ts';
import { hasAutoHeight, isSet, type ResolvedStyle } from '../style/resolvedStyle.ts';
import type { Dynamic, LineBreaks, NodeMeta, Placement } from '../tree/nodes.ts';
import type { Box, Clearance, Corners, Pin } from './box.ts';
import type { Part, TextPart, Typeset } from './textParagraph.ts';

interface Frame {
  readonly style: ResolvedStyle;
  readonly meta: NodeMeta;
  readonly placement: Placement;
  readonly box: Box;
  readonly corners: Corners;
  readonly clearance: Clearance | undefined;
  readonly pinned: Pin | undefined;
}

export interface FlowView extends Frame {
  readonly _tag: 'View';
  readonly dynamic: Dynamic | undefined;
  readonly background: LoadedImage | undefined;
  readonly part: Part;
  readonly children: ReadonlyArray<Flow>;
}

export interface FlowText extends Frame {
  readonly _tag: 'Text';
  readonly dynamic: Dynamic | undefined;
  readonly lineBreaks: LineBreaks;
  readonly text: Typeset;
  readonly part: TextPart;
  readonly wrapsFloats: boolean;
}

interface FlowImage extends Frame {
  readonly _tag: 'Image';
  readonly image: LoadedImage;
}

export type Flow = FlowView | FlowText | FlowImage;

export function isFixed({ placement }: Flow) {
  return placement._tag === 'Fixed';
}

export function canWrap({ placement }: Flow) {
  return placement._tag === 'Flowing' && placement.wrap;
}

export function presenceAhead({ placement }: Flow) {
  return placement._tag === 'Flowing' ? placement.minPresenceAhead : 0;
}

export function isRowStyle({ flexDirection }: ResolvedStyle) {
  return flexDirection === 'row' || flexDirection === 'row-reverse';
}

export function isInFlow({ style }: Pick<Flow, 'style'>) {
  return style.position !== 'absolute';
}

export function isFloating({ style }: Pick<Flow, 'style'>) {
  return style.float === 'left' || style.float === 'right';
}

export function isAbsoluteOnce(node: Flow) {
  return !isInFlow(node) && !isFixed(node);
}

export function isWrapping({ flexWrap }: ResolvedStyle) {
  return flexWrap !== undefined && flexWrap !== 'nowrap';
}

export function isStretched({ style }: Flow) {
  return isSet(style.top) && isSet(style.bottom) && hasAutoHeight(style);
}

export function topOf({ box }: Flow, parent: FlowView) {
  return box.top - box.marginTop - parent.box.borderTopWidth;
}

// Ported from react-pdf's layout (packages/layout/src/steps/resolveFloats), MIT License,
// Copyright (c) 2017-present Diego Muracciole.
// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import type { LoadedImage } from '../image/loadedImage.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import type { Exclusion } from '../text/exclusion.ts';
import type { NodeMeta, Placement, Dynamic, LineBreaks } from '../tree/nodes.ts';
import type { Box, Corners } from './box.ts';
import type { StyledView, Styled } from './styled.ts';
import type { Typeset } from './textParagraph.ts';

export interface Frame {
  readonly style: ResolvedStyle;
  readonly meta: NodeMeta;
  readonly placement: Placement;
  readonly box: Box;
  readonly corners: Corners;
}

export interface FlowView<T> extends Frame {
  readonly _tag: 'View';
  readonly dynamic: Dynamic | undefined;
  readonly background: LoadedImage | undefined;
  readonly children: ReadonlyArray<Flow<T>>;
}

export interface FlowText<T> extends Frame {
  readonly _tag: 'Text';
  readonly dynamic: Dynamic | undefined;
  readonly lineBreaks: LineBreaks;
  readonly text: T;
  readonly split: boolean;
  readonly exclusions: ReadonlyArray<Exclusion>;
}

export interface FlowImage extends Frame {
  readonly _tag: 'Image';
  readonly image: LoadedImage;
}

export type Flow<T> = FlowView<T> | FlowText<T> | FlowImage;

export function restyleView(flow: FlowView<Typeset>): StyledView {
  return {
    _tag: 'View',
    style: flow.style,
    meta: flow.meta,
    placement: flow.placement,
    corners: flow.corners,
    previousBox: flow.box,
    dynamic: flow.dynamic,
    background: flow.background,
    children: flow.children.map(restyle),
  };
}

export function restyle(flow: Flow<Typeset>): Styled {
  const frame = {
    style: flow.style,
    meta: flow.meta,
    placement: flow.placement,
    corners: flow.corners,
    previousBox: flow.box,
  };
  switch (flow._tag) {
    case 'View':
      return {
        _tag: 'View',
        ...frame,
        dynamic: flow.dynamic,
        background: flow.background,
        children: flow.children.map(restyle),
      };
    case 'Image':
      return { _tag: 'Image', ...frame, image: flow.image };
    case 'Text':
      return {
        _tag: 'Text',
        ...frame,
        dynamic: flow.dynamic,
        lineBreaks: flow.lineBreaks,
        paragraph: flow.text.paragraph,
        typeset: { lines: flow.text.lines, alignOffset: flow.text.alignOffset },
        split: flow.split,
      };
  }
}

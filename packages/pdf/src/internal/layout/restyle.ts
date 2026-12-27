import type { Flow, FlowText, FlowView } from './flow.ts';
import type { Styled, StyledView } from './styled.ts';
import { paragraphLeft } from './textParagraph.ts';

export type Clearing = 'beforeFloats' | 'belowFloats';

export type Restyling = 'fresh' | Clearing;

function restyledFrame(
  { style, meta, placement, corners, clearance, pinned }: Flow,
  restyling: Restyling,
) {
  return {
    style,
    meta,
    placement,
    corners,
    clearance: restyling === 'belowFloats' ? clearance : undefined,
    pinned: restyling === 'fresh' ? undefined : pinned,
  };
}

function restyledText({ text, split }: FlowText, restyling: Restyling) {
  return restyling === 'fresh' && text.besideFloats && split !== 'ended'
    ? { paragraph: split === 'rest' ? paragraphLeft(text) : text.paragraph, typeset: undefined }
    : { paragraph: text.paragraph, typeset: text };
}

export function restyleView(flow: FlowView, restyling: Restyling = 'fresh'): StyledView {
  return {
    _tag: 'View',
    ...restyledFrame(flow, restyling),
    dynamic: flow.dynamic,
    background: flow.background,
    split: flow.split,
    children: flow.children.map((child) => restyle(child, restyling)),
  };
}

function restyle(flow: Flow, restyling: Restyling): Styled {
  switch (flow._tag) {
    case 'View':
      return restyleView(flow, restyling);
    case 'Image':
      return { _tag: 'Image', ...restyledFrame(flow, restyling), image: flow.image };
    case 'Text':
      return {
        _tag: 'Text',
        ...restyledFrame(flow, restyling),
        dynamic: flow.dynamic,
        lineBreaks: flow.lineBreaks,
        ...restyledText(flow, restyling),
        split: flow.split,
        besideFloats: flow.besideFloats,
      };
  }
}

// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/relayoutPage.ts

import type { Flow, FlowView } from './flow.ts';
import type { Styled, StyledView } from './styled.ts';

function restyledFrame({ style, meta, placement, box, corners }: Flow) {
  return { style, meta, placement, previous: { box, corners } };
}

export function restyleView(flow: FlowView): StyledView {
  return {
    _tag: 'View',
    ...restyledFrame(flow),
    dynamic: flow.dynamic,
    background: flow.background,
    children: flow.children.map(restyle),
  };
}

function restyle(flow: Flow): Styled {
  switch (flow._tag) {
    case 'View':
      return restyleView(flow);
    case 'Image':
      return { _tag: 'Image', ...restyledFrame(flow), image: flow.image };
    case 'Text':
      return {
        _tag: 'Text',
        ...restyledFrame(flow),
        dynamic: flow.dynamic,
        lineBreaks: flow.lineBreaks,
        paragraph: flow.text.paragraph,
        typeset: { lines: flow.text.lines, alignOffset: flow.text.alignOffset },
        split: flow.split,
      };
  }
}

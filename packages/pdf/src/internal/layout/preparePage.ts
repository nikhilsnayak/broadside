// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolvePagePaddings.ts,
//   packages/layout/src/steps/resolvePageSizes.ts,
//   packages/layout/src/steps/resolvePercentHeight.ts, packages/layout/src/steps/resolveStyles.ts

import type { Yoga } from '#yoga';

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { resolveStyle } from '../style/resolveStyle.ts';
import { type Container, fixedPercent, numberOrZero } from '../style/units.ts';
import type { Page } from '../tree/nodes.ts';
import { dpiOf, pageSize } from './pageSize.ts';
import type { Styled, StyledView } from './styled.ts';
import { type Scope, styleNodes } from './styleNode.ts';

export interface Sheet {
  readonly yoga: Yoga;
  readonly scope: Scope;
  readonly wrap: boolean;
  readonly height: number | undefined;
  readonly pageArea: number;
  readonly paddingTop: number;
  readonly paddingBottom: number;
}

export interface PreparedPage {
  readonly sheet: Sheet;
  readonly root: StyledView;
}

function withFixedPaddings(style: ResolvedStyle, { width, height }: Container): ResolvedStyle {
  return {
    ...style,
    paddingTop: fixedPercent(style.paddingTop, height),
    paddingRight: fixedPercent(style.paddingRight, width),
    paddingBottom: fixedPercent(style.paddingBottom, height),
    paddingLeft: fixedPercent(style.paddingLeft, width),
  };
}

function withFixedHeights(node: Styled, pageArea: number): Styled {
  return {
    ...node,
    style: {
      ...node.style,
      height: fixedPercent(node.style.height, pageArea),
      minHeight: fixedPercent(node.style.minHeight, pageArea),
      maxHeight: fixedPercent(node.style.maxHeight, pageArea),
    },
  };
}

export function preparePage(
  yoga: Yoga,
  resources: Omit<Scope, 'container'>,
  page: Page,
): PreparedPage {
  const dpi = dpiOf(page.props);
  const size = pageSize(page.props, dpi);
  const { width, height } = size;
  const container: Container = { width, height: height ?? Number.NaN, dpi };
  const style = withFixedPaddings(resolveStyle(container, { ...page.style, ...size }), container);
  const paddingTop = numberOrZero(style.paddingTop);
  const paddingBottom = numberOrZero(style.paddingBottom);
  const pageArea = height === undefined ? Infinity : height - paddingTop - paddingBottom;
  const scope: Scope = { ...resources, container };
  const children = styleNodes(scope, page.children, style);
  return {
    sheet: {
      yoga,
      scope,
      wrap: page.props.wrap !== false,
      height,
      pageArea,
      paddingTop,
      paddingBottom,
    },
    root: {
      _tag: 'View',
      style,
      meta: page.meta,
      placement: { _tag: 'Flowing', break: false, wrap: true, minPresenceAhead: 0 },
      corners: undefined,
      clearance: undefined,
      pinned: undefined,
      dynamic: undefined,
      background: undefined,
      part: 'whole',
      children:
        height === undefined
          ? children
          : children.map((child) => withFixedHeights(child, pageArea)),
    },
  };
}

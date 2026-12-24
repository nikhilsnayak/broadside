// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import type { Yoga } from '#yoga';

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { resolveStyle } from '../style/resolveStyle.ts';
import { type Container, fixedPercent, numberOrZero } from '../style/units.ts';
import type { Page } from '../tree/nodes.ts';
import { dpiOf, pageSize } from './pageSize.ts';
import { type Scope, type StyledView, styled } from './styled.ts';

export interface Sheet {
  readonly yoga: Yoga;
  readonly scope: Scope;
  readonly dpi: number;
  readonly wrap: boolean;
  readonly height: number | undefined;
  readonly pageArea: number;
  readonly paddingTop: number;
  readonly paddingBottom: number;
}

export function preparePage(
  yoga: Yoga,
  resources: Omit<Scope, 'container'>,
  page: Page,
): { readonly sheet: Sheet; readonly root: StyledView } {
  const dpi = dpiOf(page.props);
  const size = pageSize(page.props, dpi);
  const container: Container = {
    width: size.width,
    height: size.height ?? Number.NaN,
    dpi,
    remBase: 18,
  };
  const resolved = resolveStyle(container, { ...page.style, ...size });
  const style: ResolvedStyle = {
    ...resolved,
    paddingTop: fixedPercent(resolved.paddingTop, container.height),
    paddingRight: fixedPercent(resolved.paddingRight, size.width),
    paddingBottom: fixedPercent(resolved.paddingBottom, container.height),
    paddingLeft: fixedPercent(resolved.paddingLeft, size.width),
  };
  const scope: Scope = { ...resources, container };
  const children = page.children.map((child) => {
    const node = styled(scope, child, style);
    if (size.height === undefined) {
      return node;
    }
    const area = size.height - numberOrZero(style.paddingTop) - numberOrZero(style.paddingBottom);
    return { ...node, style: { ...node.style, height: fixedPercent(node.style.height, area) } };
  });
  const paddingTop = numberOrZero(style.paddingTop);
  const paddingBottom = numberOrZero(style.paddingBottom);
  return {
    sheet: {
      yoga,
      scope,
      dpi,
      wrap: page.props.wrap !== false,
      height: size.height,
      pageArea: size.height === undefined ? Infinity : size.height - paddingTop - paddingBottom,
      paddingTop,
      paddingBottom,
    },
    root: {
      _tag: 'View',
      style,
      meta: page.meta,
      placement: { _tag: 'Flowing', break: false, wrap: true, minPresenceAhead: 0 },
      corners: undefined,
      previousBox: undefined,
      dynamic: undefined,
      background: undefined,
      children,
    },
  };
}

import type { Renderer } from 'effect/ui';

import type {
  Bookmark,
  ImageBackgroundProps,
  ImageProps,
  LinkProps,
  PlacementProps,
  Style,
} from '../../Pdf.ts';
import type { Link, NodeMeta, OutlineEntry, Placement } from './nodes.ts';

export type Element = Extract<Renderer.ServerNode, { readonly _tag: 'Element' }>;

export function withArticle(noun: string) {
  return /^[aeiou]/iu.test(noun) ? `An ${noun}` : `A ${noun}`;
}

export function styleOf(element: Element) {
  return element.props.style as Style | undefined;
}

export function metaOf(
  element: Element,
  bookmark: OutlineEntry | undefined,
  link?: Link,
): NodeMeta {
  return {
    debug: Boolean(element.props.debug),
    id: element.props.id as string | undefined,
    link,
    bookmark,
  };
}

export function bookmarkOf(
  element: Element,
  parent: OutlineEntry | undefined,
): OutlineEntry | undefined {
  const bookmark = element.props.bookmark as Bookmark | false | null | undefined;
  if (bookmark === undefined || bookmark === null || bookmark === false) {
    return undefined;
  }
  if (typeof bookmark !== 'object' || typeof bookmark.title !== 'string') {
    throw new Error('A bookmark needs a title');
  }
  return {
    title: bookmark.title,
    expanded: bookmark.expanded === true,
    target: bookmarkTarget(bookmark),
    parent,
  };
}

function bookmarkTarget(bookmark: Bookmark): OutlineEntry['target'] {
  if (bookmark.fit !== true) {
    return { _tag: 'Point', top: bookmark.top, left: bookmark.left, zoom: bookmark.zoom ?? 0 };
  }
  for (const key of ['top', 'left', 'zoom'] as const) {
    if (bookmark[key] !== undefined) {
      throw new Error(`A bookmark that fits the page can't set ${key}`);
    }
  }
  return { _tag: 'Fit' };
}

export function placementOf(element: Element): Placement {
  const props = element.props as PlacementProps;
  if (props.fixed !== true) {
    return {
      _tag: 'Flowing',
      break: props.break === true,
      wrap: element.tag !== 'image' && props.wrap !== false,
      minPresenceAhead: props.minPresenceAhead ?? 0,
    };
  }
  for (const key of ['break', 'wrap', 'minPresenceAhead'] as const) {
    if (props[key] !== undefined) {
      throw new Error(`A fixed ${element.tag} can't set ${key}`);
    }
  }
  return { _tag: 'Fixed' };
}

export function propsWithSrc<Props extends ImageProps | ImageBackgroundProps | LinkProps>(
  element: Element,
): Props {
  const props = element.props as Partial<Props>;
  if (props.src === undefined) {
    throw new Error(`${withArticle(element.tag)} needs a src`);
  }
  return props as Props;
}

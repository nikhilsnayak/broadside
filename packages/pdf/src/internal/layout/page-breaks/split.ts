import { type Flow, isFixed, isAbsoluteOnce } from '../flow.ts';
import type { Parent } from './anchor.ts';

export interface PageDivision {
  readonly current: ReadonlyArray<Flow>;
  readonly next: ReadonlyArray<Flow>;
  readonly oversized: ReadonlyArray<Flow>;
}

export interface Split extends PageDivision {
  readonly hasContentOnThisPage: boolean;
}

export interface SplitNode {
  readonly current: Flow;
  readonly next: Flow | undefined;
  readonly oversized: ReadonlyArray<Flow>;
  readonly hasContentOnThisPage: boolean;
}

export type FirstContent = 'mayMove' | 'splitsApart' | 'mustStay';

export interface Room {
  readonly parent: Parent;
  readonly height: number;
  readonly fullPageHeight: number;
  readonly firstContent: FirstContent;
  readonly inside: 'page' | 'view';
  readonly remainder: 'drop' | 'keep';
}

export function hasNextPage({ next }: PageDivision) {
  return !next.every(isFixed);
}

export function isSplitAlone(node: Flow, { inside }: Room) {
  return inside === 'view' && isAbsoluteOnce(node);
}

export function joinDivisions(parts: ReadonlyArray<PageDivision>): PageDivision {
  return {
    current: parts.flatMap(({ current }) => current),
    next: parts.flatMap(({ next }) => next),
    oversized: parts.flatMap(({ oversized }) => oversized),
  };
}

import type { PreviewBreakpoint, PreviewState } from '../preview/store.js';

export type LayoutKind = 'stack' | 'grid';
export type Direction = 'row' | 'col';
export type SizeMode = 'fill' | 'fit' | 'fixed' | 'rel';
export type DistributeMode = 'start' | 'center' | 'end' | 'between';
export type FontWeight = '400' | '500' | '600';
export type SlotKey = `${PreviewBreakpoint}:${PreviewState}`;

export interface BoxSides {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface StyleSlice {
  layout: LayoutKind;
  direction: Direction;
  distribute: DistributeMode;
  alignIndex: number;
  gap: number;
  margin: BoxSides;
  padding: BoxSides;
  gridCols: number;
  widthMode: SizeMode;
  widthPx: number;
  heightMode: SizeMode;
  heightPx: number;
  radius: number;
  fillHex: string;
  opacity: number;
  fontSize: number;
  fontWeight: FontWeight;
}

export type SlotOverrides = Partial<Record<SlotKey, Partial<StyleSlice>>>;

/** What the inspector shows for a property no class sets; only properties a class or an edit sets are written. */
export const DEFAULT_SLICE: StyleSlice = {
  layout: 'stack',
  direction: 'row',
  distribute: 'start',
  alignIndex: 0,
  gap: 0,
  margin: { top: 0, right: 0, bottom: 0, left: 0 },
  padding: { top: 0, right: 0, bottom: 0, left: 0 },
  gridCols: 3,
  widthMode: 'fill',
  widthPx: 640,
  heightMode: 'fit',
  heightPx: 320,
  radius: 0,
  fillHex: '#18181B',
  opacity: 100,
  fontSize: 14,
  fontWeight: '400',
};

export const ALIGN_AXIS = ['start', 'center', 'end'] as const;

export const ORDERED_BREAKPOINTS: readonly PreviewBreakpoint[] = ['desktop', 'tablet', 'phone'];
export const ORDERED_STATES: readonly PreviewState[] = ['default', 'hover', 'focus', 'active'];

export const BREAKPOINT_PREFIX: Readonly<Record<PreviewBreakpoint, string>> = {
  desktop: '',
  tablet: 'max-lg:',
  phone: 'max-sm:',
};

export const STATE_PREFIX: Readonly<Record<PreviewState, string>> = {
  default: '',
  hover: 'hover:',
  focus: 'focus-visible:',
  active: 'active:',
};

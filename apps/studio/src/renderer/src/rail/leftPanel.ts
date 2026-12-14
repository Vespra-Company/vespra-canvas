import type { PanelsState } from '@studio/events';

import { REGION } from '../layout.js';

export type LeftPanelView = 'designs' | 'components' | 'stack' | 'artifacts' | 'code';

export function shownLeftPanelView(stored: LeftPanelView, isCodeEnabled: boolean): LeftPanelView {
  return stored === 'code' && !isCodeEnabled ? 'designs' : stored;
}

export function leftPanelWidth(view: LeftPanelView, panels: PanelsState): number {
  return view === 'code' ? panels.code : panels.sidebar;
}

export function leftOverlayWidth(view: LeftPanelView, panels: PanelsState): number {
  return REGION.rail + leftPanelWidth(view, panels);
}

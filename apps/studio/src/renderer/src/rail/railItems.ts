import type { StringKey } from '@studio/i18n';
import type { LeftPanelView } from './leftPanel.js';

type RailItemId = 'mark' | LeftPanelView | 'help';

type RailPlace = 'head' | 'views' | 'foot';

export interface RailItem {
  id: RailItemId;
  label: StringKey;
  caption?: StringKey;
  place: RailPlace;
  view?: LeftPanelView;
}

const ITEMS: readonly RailItem[] = [
  { id: 'mark', label: 'rail.mark', place: 'head' },
  { id: 'designs', label: 'rail.files', place: 'views', view: 'designs' },
  { id: 'components', label: 'rail.components', place: 'views', view: 'components' },
  { id: 'stack', label: 'rail.stack', place: 'views', view: 'stack' },
  { id: 'artifacts', label: 'rail.artifacts', caption: 'rail.artifacts.caption', place: 'views', view: 'artifacts' },
  { id: 'code', label: 'rail.code', place: 'views', view: 'code' },
  { id: 'help', label: 'rail.help', place: 'foot' },
];

export function railItems(codeEnabled = false): readonly RailItem[] {
  return codeEnabled ? ITEMS : ITEMS.filter((item) => item.view !== 'code');
}

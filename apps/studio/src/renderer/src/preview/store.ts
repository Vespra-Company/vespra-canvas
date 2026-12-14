import { create } from 'zustand';

export type PreviewBreakpoint = 'desktop' | 'tablet' | 'phone';
export type PreviewState = 'default' | 'hover' | 'focus' | 'active';

export const PREVIEW_WIDTH: Readonly<Record<PreviewBreakpoint, number | null>> = {
  desktop: null,
  tablet: 810,
  phone: 390,
};

interface PreviewStore {
  breakpoint: PreviewBreakpoint;
  elementState: PreviewState;
  /** The source paths each Frame's guest reports rendering, keyed by Frame id. */
  frameComponents: Readonly<Record<string, readonly string[]>>;
  setBreakpoint: (breakpoint: PreviewBreakpoint) => void;
  setElementState: (elementState: PreviewState) => void;
  setFrameComponents: (frameId: string, paths: readonly string[] | null) => void;
}

export const usePreviewStore = create<PreviewStore>((set) => ({
  breakpoint: 'desktop',
  elementState: 'default',
  frameComponents: {},
  setBreakpoint: (breakpoint) => set({ breakpoint }),
  setElementState: (elementState) => set({ elementState }),
  setFrameComponents: (frameId, paths) =>
    set((state) => {
      const next = { ...state.frameComponents };
      if (paths === null) delete next[frameId];
      else next[frameId] = paths;
      return { frameComponents: next };
    }),
}));

export function framesRendering(frameComponents: PreviewStore['frameComponents'], path: string | undefined): number {
  if (path === undefined) return 0;
  return Object.values(frameComponents).filter((paths) => paths.includes(path)).length;
}

/** The pseudo-class a guest forces for an inspector state, or `null` for none. */
export function forcedPseudo(state: PreviewState): 'hover' | 'focus-visible' | 'active' | null {
  switch (state) {
    case 'default':
      return null;
    case 'hover':
      return 'hover';
    case 'focus':
      return 'focus-visible';
    case 'active':
      return 'active';
    default: {
      const exhaustive: never = state;
      return exhaustive;
    }
  }
}

import type { PreviewBreakpoint, PreviewState } from '../preview/store.js';
import {
  ALIGN_AXIS,
  DEFAULT_SLICE,
  ORDERED_BREAKPOINTS,
  ORDERED_STATES,
  type BoxSides,
  type Direction,
  type DistributeMode,
  type FontWeight,
  type LayoutKind,
  type SizeMode,
  type SlotKey,
  type SlotOverrides,
  type StyleSlice,
} from './styleSlice.js';

type Side = keyof BoxSides;

type UtilityEffect =
  | { key: 'layout'; value: LayoutKind }
  | { key: 'direction'; value: Direction }
  | { key: 'items'; value: number }
  | { key: 'justify'; value: DistributeMode }
  | { key: 'gap' | 'gridCols' | 'radius' | 'opacity' | 'fontSize'; value: number }
  | { key: 'padding' | 'margin'; sides: readonly Side[]; value: number }
  | { key: 'width' | 'height'; mode: SizeMode; px?: number }
  | { key: 'fillHex'; value: string }
  | { key: 'fontWeight'; value: FontWeight };

export interface ParsedClasses {
  /** Classes the inspector does not control, in their original order. */
  selector: string[];
  base: Partial<StyleSlice>;
  overrides: SlotOverrides;
}

const BREAKPOINT_VARIANTS: Readonly<Record<string, PreviewBreakpoint>> = { 'max-lg': 'tablet', 'max-sm': 'phone' };
const STATE_VARIANTS: Readonly<Record<string, PreviewState>> = { hover: 'hover', 'focus-visible': 'focus', active: 'active' };

const SIDES: Readonly<Record<string, readonly Side[]>> = {
  '': ['top', 'right', 'bottom', 'left'],
  x: ['left', 'right'],
  y: ['top', 'bottom'],
  t: ['top'],
  r: ['right'],
  b: ['bottom'],
  l: ['left'],
};

const RADIUS_PX: Readonly<Record<string, number>> = {
  none: 0,
  sm: 2,
  '': 4,
  md: 6,
  lg: 8,
  xl: 12,
  '2xl': 16,
  '3xl': 24,
  full: 999,
};

const NAMED_WEIGHTS: Readonly<Record<string, FontWeight>> = { normal: '400', medium: '500', semibold: '600' };

const GROUPS: readonly (readonly [string, RegExp])[] = [
  ['display', /^(flex|inline-flex|grid|inline-grid|block|inline-block|inline|hidden|contents|table)$/],
  ['direction', /^flex-(row|col)(-reverse)?$/],
  ['items', /^items-/],
  ['justify', /^justify-(start|center|end|between|around|evenly|stretch|normal)$/],
  ['gap', /^gap-/],
  ['grid-cols', /^grid-cols-/],
  ['padding', /^p[xytrblse]?-/],
  ['margin', /^-?m[xytrblse]?-/],
  ['width', /^w-/],
  ['height', /^h-/],
  ['radius', /^rounded(-|$)/],
  ['fill', /^bg-(\[#|\[rgb|black$|white$|transparent$|current$|inherit$|[a-z]+-\d{2,3}(\/\d+)?$)/],
  ['font-size', /^text-(\[\d+(\.\d+)?(px|rem|em)\]|xs|sm|base|lg|[2-9]?xl)$/],
  ['font-weight', /^font-(\[\d+\]|thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/],
  ['opacity', /^opacity-/],
];

/** Splits `max-sm:hover:p-[8px]` at the colons outside brackets. */
export function splitVariants(token: string): { variants: string[]; utility: string } {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < token.length; i++) {
    const ch = token[i];
    if (ch === '[') depth++;
    else if (ch === ']') depth = Math.max(0, depth - 1);
    else if (ch === ':' && depth === 0) {
      parts.push(token.slice(start, i));
      start = i + 1;
    }
  }
  return { variants: parts, utility: token.slice(start) };
}

/** Two classes with the same key set the same property under the same variants, so only one of them can win. */
export function conflictKey(token: string): string | null {
  const { variants, utility } = splitVariants(token);
  const group = GROUPS.find(([, pattern]) => pattern.test(utility))?.[0];
  return group === undefined ? null : `${[...variants].sort().join(':')}|${group}`;
}

function slotFor(variants: readonly string[]): SlotKey | null {
  let bp: PreviewBreakpoint = 'desktop';
  let st: PreviewState = 'default';
  for (const variant of variants) {
    const nextBp = BREAKPOINT_VARIANTS[variant];
    const nextSt = STATE_VARIANTS[variant];
    if (nextBp !== undefined && bp === 'desktop') bp = nextBp;
    else if (nextSt !== undefined && st === 'default') st = nextSt;
    else return null;
  }
  return `${bp}:${st}`;
}

function spacingPx(raw: string): number | null {
  if (/^\d+(\.\d+)?$/.test(raw)) return Number(raw) * 4;
  if (raw === 'px') return 1;
  const bracket = /^\[(\d+(?:\.\d+)?)px\]$/.exec(raw);
  return bracket ? Number(bracket[1]) : null;
}

function sizeEffect(key: 'width' | 'height', raw: string): UtilityEffect | null {
  if (raw === 'full') return { key, mode: 'fill' };
  if (raw === 'fit') return { key, mode: 'fit' };
  if (raw === '1/2') return { key, mode: 'rel' };
  const bracket = /^\[(\d+)px\]$/.exec(raw);
  return bracket ? { key, mode: 'fixed', px: Number(bracket[1]) } : null;
}

function readUtility(utility: string): UtilityEffect | null {
  if (utility === 'flex') return { key: 'layout', value: 'stack' };
  if (utility === 'grid') return { key: 'layout', value: 'grid' };
  if (utility === 'flex-row') return { key: 'direction', value: 'row' };
  if (utility === 'flex-col') return { key: 'direction', value: 'col' };

  let m = /^items-(start|center|end)$/.exec(utility);
  if (m) return { key: 'items', value: ALIGN_AXIS.indexOf(m[1] as (typeof ALIGN_AXIS)[number]) };
  m = /^justify-(start|center|end|between)$/.exec(utility);
  if (m) return { key: 'justify', value: m[1] as DistributeMode };

  m = /^gap-(.+)$/.exec(utility);
  if (m) {
    const px = spacingPx(m[1]!);
    return px === null ? null : { key: 'gap', value: px };
  }
  m = /^grid-cols-(\d+)$/.exec(utility);
  if (m) {
    const cols = Number(m[1]);
    return cols >= 1 && cols <= 12 ? { key: 'gridCols', value: cols } : null;
  }
  m = /^([pm])([xytrbl]?)-(.+)$/.exec(utility);
  if (m) {
    const px = spacingPx(m[3]!);
    const sides = SIDES[m[2]!];
    if (px === null || sides === undefined) return null;
    return { key: m[1] === 'p' ? 'padding' : 'margin', sides, value: px };
  }
  m = /^rounded(?:-(none|sm|md|lg|xl|2xl|3xl|full))?$/.exec(utility);
  if (m) return { key: 'radius', value: RADIUS_PX[m[1] ?? '']! };
  m = /^rounded-\[(\d+)px\]$/.exec(utility);
  if (m) return { key: 'radius', value: Number(m[1]) };
  m = /^bg-\[#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\]$/.exec(utility);
  if (m) {
    const hex = m[1]!.length === 3 ? [...m[1]!].map((c) => c + c).join('') : m[1]!;
    return { key: 'fillHex', value: `#${hex.toUpperCase()}` };
  }
  m = /^text-\[(\d+)px\]$/.exec(utility);
  if (m) return { key: 'fontSize', value: Number(m[1]) };
  m = /^font-\[(400|500|600)\]$/.exec(utility);
  if (m) return { key: 'fontWeight', value: m[1] as FontWeight };
  m = /^font-(normal|medium|semibold)$/.exec(utility);
  if (m) return { key: 'fontWeight', value: NAMED_WEIGHTS[m[1]!]! };
  m = /^opacity-(\d+)$/.exec(utility);
  if (m) {
    const value = Number(m[1]);
    return value <= 100 ? { key: 'opacity', value } : null;
  }
  m = /^([wh])-(.+)$/.exec(utility);
  if (m) return sizeEffect(m[1] === 'w' ? 'width' : 'height', m[2]!);
  return null;
}

function applyEffects(effects: readonly UtilityEffect[], resolved: StyleSlice): Partial<StyleSlice> {
  const patch: Partial<StyleSlice> = {};
  let items: number | undefined;
  let justify: DistributeMode | undefined;
  for (const effect of effects) {
    switch (effect.key) {
      case 'layout':
        patch.layout = effect.value;
        break;
      case 'direction':
        patch.direction = effect.value;
        break;
      case 'items':
        items = effect.value;
        break;
      case 'justify':
        justify = effect.value;
        break;
      case 'gap':
      case 'gridCols':
      case 'radius':
      case 'opacity':
      case 'fontSize':
        patch[effect.key] = effect.value;
        break;
      case 'padding':
      case 'margin': {
        const box = { ...(patch[effect.key] ?? resolved[effect.key]) };
        for (const side of effect.sides) box[side] = effect.value;
        patch[effect.key] = box;
        break;
      }
      case 'width':
        patch.widthMode = effect.mode;
        if (effect.px !== undefined) patch.widthPx = effect.px;
        break;
      case 'height':
        patch.heightMode = effect.mode;
        if (effect.px !== undefined) patch.heightPx = effect.px;
        break;
      case 'fillHex':
        patch.fillHex = effect.value;
        break;
      case 'fontWeight':
        patch.fontWeight = effect.value;
        break;
      default: {
        const exhaustive: never = effect;
        return exhaustive;
      }
    }
  }
  if (items !== undefined) {
    const column = justify === undefined || justify === 'between' ? 0 : ALIGN_AXIS.indexOf(justify);
    patch.alignIndex = items * 3 + column;
    if (justify === 'between') patch.distribute = 'between';
  } else if (justify !== undefined) {
    patch.distribute = justify;
  }
  return patch;
}

/** Splits an element's classes into the inspector's slice, per breakpoint and state, and the classes it leaves alone. */
export function parseSelectedClasses(classes: readonly string[]): ParsedClasses {
  const selector: string[] = [];
  const effectsBySlot = new Map<SlotKey, UtilityEffect[]>();
  for (const token of classes) {
    const { variants, utility } = splitVariants(token);
    const slot = slotFor(variants);
    const effect = slot === null ? null : readUtility(utility);
    if (slot === null || effect === null) {
      selector.push(token);
      continue;
    }
    const bucket = effectsBySlot.get(slot) ?? [];
    bucket.push(effect);
    effectsBySlot.set(slot, bucket);
  }

  const base = applyEffects(effectsBySlot.get('desktop:default') ?? [], DEFAULT_SLICE);
  const resolvedBase: StyleSlice = { ...DEFAULT_SLICE, ...base };
  const overrides: SlotOverrides = {};
  for (const bp of ORDERED_BREAKPOINTS) {
    const bpKey: SlotKey = `${bp}:default`;
    const bpEffects = bp === 'desktop' ? undefined : effectsBySlot.get(bpKey);
    if (bpEffects !== undefined) overrides[bpKey] = applyEffects(bpEffects, resolvedBase);
    const bpBase: StyleSlice = { ...resolvedBase, ...overrides[bpKey] };
    for (const st of ORDERED_STATES) {
      if (st === 'default') continue;
      const key: SlotKey = `${bp}:${st}`;
      const stEffects = effectsBySlot.get(key);
      if (stEffects !== undefined) overrides[key] = applyEffects(stEffects, bpBase);
    }
  }
  return { selector, base, overrides };
}

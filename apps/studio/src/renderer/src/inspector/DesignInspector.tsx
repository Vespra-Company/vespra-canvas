import { useEffect, useRef, useState } from 'react';
import { Check, Copy, FileCode2, Monitor, RotateCcw, Smartphone, Tablet } from 'lucide-react';
import { t } from '@studio/i18n';
import { studio } from '../bridge.js';
import { ignoreRefusal } from '../refusal.js';
import { framesRendering, usePreviewStore, type PreviewBreakpoint } from '../preview/store.js';
import {
  isValidClassToken,
  rewriteJsxElementClassNameAtLine,
  sanitizeClassTokens,
} from './jsxClassWriter.js';
import { conflictKey, parseSelectedClasses, type ParsedClasses } from './classParser.js';
import {
  ALIGN_AXIS,
  BREAKPOINT_PREFIX,
  DEFAULT_SLICE,
  ORDERED_BREAKPOINTS,
  ORDERED_STATES,
  STATE_PREFIX,
  type BoxSides,
  type DistributeMode,
  type FontWeight,
  type SizeMode,
  type SlotKey,
  type SlotOverrides,
  type StyleSlice,
} from './styleSlice.js';
import './inspector.css';

const DEFAULT_SELECTOR_CLASSES = ['hero-stack', 'surface-card'] as const;

function sizeClass(axis: 'w' | 'h', mode: SizeMode, px: number): string {
  switch (mode) {
    case 'fill':
      return `${axis}-full`;
    case 'fit':
      return `${axis}-fit`;
    case 'fixed':
      return `${axis}-[${Math.max(0, Math.round(px))}px]`;
    case 'rel':
      return `${axis}-1/2`;
    default: {
      const exhaustive: never = mode;
      return exhaustive;
    }
  }
}

function boxClasses(prefix: string, kind: 'm' | 'p', box: BoxSides): string[] {
  const top = Math.round(box.top);
  const right = Math.round(box.right);
  const bottom = Math.round(box.bottom);
  const left = Math.round(box.left);
  const isOverride = prefix !== '';
  if (!isOverride && top === 0 && right === 0 && bottom === 0 && left === 0) return [];
  if (top === right && right === bottom && bottom === left) {
    return [`${prefix}${kind}-[${top}px]`];
  }
  if (isOverride) {
    return [
      `${prefix}${kind}t-[${top}px]`,
      `${prefix}${kind}r-[${right}px]`,
      `${prefix}${kind}b-[${bottom}px]`,
      `${prefix}${kind}l-[${left}px]`,
    ];
  }
  const out: string[] = [];
  if (top !== 0) out.push(`${prefix}${kind}t-[${top}px]`);
  if (right !== 0) out.push(`${prefix}${kind}r-[${right}px]`);
  if (bottom !== 0) out.push(`${prefix}${kind}b-[${bottom}px]`);
  if (left !== 0) out.push(`${prefix}${kind}l-[${left}px]`);
  return out;
}

function safeHex(hex: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toLowerCase() : '#18181b';
}

function alignAxis(index: number): (typeof ALIGN_AXIS)[number] {
  return ALIGN_AXIS[Math.max(0, Math.min(2, index))] ?? 'start';
}

function tokensForPartialSlice(partial: Partial<StyleSlice>, resolved: StyleSlice, prefix: string): string[] {
  const out: string[] = [];
  if (resolved.layout === 'stack') {
    if (partial.layout !== undefined) out.push(`${prefix}flex`);
    if (partial.direction !== undefined) out.push(`${prefix}flex-${resolved.direction}`);
    if (partial.alignIndex !== undefined) out.push(`${prefix}items-${alignAxis(Math.floor(resolved.alignIndex / 3))}`);
    if (partial.alignIndex !== undefined || partial.distribute !== undefined) {
      const justify =
        resolved.distribute === 'between'
          ? 'between'
          : partial.alignIndex !== undefined
            ? alignAxis(resolved.alignIndex % 3)
            : resolved.distribute;
      out.push(`${prefix}justify-${justify}`);
    }
  } else {
    if (partial.layout !== undefined) out.push(`${prefix}grid`);
    if (partial.gridCols !== undefined) out.push(`${prefix}grid-cols-${Math.max(1, Math.min(12, Math.round(resolved.gridCols)))}`);
  }
  if (partial.gap !== undefined) out.push(`${prefix}gap-[${Math.max(0, Math.round(resolved.gap))}px]`);
  if (partial.padding !== undefined) out.push(...boxClasses(prefix, 'p', resolved.padding));
  if (partial.margin !== undefined) out.push(...boxClasses(prefix, 'm', resolved.margin));
  if (partial.widthMode !== undefined || partial.widthPx !== undefined) {
    out.push(`${prefix}${sizeClass('w', resolved.widthMode, resolved.widthPx)}`);
  }
  if (partial.heightMode !== undefined || partial.heightPx !== undefined) {
    out.push(`${prefix}${sizeClass('h', resolved.heightMode, resolved.heightPx)}`);
  }
  if (partial.radius !== undefined) {
    out.push(resolved.radius >= 999 ? `${prefix}rounded-full` : `${prefix}rounded-[${Math.max(0, Math.round(resolved.radius))}px]`);
  }
  if (partial.fillHex !== undefined) out.push(`${prefix}bg-[${safeHex(resolved.fillHex)}]`);
  if (partial.fontSize !== undefined) out.push(`${prefix}text-[${Math.max(8, Math.round(resolved.fontSize))}px]`);
  if (partial.fontWeight !== undefined) out.push(`${prefix}font-[${resolved.fontWeight}]`);
  if (partial.opacity !== undefined && resolved.opacity < 100) {
    out.push(`${prefix}opacity-${Math.max(0, Math.min(100, Math.round(resolved.opacity)))}`);
  }
  return out;
}

/** Writes only what a class or an edit set, and drops any selector class that sets the same property under the same variants. */
export function buildCompleteTailwindTokens(
  selectorClasses: readonly string[],
  baseSlice: Partial<StyleSlice>,
  overrides: SlotOverrides,
): string[] {
  const resolvedBase: StyleSlice = { ...DEFAULT_SLICE, ...baseSlice };
  const emitted = tokensForPartialSlice(baseSlice, resolvedBase, '');

  for (const bp of ORDERED_BREAKPOINTS) {
    for (const st of ORDERED_STATES) {
      if (bp === 'desktop' && st === 'default') continue;
      const key: SlotKey = `${bp}:${st}`;
      const patch = overrides[key];
      if (!patch || Object.keys(patch).length === 0) continue;
      const bpBase = bp === 'desktop' ? resolvedBase : { ...resolvedBase, ...overrides[`${bp}:default`] };
      const resolved: StyleSlice = { ...bpBase, ...patch };
      emitted.push(...tokensForPartialSlice(patch, resolved, `${BREAKPOINT_PREFIX[bp]}${STATE_PREFIX[st]}`));
    }
  }
  const claimed = new Set(emitted.map(conflictKey).filter((key) => key !== null));
  const kept = sanitizeClassTokens(selectorClasses).filter((cls) => {
    const key = conflictKey(cls);
    return key === null || !claimed.has(key);
  });
  return sanitizeClassTokens([...kept, ...emitted]);
}

function parsedFor(selectedClasses: readonly string[] | undefined): ParsedClasses {
  return selectedClasses === undefined
    ? { selector: [...DEFAULT_SELECTOR_CLASSES], base: {}, overrides: {} }
    : parseSelectedClasses(sanitizeClassTokens(selectedClasses));
}

function springCurvePath(stiffness: number, damping: number): string {
  const omega = Math.sqrt(stiffness) / 3.2;
  const zeta = damping / (2 * Math.sqrt(stiffness));
  const points: string[] = [];
  for (let i = 0; i <= 48; i++) {
    const step = (i / 48) * 1.1;
    const envelope = Math.exp(-zeta * omega * step * 3.2);
    const osc = Math.cos(omega * Math.sqrt(Math.max(0.05, 1 - zeta * zeta)) * step * 3.2);
    const yVal = 1 - envelope * osc;
    const x = 6 + (i / 48) * 228;
    const y = 36 - yVal * 24;
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${Math.max(4, Math.min(40, y)).toFixed(1)}`);
  }
  return points.join(' ');
}

export interface DesignInspectorProps {
  selectionId?: string | undefined;
  selectedLabel?: string | undefined;
  selectedPath?: string | undefined;
  selectedLine?: number | undefined;
  selectedColumn?: number | undefined;
  selectedClasses?: readonly string[] | undefined;
}

export function DesignInspector({
  selectionId,
  selectedLabel,
  selectedPath,
  selectedLine,
  selectedColumn,
  selectedClasses,
}: DesignInspectorProps): React.JSX.Element {
  const hasValidMapping =
    typeof selectedPath === 'string' &&
    selectedPath.length > 0 &&
    typeof selectedLine === 'number' &&
    Number.isInteger(selectedLine) &&
    selectedLine >= 1;
  const effectiveSelectionKey = `${selectionId ?? '__default__'}|${selectedClasses?.join(' ') ?? ''}`;
  const [trackedSelectionKey, setTrackedSelectionKey] = useState(effectiveSelectionKey);
  const [initial] = useState(() => parsedFor(selectedClasses));
  const [selectorClasses, setSelectorClasses] = useState<readonly string[]>(initial.selector);
  const [classDraft, setClassDraft] = useState('');
  const [isSelectorExpanded, setIsSelectorExpanded] = useState(false);
  const [hiddenClassCount, setHiddenClassCount] = useState(0);
  const bp = usePreviewStore((state) => state.breakpoint);
  const elemState = usePreviewStore((state) => state.elementState);
  const setBp = usePreviewStore((state) => state.setBreakpoint);
  const setElemState = usePreviewStore((state) => state.setElementState);
  const appliesToFrames = usePreviewStore((state) => framesRendering(state.frameComponents, selectedPath));
  const [baseSlice, setBaseSlice] = useState<Partial<StyleSlice>>(initial.base);
  const [overrides, setOverrides] = useState<SlotOverrides>(initial.overrides);
  const [stiffness, setStiffness] = useState(420);
  const [damping, setDamping] = useState(30);
  const [copied, setCopied] = useState(false);
  const [writeOutcome, setWriteOutcome] = useState<'idle' | 'saved' | 'failed'>('idle');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pillsRef = useRef<HTMLDivElement | null>(null);

  if (trackedSelectionKey !== effectiveSelectionKey) {
    const parsed = parsedFor(selectedClasses);
    setTrackedSelectionKey(effectiveSelectionKey);
    setSelectorClasses(parsed.selector);
    setBaseSlice(parsed.base);
    setOverrides(parsed.overrides);
    setClassDraft('');
    setIsSelectorExpanded(false);
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    pillsRef.current?.scrollTo({ top: 0 });
  }, [trackedSelectionKey]);

  useEffect(() => {
    const pills = pillsRef.current;
    if (pills === null || isSelectorExpanded) return;
    const measure = (): void => {
      const limit = pills.clientHeight;
      setHiddenClassCount([...pills.children].filter((child) => (child as HTMLElement).offsetTop >= limit).length);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(pills);
    return () => observer.disconnect();
  }, [selectorClasses, isSelectorExpanded]);

  const slotKey: SlotKey = `${bp}:${elemState}`;
  const isBaseSlot = bp === 'desktop' && elemState === 'default';
  const resolvedBase: StyleSlice = { ...DEFAULT_SLICE, ...baseSlice };
  const bpBaseSlice: StyleSlice =
    bp === 'desktop' ? resolvedBase : { ...resolvedBase, ...overrides[`${bp}:default`] };
  const slotOverride = isBaseSlot ? undefined : overrides[slotKey];
  const current: StyleSlice = isBaseSlot ? resolvedBase : { ...bpBaseSlice, ...slotOverride };
  const hasSlotOverride = !isBaseSlot && slotOverride !== undefined && Object.keys(slotOverride).length > 0;

  const hasBpAnyOverride = (checkBp: Exclude<PreviewBreakpoint, 'desktop'>): boolean =>
    ORDERED_STATES.some((st) => {
      const entry = overrides[`${checkBp}:${st}`];
      return entry !== undefined && Object.keys(entry).length > 0;
    });

  const updateMany = (patch: Partial<StyleSlice>): void => {
    if (isBaseSlot) {
      setBaseSlice((prev) => ({ ...prev, ...patch }));
    } else {
      setOverrides((prev) => ({
        ...prev,
        [slotKey]: { ...prev[slotKey], ...patch },
      }));
    }
  };

  const update = <K extends keyof StyleSlice>(key: K, value: StyleSlice[K]): void => {
    updateMany({ [key]: value });
  };

  const updateBoxSide = (boxKey: 'margin' | 'padding', side: keyof BoxSides, raw: string): void => {
    const num = Number(raw);
    const safe = Number.isFinite(num) ? num : 0;
    update(boxKey, { ...current[boxKey], [side]: safe });
  };

  const addSelectorClass = (): void => {
    const trimmed = classDraft.trim().replace(/^\./, '');
    if (!isValidClassToken(trimmed) || selectorClasses.includes(trimmed)) return;
    setSelectorClasses([...selectorClasses, trimmed]);
    setClassDraft('');
  };

  const removeSelectorClass = (cls: string): void => {
    setSelectorClasses(selectorClasses.filter((item) => item !== cls));
  };

  const resetActiveOverrides = (): void => {
    if (isBaseSlot) return;
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
  };

  const compiledTokens = buildCompleteTailwindTokens(selectorClasses, baseSlice, overrides);
  const tailwindClasses = compiledTokens.join(' ');

  const copyClasses = (): void => {
    void navigator.clipboard?.writeText(tailwindClasses);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const applyToSourceFile = (): void => {
    if (!hasValidMapping || selectedPath === undefined || selectedLine === undefined) return;
    studio()
      .codeRead({ path: selectedPath })
      .then((read) => {
        if (!read.ok) {
          setWriteOutcome('failed');
          setTimeout(() => setWriteOutcome('idle'), 1600);
          return;
        }
        const updated = rewriteJsxElementClassNameAtLine(
          read.text,
          selectedLine,
          compiledTokens,
          selectedColumn,
        );
        if (updated === null) {
          setWriteOutcome('failed');
          setTimeout(() => setWriteOutcome('idle'), 1600);
          return;
        }
        return studio().codeWrite({ path: selectedPath, text: updated, expected: read.snapshot });
      })
      .then((written) => {
        if (written === undefined) return;
        setWriteOutcome(written.ok ? 'saved' : 'failed');
        setTimeout(() => setWriteOutcome('idle'), 1600);
      })
      .catch(ignoreRefusal('inspector', 'apply classes'));
  };

  const sourceDisplay =
    hasValidMapping && selectedPath !== undefined && selectedLine !== undefined
      ? t('studioPanels.insp.selectorSuffix', {
          target: `${selectedPath}:${String(selectedLine)}`,
        })
      : t('studioPanels.insp.unmappedSource');

  return (
    <div className="vc-insp-root" data-testid="design-inspector">
      <div className="vc-insp-target">
        <div className="vc-insp-target-top">
          <span className="vc-insp-node-tag">{selectedLabel ?? '<HeroSection />'}</span>
          {hasSlotOverride && (
            <button
              type="button"
              className="vc-insp-chip"
              title={t('studioPanels.insp.resetOverrides')}
              onClick={resetActiveOverrides}
            >
              <RotateCcw size={10} />
              <span>{t('studioPanels.insp.reset')}</span>
            </button>
          )}
        </div>
        <span className="vc-insp-file-loc">{sourceDisplay}</span>

        <div className="vc-insp-selector-box" data-testid="insp-selector-bar">
          <div
            ref={pillsRef}
            className="vc-insp-selector-pills"
            data-expanded={isSelectorExpanded}
            data-testid="insp-selector-pills"
          >
            {selectorClasses.map((cls) => (
              <span key={cls} className="vc-insp-class-pill">
                <span>{`.${cls}`}</span>
                <button
                  type="button"
                  aria-label={t('studioPanels.insp.removeClassAria', { name: cls })}
                  className="vc-insp-class-remove"
                  onClick={() => removeSelectorClass(cls)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="vc-insp-selector-foot">
            <input
              type="text"
              aria-label={t('studioPanels.insp.addClassAria')}
              placeholder={t('studioPanels.insp.addClassPlaceholder')}
              className="vc-insp-class-input"
              data-testid="insp-add-class-input"
              value={classDraft}
              onChange={(e) => setClassDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSelectorClass();
                }
              }}
            />
            {(isSelectorExpanded || hiddenClassCount > 0) && (
              <button
                type="button"
                className="vc-insp-more-toggle"
                aria-expanded={isSelectorExpanded}
                data-testid="insp-selector-more"
                onClick={() => setIsSelectorExpanded(!isSelectorExpanded)}
              >
                {isSelectorExpanded
                  ? t('studioPanels.insp.showFewerClasses')
                  : t('studioPanels.insp.moreClasses', { count: hiddenClassCount })}
              </button>
            )}
          </div>
        </div>

        <div className="vc-insp-strip" aria-label={t('studioPanels.insp.breakpointsAria')}>
          <button
            type="button"
            className="vc-insp-chip"
            data-active={bp === 'desktop'}
            data-testid="insp-bp-desktop"
            onClick={() => setBp('desktop')}
          >
            <Monitor size={11} />
            <span>1440</span>
          </button>
          <button
            type="button"
            className="vc-insp-chip"
            data-active={bp === 'tablet'}
            data-testid="insp-bp-tablet"
            onClick={() => setBp('tablet')}
          >
            <Tablet size={11} />
            <span>810</span>
            {hasBpAnyOverride('tablet') && <span className="vc-insp-override-dot" />}
          </button>
          <button
            type="button"
            className="vc-insp-chip"
            data-active={bp === 'phone'}
            data-testid="insp-bp-phone"
            onClick={() => setBp('phone')}
          >
            <Smartphone size={11} />
            <span>390</span>
            {hasBpAnyOverride('phone') && <span className="vc-insp-override-dot" />}
          </button>
        </div>

        <div className="vc-insp-strip-4" aria-label={t('studioPanels.insp.statesAria')}>
          {ORDERED_STATES.map((st) => (
            <button
              key={st}
              type="button"
              className="vc-insp-chip"
              data-active={elemState === st}
              data-testid={`insp-state-${st}`}
              onClick={() => setElemState(st)}
            >
              {st === 'default' ? t('studioPanels.insp.stateBase') : `:${st}`}
            </button>
          ))}
        </div>
      </div>

      <div ref={scrollRef} className="vc-insp-scroll">
        <div className="vc-insp-section">
          <div className="vc-insp-sec-head">
            <span>{t('studioPanels.insp.layout')}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className="vc-insp-chip"
                data-active={current.layout === 'stack'}
                onClick={() => update('layout', 'stack')}
              >
                {t('studioPanels.insp.stack')}
              </button>
              <button
                type="button"
                className="vc-insp-chip"
                data-active={current.layout === 'grid'}
                onClick={() => updateMany({ layout: 'grid', gridCols: current.gridCols })}
              >
                {t('studioPanels.insp.grid')}
              </button>
            </div>
          </div>

          {current.layout === 'stack' ? (
            <>
              <div className="vc-insp-grid-row">
                <span className="vc-insp-label">{t('studioPanels.insp.direction')}</span>
                <div className="vc-insp-strip" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <button
                    type="button"
                    className="vc-insp-chip"
                    data-active={current.direction === 'row'}
                    onClick={() => update('direction', 'row')}
                  >
                    {t('studioPanels.insp.horizontal')}
                  </button>
                  <button
                    type="button"
                    className="vc-insp-chip"
                    data-active={current.direction === 'col'}
                    onClick={() => update('direction', 'col')}
                  >
                    {t('studioPanels.insp.vertical')}
                  </button>
                </div>
              </div>

              <div className="vc-insp-grid-row">
                <span className="vc-insp-label">{t('studioPanels.insp.align')}</span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div className="vc-insp-align-pad" aria-label={t('studioPanels.insp.alignMatrixAria')}>
                    {Array.from({ length: 9 }, (_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-label={t('studioPanels.insp.alignCellAria', { index: idx + 1 })}
                        className="vc-insp-align-cell"
                        data-active={current.alignIndex === idx}
                        onClick={() => update('alignIndex', idx)}
                      />
                    ))}
                  </div>
                  <select
                    aria-label={t('studioPanels.insp.distributeAria')}
                    className="vc-insp-sel"
                    value={current.distribute}
                    onChange={(e) => update('distribute', e.target.value as DistributeMode)}
                  >
                    <option value="start">{t('studioPanels.insp.distStart')}</option>
                    <option value="center">{t('studioPanels.insp.distCenter')}</option>
                    <option value="end">{t('studioPanels.insp.distEnd')}</option>
                    <option value="between">{t('studioPanels.insp.distBetween')}</option>
                  </select>
                </div>
              </div>
            </>
          ) : (
            <div className="vc-insp-grid-row">
              <span className="vc-insp-label">{t('studioPanels.insp.columns')}</span>
              <input
                type="number"
                min={1}
                max={12}
                aria-label={t('studioPanels.insp.columns')}
                className="vc-insp-num"
                value={current.gridCols}
                onChange={(e) => update('gridCols', Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
          )}

          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">{t('studioPanels.insp.gap')}</span>
            <input
              type="number"
              min={0}
              max={128}
              aria-label={t('studioPanels.insp.gap')}
              className="vc-insp-num"
              value={current.gap}
              onChange={(e) => update('gap', Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
        </div>

        <div className="vc-insp-section">
          <div className="vc-insp-sec-head">
            <span>{t('studioPanels.insp.spacingBoxModel')}</span>
            <span className="vc-insp-file-loc">px</span>
          </div>
          <div className="vc-boxmodel-margin" data-testid="insp-box-model">
            <span className="vc-boxmodel-tag">{t('studioPanels.insp.margin')}</span>
            <input
              type="number"
              aria-label={t('studioPanels.insp.marginTopAria')}
              className="vc-boxmodel-val"
              style={{ gridRow: 1, gridColumn: 2 }}
              value={current.margin.top}
              onChange={(e) => updateBoxSide('margin', 'top', e.target.value)}
            />
            <input
              type="number"
              aria-label={t('studioPanels.insp.marginLeftAria')}
              className="vc-boxmodel-val"
              style={{ gridRow: 2, gridColumn: 1 }}
              value={current.margin.left}
              onChange={(e) => updateBoxSide('margin', 'left', e.target.value)}
            />
            <div className="vc-boxmodel-padding">
              <span className="vc-boxmodel-tag">{t('studioPanels.insp.padding')}</span>
              <input
                type="number"
                aria-label={t('studioPanels.insp.paddingTopAria')}
                className="vc-boxmodel-val"
                style={{ gridRow: 1, gridColumn: 2 }}
                value={current.padding.top}
                onChange={(e) => updateBoxSide('padding', 'top', e.target.value)}
              />
              <input
                type="number"
                aria-label={t('studioPanels.insp.paddingLeftAria')}
                className="vc-boxmodel-val"
                style={{ gridRow: 2, gridColumn: 1 }}
                value={current.padding.left}
                onChange={(e) => updateBoxSide('padding', 'left', e.target.value)}
              />
              <div className="vc-boxmodel-core">
                {`${current.widthMode} × ${current.heightMode}`}
              </div>
              <input
                type="number"
                aria-label={t('studioPanels.insp.paddingRightAria')}
                className="vc-boxmodel-val"
                style={{ gridRow: 2, gridColumn: 3 }}
                value={current.padding.right}
                onChange={(e) => updateBoxSide('padding', 'right', e.target.value)}
              />
              <input
                type="number"
                aria-label={t('studioPanels.insp.paddingBottomAria')}
                className="vc-boxmodel-val"
                style={{ gridRow: 3, gridColumn: 2 }}
                value={current.padding.bottom}
                onChange={(e) => updateBoxSide('padding', 'bottom', e.target.value)}
              />
            </div>
            <input
              type="number"
              aria-label={t('studioPanels.insp.marginRightAria')}
              className="vc-boxmodel-val"
              style={{ gridRow: 2, gridColumn: 3 }}
              value={current.margin.right}
              onChange={(e) => updateBoxSide('margin', 'right', e.target.value)}
            />
            <input
              type="number"
              aria-label={t('studioPanels.insp.marginBottomAria')}
              className="vc-boxmodel-val"
              style={{ gridRow: 3, gridColumn: 2 }}
              value={current.margin.bottom}
              onChange={(e) => updateBoxSide('margin', 'bottom', e.target.value)}
            />
          </div>
        </div>

        <div className="vc-insp-section">
          <div className="vc-insp-sec-head">
            <span>{t('studioPanels.insp.size')}</span>
          </div>
          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">{t('studioPanels.insp.width')}</span>
            <div className="vc-insp-input-pair">
              <input
                type="number"
                aria-label={t('studioPanels.insp.widthValueAria')}
                className="vc-insp-num"
                disabled={current.widthMode !== 'fixed'}
                value={current.widthPx}
                onChange={(e) => update('widthPx', Math.max(0, Number(e.target.value) || 0))}
              />
              <select
                aria-label={t('studioPanels.insp.widthModeAria')}
                className="vc-insp-sel"
                value={current.widthMode}
                onChange={(e) => update('widthMode', e.target.value as SizeMode)}
              >
                <option value="fill">{t('studioPanels.insp.modeFill')}</option>
                <option value="fit">{t('studioPanels.insp.modeFit')}</option>
                <option value="fixed">{t('studioPanels.insp.modeFixed')}</option>
                <option value="rel">{t('studioPanels.insp.modeRel')}</option>
              </select>
            </div>
          </div>

          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">{t('studioPanels.insp.height')}</span>
            <div className="vc-insp-input-pair">
              <input
                type="number"
                aria-label={t('studioPanels.insp.heightValueAria')}
                className="vc-insp-num"
                disabled={current.heightMode !== 'fixed'}
                value={current.heightPx}
                onChange={(e) => update('heightPx', Math.max(0, Number(e.target.value) || 0))}
              />
              <select
                aria-label={t('studioPanels.insp.heightModeAria')}
                className="vc-insp-sel"
                value={current.heightMode}
                onChange={(e) => update('heightMode', e.target.value as SizeMode)}
              >
                <option value="fill">{t('studioPanels.insp.modeFill')}</option>
                <option value="fit">{t('studioPanels.insp.modeFit')}</option>
                <option value="fixed">{t('studioPanels.insp.modeFixed')}</option>
                <option value="rel">{t('studioPanels.insp.modeRel')}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="vc-insp-section">
          <div className="vc-insp-sec-head">
            <span>{t('studioPanels.insp.stylesAndType')}</span>
          </div>
          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">{t('studioPanels.insp.fill')}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="color"
                aria-label={t('studioPanels.insp.fillColorAria')}
                style={{ width: 22, height: 22, padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}
                value={/^#[0-9a-fA-F]{6}$/.test(current.fillHex) ? current.fillHex : '#18181b'}
                onChange={(e) => update('fillHex', e.target.value.toUpperCase())}
              />
              <input
                type="text"
                aria-label={t('studioPanels.insp.fillHexAria')}
                className="vc-insp-num"
                value={current.fillHex}
                onChange={(e) => update('fillHex', e.target.value)}
              />
            </div>
          </div>

          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">{t('studioPanels.insp.radius')}</span>
            <div className="vc-insp-strip-4">
              {([0, 6, 12, 999] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  className="vc-insp-chip"
                  data-active={current.radius === r}
                  onClick={() => update('radius', r)}
                >
                  {r === 999 ? t('studioPanels.insp.radiusFull') : `${r}px`}
                </button>
              ))}
            </div>
          </div>

          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">{t('studioPanels.insp.type')}</span>
            <div className="vc-insp-input-pair">
              <input
                type="number"
                min={10}
                max={96}
                aria-label={t('studioPanels.insp.fontSizeAria')}
                className="vc-insp-num"
                value={current.fontSize}
                onChange={(e) => update('fontSize', Math.max(10, Number(e.target.value) || 14))}
              />
              <select
                aria-label={t('studioPanels.insp.fontWeightAria')}
                className="vc-insp-sel"
                value={current.fontWeight}
                onChange={(e) => update('fontWeight', e.target.value as FontWeight)}
              >
                <option value="400">{t('studioPanels.insp.weightReg')}</option>
                <option value="500">{t('studioPanels.insp.weightMed')}</option>
                <option value="600">{t('studioPanels.insp.weightSemi')}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="vc-insp-section">
          <div className="vc-insp-sec-head">
            <span>{t('studioPanels.insp.springTransition')}</span>
            <span className="vc-insp-file-loc">
              {t('studioPanels.insp.springReadout', { stiffness, damping })}
            </span>
          </div>
          <svg className="vc-insp-spring-svg" viewBox="0 0 240 44" aria-label={t('studioPanels.insp.springCurveAria')}>
            <line x1="6" y1="12" x2="234" y2="12" stroke="#27272e" strokeDasharray="2 2" strokeWidth="1" />
            <path d={springCurvePath(stiffness, damping)} fill="none" stroke="#0099ff" strokeWidth="1.5" />
          </svg>
          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">{t('studioPanels.insp.stiffness')}</span>
            <input
              type="range"
              min={120}
              max={800}
              aria-label={t('studioPanels.insp.stiffness')}
              value={stiffness}
              onChange={(e) => setStiffness(Number(e.target.value))}
            />
          </div>
          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">{t('studioPanels.insp.damping')}</span>
            <input
              type="range"
              min={8}
              max={60}
              aria-label={t('studioPanels.insp.damping')}
              value={damping}
              onChange={(e) => setDamping(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="vc-insp-footer">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <span className="vc-insp-label">{t('studioPanels.insp.writebackLabel')}</span>
          <div style={{ display: 'flex', gap: 4 }}>
            <button type="button" className="vc-insp-chip" onClick={copyClasses} data-testid="insp-copy-classes">
              {copied ? <Check size={10} /> : <Copy size={10} />}
              <span>{copied ? t('studioPanels.insp.copied') : t('studioPanels.insp.copy')}</span>
            </button>
            <button
              type="button"
              className="vc-insp-primary-btn"
              disabled={!hasValidMapping}
              style={!hasValidMapping ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
              onClick={applyToSourceFile}
              data-testid="insp-apply-source"
            >
              {writeOutcome === 'saved' ? <Check size={10} /> : <FileCode2 size={10} />}
              <span>
                {writeOutcome === 'saved'
                  ? t('studioPanels.insp.saved')
                  : writeOutcome === 'failed'
                    ? t('studioPanels.insp.writeFailed')
                    : t('studioPanels.insp.applyJsx')}
              </span>
            </button>
          </div>
        </div>
        {hasValidMapping && appliesToFrames > 0 && (
          <span className="vc-insp-applies" data-testid="insp-applies-to">
            {appliesToFrames === 1
              ? t('studioPanels.insp.appliesToOne')
              : t('studioPanels.insp.appliesToMany', { count: appliesToFrames })}
          </span>
        )}
        <div className="vc-insp-code-box" data-testid="insp-tailwind-output">
          {tailwindClasses}
        </div>
      </div>
    </div>
  );
}

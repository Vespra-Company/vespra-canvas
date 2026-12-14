import { useState } from 'react';
import { Check, Copy, FileCode2, Monitor, RotateCcw, Smartphone, Tablet } from 'lucide-react';
import { studio } from '../bridge.js';
import { ignoreRefusal } from '../refusal.js';
import './inspector.css';

type BreakpointId = 'desktop' | 'tablet' | 'phone';
type ElementStateId = 'default' | 'hover' | 'focus' | 'active';
type LayoutKind = 'stack' | 'grid';
type Direction = 'row' | 'col';
type SizeMode = 'fill' | 'fit' | 'fixed' | 'rel';
type DistributeMode = 'start' | 'center' | 'end' | 'between';

interface BoxSides {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface StyleSlice {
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
  fontWeight: '400' | '500' | '600';
}

const DEFAULT_SLICE: StyleSlice = {
  layout: 'stack',
  direction: 'row',
  distribute: 'between',
  alignIndex: 4,
  gap: 16,
  margin: { top: 0, right: 0, bottom: 24, left: 0 },
  padding: { top: 24, right: 24, bottom: 24, left: 24 },
  gridCols: 3,
  widthMode: 'fill',
  widthPx: 640,
  heightMode: 'fit',
  heightPx: 320,
  radius: 8,
  fillHex: '#18181B',
  opacity: 100,
  fontSize: 14,
  fontWeight: '500',
};

const ALIGN_CLASSES = [
  'items-start justify-start',
  'items-start justify-center',
  'items-start justify-end',
  'items-center justify-start',
  'items-center justify-center',
  'items-center justify-end',
  'items-end justify-start',
  'items-end justify-center',
  'items-end justify-end',
] as const;

function sizeClass(axis: 'w' | 'h', mode: SizeMode, px: number): string {
  switch (mode) {
    case 'fill':
      return `${axis}-full`;
    case 'fit':
      return `${axis}-fit`;
    case 'fixed':
      return `${axis}-[${px}px]`;
    case 'rel':
      return `${axis}-1/2`;
    default: {
      const exhaustive: never = mode;
      return exhaustive;
    }
  }
}

function boxClasses(prefix: string, kind: 'm' | 'p', box: BoxSides): string[] {
  const { top, right, bottom, left } = box;
  if (top === 0 && right === 0 && bottom === 0 && left === 0) return [];
  if (top === right && right === bottom && bottom === left) {
    return [`${prefix}${kind}-[${top}px]`];
  }
  const out: string[] = [];
  if (top !== 0) out.push(`${prefix}${kind}t-[${top}px]`);
  if (right !== 0) out.push(`${prefix}${kind}r-[${right}px]`);
  if (bottom !== 0) out.push(`${prefix}${kind}b-[${bottom}px]`);
  if (left !== 0) out.push(`${prefix}${kind}l-[${left}px]`);
  return out;
}

export function applyClassesToJsxSource(source: string, classString: string): string {
  if (/className="[^"]*"/.test(source)) {
    return source.replace(/className="[^"]*"/, `className="${classString}"`);
  }
  return source.replace(/<([a-zA-Z0-9_]+)(\s|>)/, `<$1 className="${classString}"$2`);
}

function buildTailwindString(
  selectorClasses: readonly string[],
  slice: StyleSlice,
  bp: BreakpointId,
  elemState: ElementStateId,
): string {
  const prefix = bp === 'tablet' ? 'max-lg:' : bp === 'phone' ? 'max-sm:' : '';
  const statePrefix =
    elemState === 'hover'
      ? 'hover:'
      : elemState === 'focus'
        ? 'focus-visible:'
        : elemState === 'active'
          ? 'active:'
          : '';
  const p = `${prefix}${statePrefix}`;

  const parts: string[] = [...selectorClasses];
  if (slice.layout === 'stack') {
    parts.push(`${p}flex`, `${p}flex-${slice.direction}`);
    const alignPair = ALIGN_CLASSES[slice.alignIndex] ?? 'items-center justify-between';
    if (slice.distribute === 'between') {
      parts.push(`${p}${alignPair.split(' ')[0]!}`, `${p}justify-between`);
    } else {
      for (const token of alignPair.split(' ')) parts.push(`${p}${token}`);
    }
  } else {
    parts.push(`${p}grid`, `${p}grid-cols-${slice.gridCols}`);
  }

  parts.push(`${p}gap-[${slice.gap}px]`);
  parts.push(...boxClasses(p, 'p', slice.padding));
  parts.push(...boxClasses(p, 'm', slice.margin));
  parts.push(`${p}${sizeClass('w', slice.widthMode, slice.widthPx)}`);
  parts.push(`${p}${sizeClass('h', slice.heightMode, slice.heightPx)}`);
  parts.push(slice.radius >= 999 ? `${p}rounded-full` : `${p}rounded-[${slice.radius}px]`);
  parts.push(`${p}bg-[${slice.fillHex.toLowerCase()}]`);
  parts.push(`${p}text-[${slice.fontSize}px]`, `${p}font-[${slice.fontWeight}]`);
  if (slice.opacity < 100) parts.push(`${p}opacity-${slice.opacity}`);
  return parts.join(' ');
}

function springCurvePath(stiffness: number, damping: number): string {
  const omega = Math.sqrt(stiffness) / 3.2;
  const zeta = damping / (2 * Math.sqrt(stiffness));
  const points: string[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * 1.1;
    const envelope = Math.exp(-zeta * omega * t * 3.2);
    const osc = Math.cos(omega * Math.sqrt(Math.max(0.05, 1 - zeta * zeta)) * t * 3.2);
    const yVal = 1 - envelope * osc;
    const x = 6 + (i / 48) * 228;
    const y = 36 - yVal * 24;
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${Math.max(4, Math.min(40, y)).toFixed(1)}`);
  }
  return points.join(' ');
}

export interface DesignInspectorProps {
  selectedLabel?: string | undefined;
  selectedSource?: string | undefined;
  selectedClasses?: readonly string[] | undefined;
}

export function DesignInspector({
  selectedLabel,
  selectedSource,
  selectedClasses,
}: DesignInspectorProps): React.JSX.Element {
  const [bp, setBp] = useState<BreakpointId>('desktop');
  const [elemState, setElemState] = useState<ElementStateId>('default');
  const [customClasses, setCustomClasses] = useState<readonly string[]>(['hero-stack', 'surface-card']);
  const [classDraft, setClassDraft] = useState('');
  const [baseSlice, setBaseSlice] = useState<StyleSlice>(DEFAULT_SLICE);
  const [overrides, setOverrides] = useState<Partial<Record<BreakpointId, Partial<StyleSlice>>>>({});
  const [stiffness, setStiffness] = useState(420);
  const [damping, setDamping] = useState(30);
  const [copied, setCopied] = useState(false);
  const [appliedFile, setAppliedFile] = useState<string | null>(null);

  const activeSelectorClasses = selectedClasses && selectedClasses.length > 0 ? selectedClasses : customClasses;
  const targetFile = selectedSource ?? 'src/components/HeroSection.tsx';

  const bpOverride = bp === 'desktop' ? undefined : overrides[bp];
  const current: StyleSlice = { ...baseSlice, ...bpOverride };
  const hasOverride = bp !== 'desktop' && bpOverride !== undefined && Object.keys(bpOverride).length > 0;

  const update = <K extends keyof StyleSlice>(key: K, value: StyleSlice[K]): void => {
    if (bp === 'desktop') {
      setBaseSlice((prev) => ({ ...prev, [key]: value }));
    } else {
      setOverrides((prev) => ({
        ...prev,
        [bp]: { ...prev[bp], [key]: value },
      }));
    }
  };

  const updateBoxSide = (boxKey: 'margin' | 'padding', side: keyof BoxSides, raw: string): void => {
    const num = Number(raw);
    const safe = Number.isFinite(num) ? num : 0;
    update(boxKey, { ...current[boxKey], [side]: safe });
  };

  const addSelectorClass = (): void => {
    const trimmed = classDraft.trim().replace(/^\./, '');
    if (trimmed === '' || activeSelectorClasses.includes(trimmed)) return;
    setCustomClasses([...activeSelectorClasses, trimmed]);
    setClassDraft('');
  };

  const removeSelectorClass = (cls: string): void => {
    setCustomClasses(activeSelectorClasses.filter((item) => item !== cls));
  };

  const resetBpOverrides = (): void => {
    if (bp === 'desktop') return;
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[bp];
      return next;
    });
  };

  const tailwindClasses = buildTailwindString(activeSelectorClasses, current, bp, elemState);

  const copyClasses = (): void => {
    void navigator.clipboard?.writeText(tailwindClasses);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const applyToSourceFile = (): void => {
    const cleanPath = targetFile.split(':')[0]!;
    studio()
      .codeRead({ path: cleanPath })
      .then((read) => {
        if (!read.ok) return;
        const updated = applyClassesToJsxSource(read.text, tailwindClasses);
        return studio().codeWrite({ path: cleanPath, text: updated, expected: read.snapshot });
      })
      .then((written) => {
        if (written && written.ok) {
          setAppliedFile(cleanPath.split('/').pop() ?? cleanPath);
          setTimeout(() => setAppliedFile(null), 1600);
        }
      })
      .catch(ignoreRefusal('inspector', 'apply classes'));
  };

  return (
    <div className="vc-insp-root" data-testid="design-inspector">
      <div className="vc-insp-target">
        <div className="vc-insp-target-top">
          <span className="vc-insp-node-tag">{selectedLabel ?? '<HeroSection />'}</span>
          {hasOverride && (
            <button
              type="button"
              className="vc-insp-chip"
              title="Reset breakpoint overrides"
              onClick={resetBpOverrides}
            >
              <RotateCcw size={10} />
              <span>Reset</span>
            </button>
          )}
        </div>
        <span className="vc-insp-file-loc">{`${targetFile} · Selector`}</span>

        {/* Webflow Style Selector & Combo-Class Bar */}
        <div className="vc-insp-selector-box" data-testid="insp-selector-bar">
          {activeSelectorClasses.map((cls) => (
            <span key={cls} className="vc-insp-class-pill">
              <span>{`.${cls}`}</span>
              <button
                type="button"
                aria-label={`Remove ${cls}`}
                className="vc-insp-class-remove"
                onClick={() => removeSelectorClass(cls)}
              >
                ×
              </button>
            </span>
          ))}
          <input
            type="text"
            aria-label="Add combo class"
            placeholder="+ class"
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
        </div>

        <div className="vc-insp-strip" aria-label="Responsive breakpoints">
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
            {overrides.tablet && <span className="vc-insp-override-dot" />}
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
            {overrides.phone && <span className="vc-insp-override-dot" />}
          </button>
        </div>

        <div className="vc-insp-strip-4" aria-label="Interactive element state">
          {(['default', 'hover', 'focus', 'active'] as const).map((st) => (
            <button
              key={st}
              type="button"
              className="vc-insp-chip"
              data-active={elemState === st}
              data-testid={`insp-state-${st}`}
              onClick={() => setElemState(st)}
            >
              {st === 'default' ? 'Base' : `:${st}`}
            </button>
          ))}
        </div>
      </div>

      <div className="vc-insp-scroll">
        {/* Framer Layout: Stacks & Grids */}
        <div className="vc-insp-section">
          <div className="vc-insp-sec-head">
            <span>Layout</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className="vc-insp-chip"
                data-active={current.layout === 'stack'}
                onClick={() => update('layout', 'stack')}
              >
                Stack
              </button>
              <button
                type="button"
                className="vc-insp-chip"
                data-active={current.layout === 'grid'}
                onClick={() => update('layout', 'grid')}
              >
                Grid
              </button>
            </div>
          </div>

          {current.layout === 'stack' ? (
            <>
              <div className="vc-insp-grid-row">
                <span className="vc-insp-label">Direction</span>
                <div className="vc-insp-strip" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <button
                    type="button"
                    className="vc-insp-chip"
                    data-active={current.direction === 'row'}
                    onClick={() => update('direction', 'row')}
                  >
                    Horizontal
                  </button>
                  <button
                    type="button"
                    className="vc-insp-chip"
                    data-active={current.direction === 'col'}
                    onClick={() => update('direction', 'col')}
                  >
                    Vertical
                  </button>
                </div>
              </div>

              <div className="vc-insp-grid-row">
                <span className="vc-insp-label">Align</span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div className="vc-insp-align-pad" aria-label="Alignment matrix">
                    {Array.from({ length: 9 }, (_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Align cell ${idx + 1}`}
                        className="vc-insp-align-cell"
                        data-active={current.alignIndex === idx}
                        onClick={() => update('alignIndex', idx)}
                      />
                    ))}
                  </div>
                  <select
                    aria-label="Distribute"
                    className="vc-insp-sel"
                    value={current.distribute}
                    onChange={(e) => update('distribute', e.target.value as DistributeMode)}
                  >
                    <option value="start">Start</option>
                    <option value="center">Center</option>
                    <option value="end">End</option>
                    <option value="between">Space Between</option>
                  </select>
                </div>
              </div>
            </>
          ) : (
            <div className="vc-insp-grid-row">
              <span className="vc-insp-label">Columns</span>
              <input
                type="number"
                min={1}
                max={12}
                aria-label="Grid columns"
                className="vc-insp-num"
                value={current.gridCols}
                onChange={(e) => update('gridCols', Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
          )}

          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">Gap</span>
            <input
              type="number"
              min={0}
              max={128}
              aria-label="Gap px"
              className="vc-insp-num"
              value={current.gap}
              onChange={(e) => update('gap', Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
        </div>

        {/* Webflow Concentric Margin & Padding Box Model */}
        <div className="vc-insp-section">
          <div className="vc-insp-sec-head">
            <span>Spacing (Box Model)</span>
            <span className="vc-insp-file-loc">px</span>
          </div>
          <div className="vc-boxmodel-margin" data-testid="insp-box-model">
            <span className="vc-boxmodel-tag">Margin</span>
            <input
              type="number"
              aria-label="Margin top"
              className="vc-boxmodel-val"
              style={{ gridRow: 1, gridColumn: 2 }}
              value={current.margin.top}
              onChange={(e) => updateBoxSide('margin', 'top', e.target.value)}
            />
            <input
              type="number"
              aria-label="Margin left"
              className="vc-boxmodel-val"
              style={{ gridRow: 2, gridColumn: 1 }}
              value={current.margin.left}
              onChange={(e) => updateBoxSide('margin', 'left', e.target.value)}
            />
            <div className="vc-boxmodel-padding">
              <span className="vc-boxmodel-tag">Padding</span>
              <input
                type="number"
                aria-label="Padding top"
                className="vc-boxmodel-val"
                style={{ gridRow: 1, gridColumn: 2 }}
                value={current.padding.top}
                onChange={(e) => updateBoxSide('padding', 'top', e.target.value)}
              />
              <input
                type="number"
                aria-label="Padding left"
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
                aria-label="Padding right"
                className="vc-boxmodel-val"
                style={{ gridRow: 2, gridColumn: 3 }}
                value={current.padding.right}
                onChange={(e) => updateBoxSide('padding', 'right', e.target.value)}
              />
              <input
                type="number"
                aria-label="Padding bottom"
                className="vc-boxmodel-val"
                style={{ gridRow: 3, gridColumn: 2 }}
                value={current.padding.bottom}
                onChange={(e) => updateBoxSide('padding', 'bottom', e.target.value)}
              />
            </div>
            <input
              type="number"
              aria-label="Margin right"
              className="vc-boxmodel-val"
              style={{ gridRow: 2, gridColumn: 3 }}
              value={current.margin.right}
              onChange={(e) => updateBoxSide('margin', 'right', e.target.value)}
            />
            <input
              type="number"
              aria-label="Margin bottom"
              className="vc-boxmodel-val"
              style={{ gridRow: 3, gridColumn: 2 }}
              value={current.margin.bottom}
              onChange={(e) => updateBoxSide('margin', 'bottom', e.target.value)}
            />
          </div>
        </div>

        {/* Framer Size: Fill / Fit / Fixed / Rel */}
        <div className="vc-insp-section">
          <div className="vc-insp-sec-head">
            <span>Size</span>
          </div>
          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">Width</span>
            <div className="vc-insp-input-pair">
              <input
                type="number"
                aria-label="Width value"
                className="vc-insp-num"
                disabled={current.widthMode !== 'fixed'}
                value={current.widthPx}
                onChange={(e) => update('widthPx', Math.max(0, Number(e.target.value) || 0))}
              />
              <select
                aria-label="Width mode"
                className="vc-insp-sel"
                value={current.widthMode}
                onChange={(e) => update('widthMode', e.target.value as SizeMode)}
              >
                <option value="fill">Fill</option>
                <option value="fit">Fit</option>
                <option value="fixed">Fixed</option>
                <option value="rel">Rel</option>
              </select>
            </div>
          </div>

          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">Height</span>
            <div className="vc-insp-input-pair">
              <input
                type="number"
                aria-label="Height value"
                className="vc-insp-num"
                disabled={current.heightMode !== 'fixed'}
                value={current.heightPx}
                onChange={(e) => update('heightPx', Math.max(0, Number(e.target.value) || 0))}
              />
              <select
                aria-label="Height mode"
                className="vc-insp-sel"
                value={current.heightMode}
                onChange={(e) => update('heightMode', e.target.value as SizeMode)}
              >
                <option value="fill">Fill</option>
                <option value="fit">Fit</option>
                <option value="fixed">Fixed</option>
                <option value="rel">Rel</option>
              </select>
            </div>
          </div>
        </div>

        {/* Styles & Typography */}
        <div className="vc-insp-section">
          <div className="vc-insp-sec-head">
            <span>Styles & Type</span>
          </div>
          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">Fill</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="color"
                aria-label="Fill color"
                style={{ width: 22, height: 22, padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}
                value={current.fillHex}
                onChange={(e) => update('fillHex', e.target.value.toUpperCase())}
              />
              <input
                type="text"
                aria-label="Fill hex"
                className="vc-insp-num"
                value={current.fillHex}
                onChange={(e) => update('fillHex', e.target.value)}
              />
            </div>
          </div>

          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">Radius</span>
            <div className="vc-insp-strip-4">
              {([0, 6, 12, 999] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  className="vc-insp-chip"
                  data-active={current.radius === r}
                  onClick={() => update('radius', r)}
                >
                  {r === 999 ? 'Full' : `${r}px`}
                </button>
              ))}
            </div>
          </div>

          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">Type</span>
            <div className="vc-insp-input-pair">
              <input
                type="number"
                min={10}
                max={96}
                aria-label="Font size"
                className="vc-insp-num"
                value={current.fontSize}
                onChange={(e) => update('fontSize', Math.max(10, Number(e.target.value) || 14))}
              />
              <select
                aria-label="Font weight"
                className="vc-insp-sel"
                value={current.fontWeight}
                onChange={(e) => update('fontWeight', e.target.value as '400' | '500' | '600')}
              >
                <option value="400">Reg</option>
                <option value="500">Med</option>
                <option value="600">Semi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Framer Interactions / Spring Physics */}
        <div className="vc-insp-section">
          <div className="vc-insp-sec-head">
            <span>Spring Transition</span>
            <span className="vc-insp-file-loc">{`Stiff ${stiffness} · Damp ${damping}`}</span>
          </div>
          <svg className="vc-insp-spring-svg" viewBox="0 0 240 44" aria-label="Spring response curve">
            <line x1="6" y1="12" x2="234" y2="12" stroke="#27272e" strokeDasharray="2 2" strokeWidth="1" />
            <path d={springCurvePath(stiffness, damping)} fill="none" stroke="#0099ff" strokeWidth="1.5" />
          </svg>
          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">Stiffness</span>
            <input
              type="range"
              min={120}
              max={800}
              value={stiffness}
              onChange={(e) => setStiffness(Number(e.target.value))}
            />
          </div>
          <div className="vc-insp-grid-row">
            <span className="vc-insp-label">Damping</span>
            <input
              type="range"
              min={8}
              max={60}
              value={damping}
              onChange={(e) => setDamping(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="vc-insp-footer">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <span className="vc-insp-label">0-Token JSX Writeback</span>
          <div style={{ display: 'flex', gap: 4 }}>
            <button type="button" className="vc-insp-chip" onClick={copyClasses} data-testid="insp-copy-classes">
              {copied ? <Check size={10} /> : <Copy size={10} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              className="vc-insp-primary-btn"
              onClick={applyToSourceFile}
              data-testid="insp-apply-source"
            >
              {appliedFile ? <Check size={10} /> : <FileCode2 size={10} />}
              <span>{appliedFile ? `Saved ${appliedFile}` : 'Apply JSX'}</span>
            </button>
          </div>
        </div>
        <div className="vc-insp-code-box" data-testid="insp-tailwind-output">
          {tailwindClasses}
        </div>
      </div>
    </div>
  );
}

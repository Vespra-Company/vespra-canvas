import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Grid2x2, Plus } from 'lucide-react';
import { t } from '@studio/i18n';
import { studio } from '../bridge.js';
import { ignoreRefusal } from '../refusal.js';
import {
  parseCssColorTokens,
  replaceCssVariableHex,
  scanProjectDesignSystem,
  wcagBadgeAgainstWhiteOrBlack,
  type DiscoveredColorToken,
  type DiscoveredComponent,
  type VariantName,
} from './scanner.js';
import './design-system.css';

type SystemTab = 'components' | 'tokens';
type SizeName = 'sm' | 'md' | 'lg';

const FALLBACK_COMPONENTS: readonly DiscoveredComponent[] = [
  {
    id: 'button',
    name: 'Button',
    filePath: 'src/components/ui/button.tsx',
    category: 'Primitives',
    variants: ['primary', 'secondary', 'outline', 'ghost'],
  },
  {
    id: 'card-stack',
    name: 'SurfaceCard',
    filePath: 'src/components/ui/surface-card.tsx',
    category: 'Layout',
    variants: ['primary', 'secondary', 'outline'],
  },
  {
    id: 'data-table',
    name: 'OrdersTable',
    filePath: 'src/components/data/orders-table.tsx',
    category: 'Data',
    variants: ['primary', 'outline'],
  },
  {
    id: 'field-input',
    name: 'CheckoutField',
    filePath: 'src/components/forms/checkout-field.tsx',
    category: 'Forms',
    variants: ['primary', 'outline', 'ghost'],
  },
];

const FALLBACK_COLORS: readonly DiscoveredColorToken[] = [
  { id: 'bg-canvas', cssVar: '--bg-canvas', role: 'Bg canvas', value: '#0D0D0F', contrast: 'AAA 18.8:1', sourcePath: 'src/styles/tokens.css' },
  { id: 'bg-surface', cssVar: '--bg-surface', role: 'Bg surface', value: '#16161A', contrast: 'AAA 16.9:1', sourcePath: 'src/styles/tokens.css' },
  { id: 'bg-elevated', cssVar: '--bg-elevated', role: 'Bg elevated', value: '#1F1F24', contrast: 'AAA 15.1:1', sourcePath: 'src/styles/tokens.css' },
  { id: 'border-hairline', cssVar: '--border-hairline', role: 'Border hairline', value: '#2A2A32', contrast: 'AAA 13.7:1', sourcePath: 'src/styles/tokens.css' },
  { id: 'text-primary', cssVar: '--text-primary', role: 'Text primary', value: '#F4F4F6', contrast: 'AAA 18.2:1', sourcePath: 'src/styles/tokens.css' },
  { id: 'accent-selection', cssVar: '--accent-selection', role: 'Accent selection', value: '#0099FF', contrast: 'AA 7.4:1', sourcePath: 'src/styles/tokens.css' },
];

const TYPE_SCALE = [
  { name: 'Display', token: '--text-display', spec: '32px / 1.15 · -0.02em · 500' },
  { name: 'Heading', token: '--text-heading', spec: '18px / 1.25 · -0.015em · 500' },
  { name: 'Body', token: '--text-body', spec: '13px / 1.50 · 0em · 400' },
  { name: 'Mono', token: '--text-code', spec: '11.5px / 1.45 · JetBrains Mono' },
] as const;

const SPACING_SCALE = [4, 8, 12, 16, 24, 32] as const;

function variantButtonStyle(variant: VariantName, size: SizeName): React.CSSProperties {
  const pad = size === 'sm' ? '3px 9px' : size === 'lg' ? '7px 15px' : '5px 12px';
  const fontSize = size === 'sm' ? 11 : size === 'lg' ? 12.5 : 11.5;
  switch (variant) {
    case 'primary':
      return { padding: pad, fontSize, background: '#f4f4f6', color: '#0d0d0f', borderColor: '#f4f4f6' };
    case 'secondary':
      return { padding: pad, fontSize, background: '#27272f', color: '#f4f4f6', borderColor: '#363640' };
    case 'outline':
      return { padding: pad, fontSize, background: 'transparent', color: '#e4e4e7', borderColor: '#3f3f4a' };
    case 'ghost':
      return { padding: pad, fontSize, background: 'rgba(255,255,255,0.04)', color: '#a1a1aa', borderColor: 'transparent' };
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}

async function writeTokenWithRetry(
  filePath: string,
  cssVar: string,
  nextHex: string,
): Promise<{ ok: true; text: string } | { ok: false; latestText: string | null }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const fresh = await studio().codeRead({ path: filePath });
    if (!fresh.ok) return { ok: false, latestText: null };
    const updatedCss = replaceCssVariableHex(fresh.text, cssVar, nextHex);
    if (updatedCss === fresh.text) return { ok: true, text: fresh.text };
    const written = await studio().codeWrite({
      path: filePath,
      text: updatedCss,
      expected: fresh.snapshot,
    });
    if (written.ok) return { ok: true, text: updatedCss };
    if (written.code !== 'stale') return { ok: false, latestText: fresh.text };
  }
  const fallback = await studio().codeRead({ path: filePath });
  return { ok: false, latestText: fallback.ok ? fallback.text : null };
}

export interface DesignSystemPanelProps {
  onInsertSnippet?: (snippet: string) => void;
}

export function DesignSystemPanel({ onInsertSnippet }: DesignSystemPanelProps): React.JSX.Element {
  const [tab, setTab] = useState<SystemTab>('components');
  const [query, setQuery] = useState('');
  const [components, setComponents] = useState<readonly DiscoveredComponent[]>(FALLBACK_COMPONENTS);
  const [selectedComp, setSelectedComp] = useState<string>(FALLBACK_COMPONENTS[0]!.id);
  const [activeVariant, setActiveVariant] = useState<VariantName>('primary');
  const [activeSize, setActiveSize] = useState<SizeName>('md');
  const [matrixOpenId, setMatrixOpenId] = useState<string | null>(FALLBACK_COMPONENTS[0]!.id);
  const [colors, setColors] = useState<readonly DiscoveredColorToken[]>(FALLBACK_COLORS);
  const [tokenFilePath, setTokenFilePath] = useState<string | null>(null);
  const [syncBadgeStatus, setSyncBadgeStatus] = useState<'idle' | 'synced' | 'failed'>('idle');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const writeChainRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    scanProjectDesignSystem(studio())
      .then((res) => {
        if (!active) return;
        if (res.components.length > 0) {
          setComponents(res.components);
          setSelectedComp(res.components[0]!.id);
          setMatrixOpenId(res.components[0]!.id);
        }
        if (res.colors.length > 0) {
          setColors(res.colors);
        }
        if (res.tokenFilePath) {
          setTokenFilePath(res.tokenFilePath);
        }
      })
      .catch(ignoreRefusal('sidebar', 'design system scan'));
    return () => {
      active = false;
    };
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredComponents = components.filter(
    (comp) =>
      normalizedQuery === '' ||
      comp.name.toLowerCase().includes(normalizedQuery) ||
      comp.category.toLowerCase().includes(normalizedQuery) ||
      comp.filePath.toLowerCase().includes(normalizedQuery),
  );

  const filteredColors = colors.filter(
    (token) =>
      normalizedQuery === '' ||
      token.cssVar.toLowerCase().includes(normalizedQuery) ||
      token.role.toLowerCase().includes(normalizedQuery),
  );

  const updateColor = (id: string, cssVar: string, nextHex: string): void => {
    const normalized = nextHex.toUpperCase();
    const isFullHex = /^#[0-9A-F]{6}$/.test(normalized);
    setColors((prev) =>
      prev.map((tok) =>
        tok.id === id
          ? {
              ...tok,
              value: normalized,
              ...(isFullHex ? { contrast: wcagBadgeAgainstWhiteOrBlack(normalized) } : {}),
            }
          : tok,
      ),
    );
    if (!isFullHex || !tokenFilePath) return;

    const targetPath = tokenFilePath;
    writeChainRef.current = writeChainRef.current
      .then(async () => {
        const outcome = await writeTokenWithRetry(targetPath, cssVar, normalized);
        if (outcome.ok) {
          setSyncBadgeStatus('synced');
          setTimeout(() => setSyncBadgeStatus('idle'), 1500);
        } else {
          setSyncBadgeStatus('failed');
          if (outcome.latestText !== null) {
            const diskTokens = parseCssColorTokens(outcome.latestText, targetPath);
            if (diskTokens.length > 0) setColors(diskTokens);
          }
          setTimeout(() => setSyncBadgeStatus('idle'), 1800);
        }
      })
      .catch(ignoreRefusal('sidebar', 'token write'));
  };

  const copyToken = (id: string, text: string): void => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1200);
  };

  const badgeText =
    syncBadgeStatus === 'synced'
      ? t('studioPanels.ds.synced')
      : syncBadgeStatus === 'failed'
        ? t('studioPanels.ds.saveFailed')
        : tokenFilePath
          ? (tokenFilePath.split('/').pop() ?? t('studioPanels.ds.variablesBadge'))
          : t('studioPanels.ds.variablesBadge');

  const matrixStates = [
    t('studioPanels.ds.stateDefault'),
    t('studioPanels.ds.stateHover'),
    t('studioPanels.ds.stateDisabled'),
  ] as const;

  return (
    <div className="vc-ds-root" data-testid="design-system-panel">
      <div className="vc-ds-header">
        <div className="vc-ds-title-row">
          <span className="vc-ds-title">{t('studioPanels.ds.title')}</span>
          <span className="vc-ds-badge" data-testid="ds-sync-badge">
            {badgeText}
          </span>
        </div>

        <div className="vc-ds-tabs" role="tablist" aria-label={t('studioPanels.ds.tabsAria')}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'components'}
            data-active={tab === 'components'}
            className="vc-ds-tab"
            data-testid="ds-tab-components"
            onClick={() => setTab('components')}
          >
            {t('studioPanels.ds.componentsTab', { count: components.length })}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'tokens'}
            data-active={tab === 'tokens'}
            className="vc-ds-tab"
            data-testid="ds-tab-tokens"
            onClick={() => setTab('tokens')}
          >
            {t('studioPanels.ds.variablesTab', { count: colors.length + TYPE_SCALE.length })}
          </button>
        </div>

        <input
          type="search"
          className="vc-ds-search"
          aria-label={tab === 'components' ? t('studioPanels.ds.searchComponents') : t('studioPanels.ds.searchVariables')}
          placeholder={tab === 'components' ? t('studioPanels.ds.searchComponents') : t('studioPanels.ds.searchVariables')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          data-testid="ds-search-input"
        />
      </div>

      <div className="vc-ds-scroll">
        {tab === 'components' ? (
          <>
            <div className="vc-ds-section-label">
              <span>{t('studioPanels.ds.worktreeComponents')}</span>
              <span>CVA / TSX</span>
            </div>

            {filteredComponents.map((comp) => {
              const isSelected = selectedComp === comp.id;
              const isMatrixOpen = matrixOpenId === comp.id;
              const jsxSnippet = `<${comp.name} variant="${activeVariant}" size="${activeSize}" />`;
              return (
                <div
                  key={comp.id}
                  className="vc-ds-card"
                  data-selected={isSelected}
                  data-testid={`ds-component-${comp.name.toLowerCase()}`}
                >
                  <button
                    type="button"
                    className="vc-ds-select-head"
                    onClick={() => setSelectedComp(comp.id)}
                  >
                    <div className="vc-ds-card-head">
                      <span className="vc-ds-comp-name">{`<${comp.name} />`}</span>
                      <span className="vc-ds-badge">{comp.category}</span>
                    </div>
                    <div className="vc-ds-comp-path">{comp.filePath}</div>
                  </button>

                  {isSelected && (
                    <>
                      <div className="vc-ds-pills">
                        {comp.variants.map((v) => (
                          <button
                            key={v}
                            type="button"
                            className="vc-ds-pill"
                            data-active={activeVariant === v}
                            onClick={() => setActiveVariant(v)}
                          >
                            {v}
                          </button>
                        ))}
                        {(['sm', 'md', 'lg'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            className="vc-ds-pill"
                            data-active={activeSize === sz}
                            onClick={() => setActiveSize(sz)}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>

                      <div className="vc-ds-stage">
                        <span className="vc-ds-preview-btn" style={variantButtonStyle(activeVariant, activeSize)}>
                          {comp.name} · {activeVariant}
                        </span>
                      </div>
                    </>
                  )}

                  {isMatrixOpen && (
                    <div className="vc-ds-matrix-grid" data-testid={`ds-matrix-${comp.name.toLowerCase()}`}>
                      {matrixStates.map((stateName, idx) => (
                        <div key={stateName} className="vc-ds-matrix-cell" style={{ opacity: idx === 2 ? 0.45 : 1 }}>
                          <span
                            className="vc-ds-preview-btn"
                            style={{
                              ...variantButtonStyle(activeVariant, 'sm'),
                              ...(idx === 1 ? { outline: '1px solid #0099ff' } : {}),
                            }}
                          >
                            Aa
                          </span>
                          <span>{stateName}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="vc-ds-actions">
                    <button
                      type="button"
                      className="vc-ds-action-btn"
                      onClick={() => {
                        copyToken(comp.id, jsxSnippet);
                        onInsertSnippet?.(jsxSnippet);
                      }}
                    >
                      {copiedId === comp.id ? <Check size={12} /> : <Plus size={12} />}
                      <span>{copiedId === comp.id ? t('studioPanels.ds.copiedJsx') : t('studioPanels.ds.insertJsx')}</span>
                    </button>
                    <button
                      type="button"
                      className="vc-ds-action-btn"
                      onClick={() => setMatrixOpenId(isMatrixOpen ? null : comp.id)}
                    >
                      <Grid2x2 size={12} />
                      <span>{isMatrixOpen ? t('studioPanels.ds.hideStates') : t('studioPanels.ds.stateMatrix')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </>
        ) : (
          <>
            <div className="vc-ds-section-label">
              <span>{t('studioPanels.ds.colorVariables')}</span>
              <span>{tokenFilePath ?? 'CSS :root'}</span>
            </div>
            {filteredColors.map((tok) => (
              <div key={tok.id} className="vc-ds-token-row" data-testid={`ds-token-${tok.id}`}>
                <div className="vc-ds-token-top">
                  <span className="vc-ds-token-name">{tok.cssVar}</span>
                  <span className="vc-ds-token-sub">{tok.contrast}</span>
                </div>
                <div className="vc-ds-swatch-wrap">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="color"
                      aria-label={tok.cssVar}
                      className="vc-ds-color-input"
                      value={/^#[0-9A-Fa-f]{6}$/.test(tok.value) ? tok.value : '#000000'}
                      onChange={(e) => updateColor(tok.id, tok.cssVar, e.target.value)}
                    />
                    <input
                      type="text"
                      aria-label={t('studioPanels.ds.hexAria', { name: tok.cssVar })}
                      className="vc-ds-token-val"
                      value={tok.value}
                      onChange={(e) => updateColor(tok.id, tok.cssVar, e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="vc-ds-pill"
                    aria-label={t('studioPanels.ds.copyCssVar')}
                    title={t('studioPanels.ds.copyCssVar')}
                    onClick={() => copyToken(tok.id, `var(${tok.cssVar})`)}
                  >
                    {copiedId === tok.id ? <Check size={10} /> : <Copy size={10} />}
                  </button>
                </div>
              </div>
            ))}

            <div className="vc-ds-section-label">
              <span>{t('studioPanels.ds.typographyScale')}</span>
              <span>{t('studioPanels.ds.ratioBadge')}</span>
            </div>
            {TYPE_SCALE.map((item) => (
              <div key={item.token} className="vc-ds-token-row">
                <div className="vc-ds-token-top">
                  <span className="vc-ds-token-name">{item.name}</span>
                  <span className="vc-ds-badge">{item.token}</span>
                </div>
                <span className="vc-ds-token-sub">{item.spec}</span>
              </div>
            ))}

            <div className="vc-ds-section-label">
              <span>{t('studioPanels.ds.spacingLadder')}</span>
              <span>{t('studioPanels.ds.baseBadge')}</span>
            </div>
            <div className="vc-ds-card">
              {SPACING_SCALE.map((px) => (
                <div key={px} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span className="vc-ds-token-name" style={{ width: 52 }}>{`space-${px / 4}`}</span>
                  <div style={{ flex: 1 }}>
                    <div className="vc-ds-scale-bar" style={{ width: `${Math.min(100, px * 2.5)}%` }} />
                  </div>
                  <span className="vc-ds-token-sub" style={{ width: 32, textAlign: 'right' }}>{`${px}px`}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

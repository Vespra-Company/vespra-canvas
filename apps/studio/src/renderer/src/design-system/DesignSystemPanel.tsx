import { useState } from 'react';
import { Check, Copy, Grid2x2, Plus } from 'lucide-react';
import './design-system.css';

type SystemTab = 'components' | 'tokens';
type VariantName = 'primary' | 'secondary' | 'outline' | 'ghost';
type SizeName = 'sm' | 'md' | 'lg';

interface ComponentSpec {
  id: string;
  name: string;
  filePath: string;
  category: 'Primitives' | 'Layout' | 'Data' | 'Forms';
  variants: readonly VariantName[];
  propsSummary: string;
}

interface ColorToken {
  id: string;
  cssVar: string;
  role: string;
  value: string;
  contrast: string;
}

const COMPONENTS: readonly ComponentSpec[] = [
  {
    id: 'button',
    name: 'Button',
    filePath: 'src/components/ui/button.tsx',
    category: 'Primitives',
    variants: ['primary', 'secondary', 'outline', 'ghost'],
    propsSummary: 'variant · size · loading · icon',
  },
  {
    id: 'card-stack',
    name: 'SurfaceCard',
    filePath: 'src/components/ui/surface-card.tsx',
    category: 'Layout',
    variants: ['primary', 'secondary', 'outline'],
    propsSummary: 'elevation · padding · interactive',
  },
  {
    id: 'data-table',
    name: 'DataTable',
    filePath: 'src/components/data/data-table.tsx',
    category: 'Data',
    variants: ['primary', 'outline'],
    propsSummary: 'columns · sorting · emptyState · loading',
  },
  {
    id: 'field-input',
    name: 'FormField',
    filePath: 'src/components/forms/form-field.tsx',
    category: 'Forms',
    variants: ['primary', 'outline', 'ghost'],
    propsSummary: 'label · validation · helperText',
  },
];

const INITIAL_COLORS: readonly ColorToken[] = [
  { id: 'bg-canvas', cssVar: '--bg-canvas', role: 'Canvas ground', value: '#0D0D0F', contrast: 'AAA 18.8:1' },
  { id: 'bg-surface', cssVar: '--bg-surface', role: 'Panel surface', value: '#16161A', contrast: 'AAA 16.9:1' },
  { id: 'bg-elevated', cssVar: '--bg-elevated', role: 'Elevated card', value: '#1F1F24', contrast: 'AAA 15.1:1' },
  { id: 'border-subtle', cssVar: '--border-hairline', role: '1px hairline', value: '#2A2A32', contrast: 'UI 1.6:1' },
  { id: 'text-primary', cssVar: '--text-primary', role: 'Primary ink', value: '#F4F4F6', contrast: 'AAA 18.2:1' },
  { id: 'accent-blue', cssVar: '--accent-selection', role: 'Selection & focus', value: '#0099FF', contrast: 'AA 7.4:1' },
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

export interface DesignSystemPanelProps {
  onInsertSnippet?: (snippet: string) => void;
}

export function DesignSystemPanel({ onInsertSnippet }: DesignSystemPanelProps): React.JSX.Element {
  const [tab, setTab] = useState<SystemTab>('components');
  const [query, setQuery] = useState('');
  const [selectedComp, setSelectedComp] = useState<string>('button');
  const [activeVariant, setActiveVariant] = useState<VariantName>('primary');
  const [activeSize, setActiveSize] = useState<SizeName>('md');
  const [matrixOpenId, setMatrixOpenId] = useState<string | null>('button');
  const [colors, setColors] = useState<readonly ColorToken[]>(INITIAL_COLORS);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredComponents = COMPONENTS.filter(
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

  const updateColor = (id: string, nextHex: string): void => {
    setColors((prev) => prev.map((tok) => (tok.id === id ? { ...tok, value: nextHex.toUpperCase() } : tok)));
  };

  const copyToken = (id: string, text: string): void => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1200);
  };

  return (
    <div className="vc-ds-root" data-testid="design-system-panel">
      <div className="vc-ds-header">
        <div className="vc-ds-title-row">
          <span className="vc-ds-title">Design System</span>
          <span className="vc-ds-badge">2-Way Sync</span>
        </div>

        <div className="vc-ds-tabs" role="tablist" aria-label="Design system sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'components'}
            data-active={tab === 'components'}
            className="vc-ds-tab"
            data-testid="ds-tab-components"
            onClick={() => setTab('components')}
          >
            Components ({COMPONENTS.length})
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
            Tokens ({colors.length + TYPE_SCALE.length})
          </button>
        </div>

        <input
          type="search"
          className="vc-ds-search"
          placeholder={tab === 'components' ? 'Filter components, props, paths…' : 'Filter CSS variables & scales…'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          data-testid="ds-search-input"
        />
      </div>

      <div className="vc-ds-scroll">
        {tab === 'components' ? (
          <>
            <div className="vc-ds-section-label">
              <span>Project Registry</span>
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
                  data-testid={`ds-component-${comp.id}`}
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
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveVariant(v);
                            }}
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
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveSize(sz);
                            }}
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
                    <div className="vc-ds-matrix-grid" data-testid={`ds-matrix-${comp.id}`}>
                      {(['Default', 'Hover', 'Disabled'] as const).map((stateName, idx) => (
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
                      onClick={(e) => {
                        e.stopPropagation();
                        copyToken(comp.id, jsxSnippet);
                        onInsertSnippet?.(jsxSnippet);
                      }}
                    >
                      {copiedId === comp.id ? <Check size={12} /> : <Plus size={12} />}
                      <span>{copiedId === comp.id ? 'Copied JSX' : 'Insert JSX'}</span>
                    </button>
                    <button
                      type="button"
                      className="vc-ds-action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMatrixOpenId(isMatrixOpen ? null : comp.id);
                      }}
                    >
                      <Grid2x2 size={12} />
                      <span>{isMatrixOpen ? 'Hide States' : 'State Matrix'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </>
        ) : (
          <>
            <div className="vc-ds-section-label">
              <span>Color Variables</span>
              <span>globals.css</span>
            </div>
            {filteredColors.map((tok) => (
              <div key={tok.id} className="vc-ds-token-row" data-testid={`ds-token-${tok.id}`}>
                <div className="vc-ds-swatch-wrap">
                  <input
                    type="color"
                    aria-label={tok.cssVar}
                    className="vc-ds-color-input"
                    value={tok.value}
                    onChange={(e) => updateColor(tok.id, e.target.value)}
                  />
                  <div className="vc-ds-token-meta">
                    <span className="vc-ds-token-name">{tok.cssVar}</span>
                    <span className="vc-ds-token-sub">
                      {tok.role} · {tok.contrast}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <input
                    type="text"
                    aria-label={`${tok.cssVar} hex`}
                    className="vc-ds-token-val"
                    value={tok.value}
                    onChange={(e) => updateColor(tok.id, e.target.value)}
                  />
                  <button
                    type="button"
                    className="vc-ds-pill"
                    title="Copy CSS var"
                    onClick={() => copyToken(tok.id, `var(${tok.cssVar})`)}
                  >
                    {copiedId === tok.id ? <Check size={11} /> : <Copy size={11} />}
                  </button>
                </div>
              </div>
            ))}

            <div className="vc-ds-section-label">
              <span>Typography Scale</span>
              <span>1.125 Ratio</span>
            </div>
            {TYPE_SCALE.map((item) => (
              <div key={item.token} className="vc-ds-token-row">
                <div className="vc-ds-token-meta">
                  <span className="vc-ds-token-name">{item.name}</span>
                  <span className="vc-ds-token-sub">{item.spec}</span>
                </div>
                <span className="vc-ds-badge">{item.token}</span>
              </div>
            ))}

            <div className="vc-ds-section-label">
              <span>Spacing Ladder</span>
              <span>4px Base</span>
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

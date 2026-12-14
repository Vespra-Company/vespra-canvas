import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { DesignSystemPanel } from '../design-system/DesignSystemPanel.js';
import { parseCssColorTokens, replaceCssVariableHex } from '../design-system/scanner.js';
import { StackBackendPanel } from '../stack/StackBackendPanel.js';
import {
  detectFrameworkFromFilesAndPkg,
  parseDrizzleOrPrismaTables,
  parseEnvExampleKeys,
} from '../stack/scanner.js';
import { applyClassesToJsxSource, DesignInspector } from './DesignInspector.js';

describe('Vespra Canvas V1 Studio panels & scanners', () => {
  it('renders the Design System component and variable studio', () => {
    const html = renderToStaticMarkup(<DesignSystemPanel />);
    expect(html).toContain('data-testid="design-system-panel"');
    expect(html).toContain('Components');
    expect(html).toContain('Variables');
    expect(html).toContain('&lt;Button /&gt;');
  });

  it('parses and updates CSS color variables two-way', () => {
    const css = `:root {\n  --bg-canvas: #0d0d0f;\n  --accent: #09f;\n}\n`;
    const tokens = parseCssColorTokens(css, 'src/styles/tokens.css');
    expect(tokens.map((t) => [t.cssVar, t.value])).toEqual([
      ['--bg-canvas', '#0D0D0F'],
      ['--accent', '#0099FF'],
    ]);
    const updated = replaceCssVariableHex(css, '--accent', '#38BDF8');
    expect(updated).toContain('--accent: #38BDF8;');
  });

  it('renders the Full-Stack Framework & Backend workbench and detects schemas/env', () => {
    const html = renderToStaticMarkup(<StackBackendPanel />);
    expect(html).toContain('data-testid="stack-backend-panel"');
    expect(html).toContain('Next.js · App Router + RSC');
    expect(html).toContain('Services');
    expect(html).toContain('API &amp; Actions');
    expect(html).toContain('Data &amp; Env');

    const fw = detectFrameworkFromFilesAndPkg(['turbo.json', 'apps/api/index.ts'], '{"dependencies":{"hono":"4.0.0"}}');
    expect(fw.id).toBe('hono-monorepo');

    const tables = parseDrizzleOrPrismaTables(
      `export const users = pgTable('users', { id: uuid('id'), email: text('email') });`,
      'db/schema.ts',
    );
    expect(tables[0]?.name).toBe('users');
    expect(tables[0]?.columns).toEqual(['id uuid', 'email text']);

    const envs = parseEnvExampleKeys('DATABASE_URL=postgres://...\nNEXT_PUBLIC_URL=http://...\n');
    expect(envs).toEqual([
      { key: 'DATABASE_URL', scope: 'server', documented: true },
      { key: 'NEXT_PUBLIC_URL', scope: 'public', documented: true },
    ]);
  });

  it('renders the Framer + Webflow Design Inspector with Selector bar, Box Model, and JSX writer', () => {
    const html = renderToStaticMarkup(<DesignInspector selectedLabel="<CheckoutCard />" />);
    expect(html).toContain('data-testid="design-inspector"');
    expect(html).toContain('data-testid="insp-selector-bar"');
    expect(html).toContain('data-testid="insp-box-model"');
    expect(html).toContain('&lt;CheckoutCard /&gt;');
    expect(html).toContain('flex flex-row');
    expect(html).toContain('Apply JSX');

    const rewritten = applyClassesToJsxSource(
      `export function Hero() { return <header className="old">Hi</header>; }`,
      'hero-stack flex gap-4',
    );
    expect(rewritten).toContain('className="hero-stack flex gap-4"');
  });
});

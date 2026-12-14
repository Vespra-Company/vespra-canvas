import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { setLocale } from '@studio/i18n';
import { DesignSystemPanel } from '../design-system/DesignSystemPanel.js';
import { parseCssColorTokens, replaceCssVariableHex } from '../design-system/scanner.js';
import { StackBackendPanel } from '../stack/StackBackendPanel.js';
import {
  detectFrameworkFromFilesAndPkg,
  extractEnvReferencesFromSource,
  parseDrizzleOrPrismaTables,
} from '../stack/scanner.js';
import { framesRendering } from '../preview/store.js';
import { parseSelectedClasses } from './classParser.js';
import { buildCompleteTailwindTokens, DesignInspector } from './DesignInspector.js';
import {
  isValidClassToken,
  rewriteJsxElementClassNameAtLine,
  sanitizeClassTokens,
} from './jsxClassWriter.js';

describe('Vespra Canvas V1 Studio panels, scanners & security guards', () => {
  it('renders localized Design System, Stack, and Inspector surfaces across en, ja, and zh-CN', () => {
    try {
      setLocale('en');
      const enHtml = renderToStaticMarkup(<DesignSystemPanel />);
      expect(enHtml).toContain('Design System');

      setLocale('ja');
      const jaDs = renderToStaticMarkup(<DesignSystemPanel />);
      const jaStack = renderToStaticMarkup(<StackBackendPanel />);
      const jaInsp = renderToStaticMarkup(<DesignInspector selectedLabel="<Card />" />);
      expect(jaDs).toContain('デザインシステム');
      expect(jaStack).toContain('スタックとバックエンド');
      expect(jaInsp).toContain('余白（ボックスモデル）');

      setLocale('zh-CN');
      const zhInsp = renderToStaticMarkup(<DesignInspector selectedLabel="<Card />" />);
      expect(zhInsp).toContain('边距（盒模型）');
    } finally {
      setLocale('en');
    }
  });

  it('disables Apply JSX when no verified source mapping is present', () => {
    const unmapped = renderToStaticMarkup(<DesignInspector selectedLabel="<Hero />" />);
    expect(unmapped).toMatch(/<button[^>]*disabled=""[^>]*data-testid="insp-apply-source"/);

    const mapped = renderToStaticMarkup(
      <DesignInspector
        selectionId="el-1"
        selectedLabel="<Hero />"
        selectedPath="src/Hero.tsx"
        selectedLine={3}
      />,
    );
    expect(mapped).not.toMatch(/<button[^>]*disabled=""[^>]*data-testid="insp-apply-source"/);
  });

  it('rejects quotes, braces, angle brackets, and replacement metacharacters in preview classes', () => {
    const hostile = [
      'safe-card',
      'bad"onClick={alert(1)}',
      "bad'x",
      'bad{expr}',
      'bad<script>',
      'bad$&inject',
      "bad$'tail",
      'bad space',
      'max-sm:flex-col',
      'bg-[#18181b]',
    ];
    expect(sanitizeClassTokens(hostile)).toEqual(['safe-card', 'max-sm:flex-col', 'bg-[#18181b]']);
    expect(isValidClassToken('bad"quote')).toBe(false);
    expect(isValidClassToken('bad{brace}')).toBe(false);
    expect(isValidClassToken('bad$&meta')).toBe(false);
    expect(
      rewriteJsxElementClassNameAtLine('<div className="old">Hi</div>', 1, ['bad"quote']),
    ).toBeNull();
  });

  it('rewrites only the JSX opening tag on the mapped target line and refuses dynamic expressions', () => {
    const file = [
      'export function Page() {',
      '  return (',
      '    <main className="keep-outer">',
      '      <section data-note={a > b ? "x" : "y"} className="old-target">',
      '        <span>Body</span>',
      '      </section>',
      '    </main>',
      '  );',
      '}',
    ].join('\n');

    const updated = rewriteJsxElementClassNameAtLine(file, 4, ['hero-stack', 'flex', 'gap-[16px]']);
    expect(updated).not.toBeNull();
    expect(updated).toContain('<main className="keep-outer">');
    expect(updated).toContain('<section data-note={a > b ? "x" : "y"} className="hero-stack flex gap-[16px]">');

    const inserted = rewriteJsxElementClassNameAtLine('<div>\n  <aside id="a">Hi</aside>\n</div>', 2, ['p-4']);
    expect(inserted).toContain('<aside className="p-4" id="a">Hi</aside>');

    const dynamic = rewriteJsxElementClassNameAtLine('<div className={cn("a")}>Hi</div>', 1, ['p-4']);
    expect(dynamic).toBeNull();

    const commentTrap = 'const tpl = `<div className="trap">`;\nexport const Real = () => <div className="real">ok</div>;';
    expect(rewriteJsxElementClassNameAtLine(commentTrap, 1, ['p-4'])).toBeNull();
    expect(rewriteJsxElementClassNameAtLine(commentTrap, 2, ['p-4'])).toContain('<div className="p-4">ok</div>');
  });

  it('serializes base desktop classes together with breakpoint and hover state overrides including zero resets', () => {
    const base = {
      layout: 'stack' as const,
      direction: 'row' as const,
      distribute: 'between' as const,
      alignIndex: 4,
      gap: 16,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      padding: { top: 24, right: 24, bottom: 24, left: 24 },
      gridCols: 3,
      widthMode: 'fill' as const,
      widthPx: 640,
      heightMode: 'fit' as const,
      heightPx: 320,
      radius: 8,
      fillHex: '#18181B',
      opacity: 100,
      fontSize: 14,
      fontWeight: '500' as const,
    };
    const tokens = buildCompleteTailwindTokens(['card'], base, {
      'phone:default': { direction: 'col', gap: 8, padding: { top: 0, right: 0, bottom: 0, left: 0 } },
      'desktop:hover': { fillHex: '#27272A' },
    });
    expect(tokens).toContain('flex-row');
    expect(tokens).toContain('gap-[16px]');
    expect(tokens).toContain('max-sm:flex-col');
    expect(tokens).toContain('max-sm:gap-[8px]');
    expect(tokens).toContain('max-sm:p-[0px]');
    expect(tokens).toContain('hover:bg-[#27272a]');
  });

  it('writes back parsed classes unchanged and replaces, never duplicates, a property an edit sets', () => {
    const parsed = parseSelectedClasses(['hero-stack', 'surface-card', 'flex', 'flex-col', 'gap-4', 'p-8', 'rounded-2xl']);
    const untouched = buildCompleteTailwindTokens(parsed.selector, parsed.base, parsed.overrides);
    expect(untouched).toEqual(['hero-stack', 'surface-card', 'flex', 'flex-col', 'gap-[16px]', 'p-[32px]', 'rounded-[16px]']);

    const edited = buildCompleteTailwindTokens(
      ['card', 'flex-col', 'p-8', 'max-sm:gap-4'],
      { direction: 'row', padding: { top: 24, right: 24, bottom: 24, left: 24 } },
      { 'phone:default': { gap: 8 } },
    );
    expect(edited).toEqual(['card', 'flex-row', 'p-[24px]', 'max-sm:gap-[8px]']);
  });

  it('counts the Frames whose guest reports rendering the mapped file', () => {
    const frames = { f1: ['src/Hero.tsx'], f2: ['src/Hero.tsx', 'src/Button.tsx'], f3: ['src/Button.tsx'] };
    expect(framesRendering(frames, 'src/Hero.tsx')).toBe(2);
    expect(framesRendering(frames, 'src/Card.tsx')).toBe(0);
    expect(framesRendering(frames, undefined)).toBe(0);
  });

  it('parses CSS color variables and source env references cleanly', () => {
    const css = `:root {\n  --bg-canvas: #0d0d0f;\n  --accent: #09f;\n}\n`;
    const tokens = parseCssColorTokens(css, 'src/styles/tokens.css');
    expect(tokens.map((item) => [item.cssVar, item.value])).toEqual([
      ['--bg-canvas', '#0D0D0F'],
      ['--accent', '#0099FF'],
    ]);
    expect(replaceCssVariableHex(css, '--accent', '#38BDF8')).toContain('--accent: #38BDF8;');

    const fw = detectFrameworkFromFilesAndPkg(['turbo.json', 'apps/api/index.ts'], '{"dependencies":{"hono":"4.0.0"}}');
    expect(fw.id).toBe('hono-monorepo');

    const tables = parseDrizzleOrPrismaTables(
      `export const users = pgTable('users', { id: uuid('id'), email: text('email') });`,
      'db/schema.ts',
    );
    expect(tables[0]?.name).toBe('users');

    const envs = extractEnvReferencesFromSource([
      `const db = process.env.DATABASE_URL; const pub = import.meta.env.VITE_API_URL; const env = process.env.NODE_ENV;`,
    ]);
    expect(envs).toEqual([
      { key: 'DATABASE_URL', scope: 'server' },
      { key: 'VITE_API_URL', scope: 'public' },
    ]);
  });
});

import type { CodeSnapshot, StudioBridge } from '@studio/events';

export type VariantName = 'primary' | 'secondary' | 'outline' | 'ghost';

export interface DiscoveredComponent {
  id: string;
  name: string;
  filePath: string;
  category: 'Primitives' | 'Layout' | 'Data' | 'Forms';
  variants: readonly VariantName[];
}

export interface DiscoveredColorToken {
  id: string;
  cssVar: string;
  role: string;
  value: string;
  contrast: string;
  sourcePath: string;
}

export interface DesignSystemScanResult {
  components: readonly DiscoveredComponent[];
  colors: readonly DiscoveredColorToken[];
  tokenFilePath: string | null;
  tokenSnapshot: CodeSnapshot | null;
  tokenFileText: string | null;
}

const COMPONENT_FILE_RE = /(?:^|\/)components\/.+\.(?:tsx|jsx|vue|svelte|astro)$/;
const CSS_TOKEN_FILE_RE = /(?:tokens|globals|theme|variables|styles|app)\.css$/i;
const HEX_VAR_RE = /(--[a-zA-Z0-9-_]+)\s*:\s*(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})\b/g;

function expandHex(hex: string): string {
  if (hex.length === 4) {
    const r = hex[1]!;
    const g = hex[2]!;
    const b = hex[3]!;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return hex.toUpperCase();
}

function relativeLuminance(hex6: string): number {
  const channels = [hex6.slice(1, 3), hex6.slice(3, 5), hex6.slice(5, 7)].map((part) => {
    const srgb = Number.parseInt(part, 16) / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
}

export function wcagBadgeAgainstWhiteOrBlack(hex: string): string {
  const full = expandHex(hex);
  const lum = relativeLuminance(full);
  const vsWhite = (1.05) / (lum + 0.05);
  const vsBlack = (lum + 0.05) / 0.05;
  const best = Math.max(vsWhite, vsBlack);
  const tier = best >= 7 ? 'AAA' : best >= 4.5 ? 'AA' : 'UI';
  return `${tier} ${best.toFixed(1)}:1`;
}

function inferCategory(path: string, name: string): DiscoveredComponent['category'] {
  const lower = `${path} ${name}`.toLowerCase();
  if (lower.includes('form') || lower.includes('input') || lower.includes('field') || lower.includes('select')) {
    return 'Forms';
  }
  if (lower.includes('table') || lower.includes('chart') || lower.includes('stat') || lower.includes('list')) {
    return 'Data';
  }
  if (lower.includes('card') || lower.includes('shell') || lower.includes('nav') || lower.includes('hero') || lower.includes('section')) {
    return 'Layout';
  }
  return 'Primitives';
}

function pascalFromPath(filePath: string): string {
  const base = filePath.split('/').pop()?.replace(/\.(tsx|jsx|vue|svelte|astro)$/, '') ?? 'Component';
  return base
    .split(/[-_.]/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join('');
}

export function parseCssColorTokens(cssText: string, sourcePath: string): DiscoveredColorToken[] {
  const seen = new Set<string>();
  const tokens: DiscoveredColorToken[] = [];
  for (const match of cssText.matchAll(HEX_VAR_RE)) {
    const cssVar = match[1];
    const rawHex = match[2];
    if (!cssVar || !rawHex || seen.has(cssVar)) continue;
    seen.add(cssVar);
    const value = expandHex(rawHex);
    const label = cssVar.replace(/^--/, '').replaceAll('-', ' ');
    tokens.push({
      id: cssVar.replace(/^--/, ''),
      cssVar,
      role: label[0] ? label[0].toUpperCase() + label.slice(1) : cssVar,
      value,
      contrast: wcagBadgeAgainstWhiteOrBlack(value),
      sourcePath,
    });
  }
  return tokens;
}

export function replaceCssVariableHex(cssText: string, cssVar: string, nextHex: string): string {
  const escaped = cssVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(${escaped}\\s*:\\s*)(#[0-9a-fA-F]{3,8})\\b`);
  return cssText.replace(pattern, `$1${nextHex.toUpperCase()}`);
}

export async function scanProjectDesignSystem(
  bridge: Pick<StudioBridge, 'codeList' | 'codeRead'>,
): Promise<DesignSystemScanResult> {
  const listed = await bridge.codeList({});
  if (!listed.ok) {
    return { components: [], colors: [], tokenFilePath: null, tokenSnapshot: null, tokenFileText: null };
  }

  const componentPaths = listed.files.filter((f) => COMPONENT_FILE_RE.test(f)).slice(0, 24);
  const components: DiscoveredComponent[] = [];

  for (const filePath of componentPaths) {
    const read = await bridge.codeRead({ path: filePath });
    const exportedMatch = read.ok
      ? /export\s+(?:function|const)\s+([A-Z][A-Za-z0-9_]*)/.exec(read.text)
      : null;
    const name = exportedMatch?.[1] ?? pascalFromPath(filePath);
    const hasOutline = read.ok && read.text.includes('outline');
    const hasGhost = read.ok && read.text.includes('ghost');
    const variants: VariantName[] = [
      'primary',
      'secondary',
      ...(hasOutline ? (['outline'] as const) : (['outline'] as const)),
      ...(hasGhost ? (['ghost'] as const) : []),
    ];
    components.push({
      id: filePath,
      name,
      filePath,
      category: inferCategory(filePath, name),
      variants,
    });
  }

  const cssCandidates = listed.files.filter((f) => CSS_TOKEN_FILE_RE.test(f));
  for (const cssPath of cssCandidates) {
    const read = await bridge.codeRead({ path: cssPath });
    if (!read.ok) continue;
    const colors = parseCssColorTokens(read.text, cssPath);
    if (colors.length > 0) {
      return {
        components,
        colors,
        tokenFilePath: cssPath,
        tokenSnapshot: read.snapshot,
        tokenFileText: read.text,
      };
    }
  }

  return { components, colors: [], tokenFilePath: null, tokenSnapshot: null, tokenFileText: null };
}

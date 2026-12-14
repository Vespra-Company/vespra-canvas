import type { StudioBridge } from '@studio/events';

export type FrameworkId = 'nextjs' | 'tanstack' | 'astro' | 'sveltekit' | 'hono-monorepo' | 'vite-react';

export interface DetectedFramework {
  id: FrameworkId;
  label: string;
  routerSpec: string;
  boundaryNote: string;
}

export interface DiscoveredApiEndpoint {
  id: string;
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'ACT';
  path: string;
  file: string;
  sampleResponse: string;
}

export interface DiscoveredSchemaTable {
  name: string;
  orm: string;
  columns: readonly string[];
}

export interface EnvContractEntry {
  key: string;
  scope: 'server' | 'public' | 'worker';
}

export interface ProjectStackScanResult {
  framework: DetectedFramework;
  endpoints: readonly DiscoveredApiEndpoint[];
  tables: readonly DiscoveredSchemaTable[];
  envContract: readonly EnvContractEntry[];
}

const BUILTIN_ENV_KEYS = new Set(['NODE_ENV', 'MODE', 'DEV', 'PROD', 'SSR', 'BASE_URL', 'TZ', 'CI']);
const ENV_REF_RE = /(?:process\.env(?:\.([A-Z][A-Z0-9_]{1,63})|\[\s*['"]([A-Z][A-Z0-9_]{1,63})['"]\s*\])|import\.meta\.env\.([A-Z][A-Z0-9_]{1,63}))/g;

export const FRAMEWORK_PROFILES: Record<FrameworkId, DetectedFramework> = {
  nextjs: {
    id: 'nextjs',
    label: 'Next.js · App Router + RSC',
    routerSpec: 'app/**/page.tsx · Route Handlers · Server Actions',
    boundaryNote: 'RSC boundary guard active · client hooks auto-flagged',
  },
  tanstack: {
    id: 'tanstack',
    label: 'TanStack Start · Vite + Nitro',
    routerSpec: 'app/routes/*.tsx · createServerFn · Nitro SSR',
    boundaryNote: 'Type-safe loader & server function wire active',
  },
  astro: {
    id: 'astro',
    label: 'Astro · Server Islands',
    routerSpec: 'src/pages/** · Server Islands · Actions',
    boundaryNote: 'Multi-framework island source-map bridge active',
  },
  sveltekit: {
    id: 'sveltekit',
    label: 'SvelteKit · +page / +server',
    routerSpec: 'src/routes/**/+page.svelte · +server.ts · Form Actions',
    boundaryNote: 'SSR load + progressive form action inspector active',
  },
  'hono-monorepo': {
    id: 'hono-monorepo',
    label: 'Turborepo · Web + Hono API',
    routerSpec: 'apps/web (:3000) + apps/api (:8787) + packages/db',
    boundaryNote: 'Isolated worktree multi-port allocation active',
  },
  'vite-react': {
    id: 'vite-react',
    label: 'Vite + React · SPA / SSR',
    routerSpec: 'src/** · Vite HMR · API Proxy',
    boundaryNote: 'React Fiber + source-map component mapper active',
  },
};

export function detectFrameworkFromFilesAndPkg(
  files: readonly string[],
  pkgJsonText: string | null,
): DetectedFramework {
  const depsText = pkgJsonText ?? '';
  const hasTurbo = files.includes('turbo.json');
  if (hasTurbo && (depsText.includes('"hono"') || files.some((f) => f.startsWith('apps/api/')))) {
    return FRAMEWORK_PROFILES['hono-monorepo'];
  }
  if (depsText.includes('"@tanstack/react-start"') || depsText.includes('"@tanstack/start"')) {
    return FRAMEWORK_PROFILES.tanstack;
  }
  if (depsText.includes('"astro"') || files.some((f) => f.startsWith('astro.config.'))) {
    return FRAMEWORK_PROFILES.astro;
  }
  if (depsText.includes('"@sveltejs/kit"') || files.some((f) => f.startsWith('svelte.config.'))) {
    return FRAMEWORK_PROFILES.sveltekit;
  }
  if (depsText.includes('"next"') || files.some((f) => /^(?:src\/)?app\/.*page\.tsx$/.test(f))) {
    return FRAMEWORK_PROFILES.nextjs;
  }
  return FRAMEWORK_PROFILES['vite-react'];
}

function routeUrlFromAppRouteFile(filePath: string): string {
  return (
    '/' +
    filePath
      .replace(/^src\//, '')
      .replace(/^app\//, '')
      .replace(/\/route\.(?:ts|js|tsx)$/, '')
  );
}

export function parseDrizzleOrPrismaTables(text: string, filePath: string): DiscoveredSchemaTable[] {
  const tables: DiscoveredSchemaTable[] = [];
  const pgTableRe = /pgTable\(\s*['"]([a-zA-Z0-9_]+)['"]\s*,\s*\{([\s\S]*?)\}\s*\)/g;
  for (const match of text.matchAll(pgTableRe)) {
    const name = match[1];
    const body = match[2] ?? '';
    if (!name) continue;
    const cols: string[] = [];
    for (const colMatch of body.matchAll(/([a-zA-Z0-9_]+)\s*:\s*([a-zA-Z0-9_]+)\(/g)) {
      const colName = colMatch[1];
      const colType = colMatch[2];
      if (colName && colType) cols.push(`${colName} ${colType}`);
    }
    tables.push({ name, orm: filePath, columns: cols.slice(0, 6) });
  }

  const prismaModelRe = /model\s+([A-Za-z0-9_]+)\s*\{([\s\S]*?)\}/g;
  for (const match of text.matchAll(prismaModelRe)) {
    const name = match[1];
    const body = match[2] ?? '';
    if (!name) continue;
    const cols = body
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l !== '' && !l.startsWith('//') && !l.startsWith('@@'))
      .map((l) => l.split(/\s+/).slice(0, 2).join(' '))
      .slice(0, 6);
    tables.push({ name, orm: filePath, columns: cols });
  }
  return tables;
}

export function extractEnvReferencesFromSource(sources: readonly string[]): EnvContractEntry[] {
  const seen = new Set<string>();
  const entries: EnvContractEntry[] = [];
  for (const src of sources) {
    for (const match of src.matchAll(ENV_REF_RE)) {
      const key = match[1] ?? match[2] ?? match[3];
      if (!key || BUILTIN_ENV_KEYS.has(key) || seen.has(key)) continue;
      seen.add(key);
      const scope: EnvContractEntry['scope'] =
        key.startsWith('NEXT_PUBLIC_') || key.startsWith('VITE_') || key.startsWith('PUBLIC_')
          ? 'public'
          : key.includes('WEBHOOK') || key.includes('QUEUE')
            ? 'worker'
            : 'server';
      entries.push({ key, scope });
    }
  }
  return entries;
}

export async function scanProjectStack(
  bridge: Pick<StudioBridge, 'codeList' | 'codeRead'>,
): Promise<ProjectStackScanResult | null> {
  const listed = await bridge.codeList({});
  if (!listed.ok) return null;

  const pkgRead = listed.files.includes('package.json')
    ? await bridge.codeRead({ path: 'package.json' })
    : null;
  const pkgText = pkgRead && pkgRead.ok ? pkgRead.text : null;
  const framework = detectFrameworkFromFilesAndPkg(listed.files, pkgText);

  const inspectedSources: string[] = [];
  const endpoints: DiscoveredApiEndpoint[] = [];
  const routeFiles = listed.files.filter((f) => /(?:^|\/)app\/api\/.+\/route\.(?:ts|js|tsx)$/.test(f)).slice(0, 12);
  for (const rf of routeFiles) {
    const read = await bridge.codeRead({ path: rf });
    const urlPath = routeUrlFromAppRouteFile(rf);
    const methods: ('GET' | 'POST' | 'PATCH' | 'DELETE')[] = [];
    if (read.ok) {
      inspectedSources.push(read.text);
      for (const m of ['GET', 'POST', 'PATCH', 'DELETE'] as const) {
        if (new RegExp(`export\\s+(?:async\\s+)?function\\s+${m}\\b`).test(read.text)) {
          methods.push(m);
        }
      }
    }
    for (const method of methods.length > 0 ? methods : (['GET'] as const)) {
      endpoints.push({
        id: `${method}-${rf}`,
        method,
        path: urlPath,
        file: rf,
        sampleResponse: `{\n  "ok": true,\n  "route": "${urlPath}",\n  "method": "${method}",\n  "durationMs": 8\n}`,
      });
    }
  }

  const actionFiles = listed.files.filter((f) => /(?:^|\/)actions\/.+\.(?:ts|tsx)$/.test(f)).slice(0, 8);
  for (const af of actionFiles) {
    const read = await bridge.codeRead({ path: af });
    if (!read.ok) continue;
    inspectedSources.push(read.text);
    if (!read.text.includes('use server')) continue;
    for (const fnMatch of read.text.matchAll(/export\s+async\s+function\s+([a-zA-Z0-9_]+)\s*\(/g)) {
      const fnName = fnMatch[1];
      if (!fnName) continue;
      endpoints.push({
        id: `act-${af}-${fnName}`,
        method: 'ACT',
        path: `${fnName}()`,
        file: af,
        sampleResponse: `{\n  "ok": true,\n  "action": "${fnName}",\n  "revalidated": true,\n  "durationMs": 6\n}`,
      });
    }
  }

  const tables: DiscoveredSchemaTable[] = [];
  const schemaFiles = listed.files.filter((f) => /(?:schema\.ts|schema\.prisma)$/.test(f)).slice(0, 6);
  for (const sf of schemaFiles) {
    const read = await bridge.codeRead({ path: sf });
    if (read.ok) {
      inspectedSources.push(read.text);
      tables.push(...parseDrizzleOrPrismaTables(read.text, sf));
    }
  }

  const envConfigFiles = listed.files
    .filter((f) => /(?:^|\/)(?:env|config)\.(?:ts|js|mjs|mts)$/.test(f))
    .slice(0, 6);
  for (const cf of envConfigFiles) {
    const read = await bridge.codeRead({ path: cf });
    if (read.ok) inspectedSources.push(read.text);
  }

  const envContract = extractEnvReferencesFromSource(inspectedSources);

  return { framework, endpoints, tables, envContract };
}

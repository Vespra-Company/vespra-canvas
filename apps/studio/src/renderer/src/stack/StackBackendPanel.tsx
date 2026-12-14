import { useEffect, useState } from 'react';
import { CheckCircle2, Play, RotateCw, Server, ShieldAlert, Square } from 'lucide-react';
import { studio } from '../bridge.js';
import { ignoreRefusal } from '../refusal.js';
import {
  FRAMEWORK_PROFILES,
  scanProjectStack,
  type DiscoveredApiEndpoint,
  type DiscoveredSchemaTable,
  type EnvContractEntry,
  type FrameworkId,
} from './scanner.js';
import './stack.css';

type StackTab = 'services' | 'api' | 'data';

interface ServiceUnit {
  id: string;
  name: string;
  runtime: string;
  port: number;
  running: boolean;
  latency: string;
}

const INITIAL_SERVICES: readonly ServiceUnit[] = [
  { id: 'web', name: 'web', runtime: 'Frontend Dev Server', port: 3000, running: true, latency: '12ms' },
  { id: 'api', name: 'api', runtime: 'Hono / REST + RPC Server', port: 8787, running: true, latency: '4ms' },
  { id: 'db', name: 'db', runtime: 'PostgreSQL 16 (Worktree Branch)', port: 5432, running: true, latency: '2ms' },
  { id: 'worker', name: 'worker', runtime: 'Background Queue Consumer', port: 9100, running: false, latency: 'idle' },
];

const FALLBACK_ENDPOINTS: readonly DiscoveredApiEndpoint[] = [
  {
    id: 'list-projects',
    method: 'GET',
    path: '/api/v1/projects',
    file: 'src/app/api/v1/projects/route.ts',
    sampleResponse: '{\n  "status": 200,\n  "items": [{ "id": "prj_01", "name": "Checkout v2", "live": true }],\n  "durationMs": 9\n}',
  },
  {
    id: 'create-checkout',
    method: 'POST',
    path: '/api/v1/checkout/session',
    file: 'src/app/api/v1/checkout/session/route.ts',
    sampleResponse: '{\n  "status": 201,\n  "sessionId": "cs_live_98a1f",\n  "currency": "USD",\n  "durationMs": 18\n}',
  },
  {
    id: 'save-theme-action',
    method: 'ACT',
    path: 'updateWorkspaceTokens()',
    file: 'src/actions/workspace.ts',
    sampleResponse: '{\n  "ok": true,\n  "revalidated": ["/dashboard", "/pricing"],\n  "durationMs": 6\n}',
  },
];

const FALLBACK_TABLES: readonly DiscoveredSchemaTable[] = [
  {
    name: 'workspaces',
    orm: 'packages/db/schema.ts',
    columns: ['id uuid', 'slug text', 'plan text', 'created_at timestamp'],
  },
  {
    name: 'deployments',
    orm: 'packages/db/schema.ts',
    columns: ['id uuid', 'workspace_id uuid', 'branch text', 'status text'],
  },
  {
    name: 'design_tokens',
    orm: 'packages/db/schema.ts',
    columns: ['id uuid', 'name text', 'value jsonb'],
  },
];

const FALLBACK_ENV: readonly EnvContractEntry[] = [
  { key: 'DATABASE_URL', scope: 'server', documented: true },
  { key: 'SESSION_SECRET', scope: 'server', documented: true },
  { key: 'NEXT_PUBLIC_API_ORIGIN', scope: 'public', documented: true },
  { key: 'WEBHOOK_SIGNING_SECRET', scope: 'worker', documented: false },
];

const FRAMEWORK_ORDER: readonly FrameworkId[] = [
  'nextjs',
  'tanstack',
  'astro',
  'sveltekit',
  'hono-monorepo',
  'vite-react',
];

export function StackBackendPanel(): React.JSX.Element {
  const [tab, setTab] = useState<StackTab>('services');
  const [frameworkId, setFrameworkId] = useState<FrameworkId>('nextjs');
  const [services, setServices] = useState<readonly ServiceUnit[]>(INITIAL_SERVICES);
  const [endpoints, setEndpoints] = useState<readonly DiscoveredApiEndpoint[]>(FALLBACK_ENDPOINTS);
  const [tables, setTables] = useState<readonly DiscoveredSchemaTable[]>(FALLBACK_TABLES);
  const [envContract, setEnvContract] = useState<readonly EnvContractEntry[]>(FALLBACK_ENV);
  const [testedEndpointId, setTestedEndpointId] = useState<string | null>(FALLBACK_ENDPOINTS[0]!.id);
  const [seedCount, setSeedCount] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    scanProjectStack(studio())
      .then((res) => {
        if (!active || !res) return;
        setFrameworkId(res.framework.id);
        if (res.endpoints.length > 0) {
          setEndpoints(res.endpoints);
          setTestedEndpointId(res.endpoints[0]!.id);
        }
        if (res.tables.length > 0) setTables(res.tables);
        if (res.envContract.length > 0) setEnvContract(res.envContract);
      })
      .catch(ignoreRefusal('sidebar', 'stack scan'));
    return () => {
      active = false;
    };
  }, []);

  const framework = FRAMEWORK_PROFILES[frameworkId];

  const toggleService = (id: string): void => {
    setServices((prev) =>
      prev.map((svc) =>
        svc.id === id
          ? { ...svc, running: !svc.running, latency: !svc.running ? '8ms' : 'stopped' }
          : svc,
      ),
    );
  };

  const runningCount = services.filter((s) => s.running).length;

  return (
    <div className="vc-stk-root" data-testid="stack-backend-panel">
      <div className="vc-stk-head">
        <div className="vc-stk-head-top">
          <span className="vc-stk-title">Stack & Backend</span>
          <span className="vc-stk-muted">{`${runningCount}/${services.length} services up`}</span>
        </div>

        <select
          aria-label="Framework adapter"
          className="vc-stk-select"
          data-testid="stack-framework-select"
          value={frameworkId}
          onChange={(e) => setFrameworkId(e.target.value as FrameworkId)}
        >
          {FRAMEWORK_ORDER.map((id) => (
            <option key={id} value={id}>
              {FRAMEWORK_PROFILES[id].label}
            </option>
          ))}
        </select>

        <div className="vc-stk-tabs" role="tablist" aria-label="Backend workbench views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'services'}
            data-active={tab === 'services'}
            className="vc-stk-tab"
            data-testid="stack-tab-services"
            onClick={() => setTab('services')}
          >
            Services
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'api'}
            data-active={tab === 'api'}
            className="vc-stk-tab"
            data-testid="stack-tab-api"
            onClick={() => setTab('api')}
          >
            API & Actions
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'data'}
            data-active={tab === 'data'}
            className="vc-stk-tab"
            data-testid="stack-tab-data"
            onClick={() => setTab('data')}
          >
            Data & Env
          </button>
        </div>
      </div>

      <div className="vc-stk-body">
        <div className="vc-stk-adapter-banner">
          <span className="vc-stk-adapter-meta">{framework.routerSpec}</span>
          <span className="vc-stk-adapter-sub">{framework.boundaryNote}</span>
        </div>

        {tab === 'services' ? (
          <>
            {services.map((svc) => (
              <div key={svc.id} className="vc-stk-card" data-testid={`stack-service-${svc.id}`}>
                <div className="vc-stk-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span className="vc-stk-dot" data-status={svc.running ? 'running' : 'stopped'} />
                    <Server size={12} />
                    <span className="vc-stk-mono">{svc.name}</span>
                    <span className="vc-stk-muted">{`:${svc.port}`}</span>
                  </div>
                  <button
                    type="button"
                    className="vc-stk-btn"
                    onClick={() => toggleService(svc.id)}
                  >
                    {svc.running ? <Square size={10} /> : <Play size={10} />}
                    <span>{svc.running ? 'Stop' : 'Start'}</span>
                  </button>
                </div>
                <div className="vc-stk-row">
                  <span className="vc-stk-muted">{svc.runtime}</span>
                  <span className="vc-stk-mono" style={{ fontSize: 10, color: '#9ca3af' }}>{svc.latency}</span>
                </div>
              </div>
            ))}

            <pre className="vc-stk-log" data-testid="stack-service-log">
              {`[web :3000] ready — HMR + fiber bridge connected\n[api :8787] 200 GET /api/v1/projects (9ms)\n[db  :5432] worktree branch schema synced (${tables.length} tables)${seedCount > 0 ? `\n[db  :5432] seeded 24 fixture rows (run #${seedCount})` : ''}`}
            </pre>
          </>
        ) : tab === 'api' ? (
          <>
            {endpoints.map((ep) => {
              const isOpen = testedEndpointId === ep.id;
              return (
                <div key={ep.id} className="vc-stk-card" data-testid={`stack-endpoint-${ep.id}`}>
                  <div className="vc-stk-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <span className="vc-stk-method" data-method={ep.method === 'PATCH' || ep.method === 'DELETE' ? 'POST' : ep.method}>
                        {ep.method}
                      </span>
                      <span className="vc-stk-mono" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ep.path}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="vc-stk-btn"
                      onClick={() => setTestedEndpointId(isOpen ? null : ep.id)}
                    >
                      <Play size={10} />
                      <span>{isOpen ? 'Hide' : 'Test'}</span>
                    </button>
                  </div>
                  <span className="vc-stk-muted">{ep.file}</span>
                  {isOpen && <pre className="vc-stk-log">{ep.sampleResponse}</pre>}
                </div>
              );
            })}
          </>
        ) : (
          <>
            <div className="vc-stk-row">
              <span className="vc-stk-muted">Worktree Schema ({tables.length} tables)</span>
              <button
                type="button"
                className="vc-stk-btn"
                onClick={() => setSeedCount((c) => c + 1)}
                data-testid="stack-seed-btn"
              >
                <RotateCw size={10} />
                <span>{seedCount > 0 ? `Seeded (#${seedCount})` : 'Run Worktree Seed'}</span>
              </button>
            </div>

            {tables.map((tbl) => (
              <div key={tbl.name} className="vc-stk-card">
                <div className="vc-stk-row">
                  <span className="vc-stk-mono">{tbl.name}</span>
                  <span className="vc-stk-muted">{tbl.orm}</span>
                </div>
                <div className="vc-stk-col-list">
                  {tbl.columns.map((col) => (
                    <span key={col} className="vc-stk-mono" style={{ fontSize: 10.5, color: '#a1a1aa' }}>
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            ))}

            <span className="vc-stk-muted">.env Contract (Values Redacted)</span>
            <div className="vc-stk-card">
              {envContract.map((envItem) => (
                <div key={envItem.key} className="vc-stk-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    {envItem.documented ? (
                      <CheckCircle2 size={12} color="#22c55e" />
                    ) : (
                      <ShieldAlert size={12} color="#f59e0b" />
                    )}
                    <span className="vc-stk-mono" style={{ fontSize: 10.5 }}>{envItem.key}</span>
                  </div>
                  <span className="vc-stk-muted">{envItem.scope}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

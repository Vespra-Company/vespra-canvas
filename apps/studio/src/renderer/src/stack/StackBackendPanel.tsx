import { useEffect, useState } from 'react';
import { CheckCircle2, Play, Server, Square } from 'lucide-react';
import type { ServerEntryState } from '@studio/events';
import { t } from '@studio/i18n';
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

const FRAMEWORK_ORDER: readonly FrameworkId[] = [
  'nextjs',
  'tanstack',
  'astro',
  'sveltekit',
  'hono-monorepo',
  'vite-react',
];

function isServerActive(entry: ServerEntryState): boolean {
  return entry.status === 'running' || entry.status === 'starting' || entry.status === 'stop-failed';
}

export interface StackBackendPanelProps {
  serverEntries?: readonly ServerEntryState[] | undefined;
  copiedEnvCount?: number | undefined;
}

export function StackBackendPanel({
  serverEntries = [],
  copiedEnvCount = 0,
}: StackBackendPanelProps): React.JSX.Element {
  const [tab, setTab] = useState<StackTab>('services');
  const [frameworkId, setFrameworkId] = useState<FrameworkId>('nextjs');
  const [endpoints, setEndpoints] = useState<readonly DiscoveredApiEndpoint[]>([]);
  const [tables, setTables] = useState<readonly DiscoveredSchemaTable[]>([]);
  const [envContract, setEnvContract] = useState<readonly EnvContractEntry[]>([]);
  const [testedEndpointId, setTestedEndpointId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    scanProjectStack(studio())
      .then((res) => {
        if (!active || !res) return;
        setFrameworkId(res.framework.id);
        setEndpoints(res.endpoints);
        setTestedEndpointId(res.endpoints[0]?.id ?? null);
        setTables(res.tables);
        setEnvContract(res.envContract);
      })
      .catch(ignoreRefusal('sidebar', 'stack scan'));
    return () => {
      active = false;
    };
  }, []);

  const framework = FRAMEWORK_PROFILES[frameworkId];
  const activeServers = serverEntries.filter(isServerActive).length;

  const toggleTrackedServer = (entry: ServerEntryState): void => {
    const active = isServerActive(entry);
    studio().serverIntent({
      press: active ? 'stop' : 'start',
      entryId: entry.entryId,
    });
  };

  return (
    <div className="vc-stk-root" data-testid="stack-backend-panel">
      <div className="vc-stk-head">
        <div className="vc-stk-head-top">
          <span className="vc-stk-title">{t('studioPanels.stack.title')}</span>
          <span className="vc-stk-muted">
            {t('studioPanels.stack.servicesUp', { running: activeServers, total: serverEntries.length })}
          </span>
        </div>

        <select
          aria-label={t('studioPanels.stack.frameworkAria')}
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

        <div className="vc-stk-tabs" role="tablist" aria-label={t('studioPanels.stack.tabsAria')}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'services'}
            data-active={tab === 'services'}
            className="vc-stk-tab"
            data-testid="stack-tab-services"
            onClick={() => setTab('services')}
          >
            {t('studioPanels.stack.servicesTab')}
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
            {t('studioPanels.stack.apiTab')}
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
            {t('studioPanels.stack.dataTab')}
          </button>
        </div>
      </div>

      <div className="vc-stk-body">
        <div className="vc-stk-adapter-banner">
          <span className="vc-stk-adapter-meta">{framework.routerSpec}</span>
          <span className="vc-stk-adapter-sub">{framework.boundaryNote}</span>
        </div>

        {tab === 'services' ? (
          serverEntries.length === 0 ? (
            <div className="vc-stk-card" data-testid="stack-no-servers">
              <span className="vc-stk-muted">{t('studioPanels.stack.noServers')}</span>
              <button
                type="button"
                className="vc-stk-btn"
                onClick={() => studio().serverIntent({ press: 'start' })}
                data-testid="stack-start-project"
              >
                <Play size={10} />
                <span>{t('studioPanels.stack.startProject')}</span>
              </button>
            </div>
          ) : (
            <>
              {serverEntries.map((svc) => {
                const running = isServerActive(svc);
                const canControl = svc.ownership !== 'users-own';
                return (
                  <div key={svc.entryId} className="vc-stk-card" data-testid={`stack-service-${svc.entryId}`}>
                    <div className="vc-stk-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                        <span className="vc-stk-dot" data-status={running ? 'running' : 'stopped'} />
                        <Server size={12} />
                        <span className="vc-stk-mono">{svc.folderName}</span>
                        {svc.port !== undefined && <span className="vc-stk-muted">{`:${String(svc.port)}`}</span>}
                      </div>
                      {canControl && (
                        <button
                          type="button"
                          className="vc-stk-btn"
                          onClick={() => toggleTrackedServer(svc)}
                        >
                          {running ? <Square size={10} /> : <Play size={10} />}
                          <span>{running ? t('studioPanels.stack.stop') : t('studioPanels.stack.start')}</span>
                        </button>
                      )}
                    </div>
                    <div className="vc-stk-row">
                      <span className="vc-stk-muted">{svc.ownership}</span>
                      <span className="vc-stk-mono" style={{ fontSize: 10, color: '#9ca3af' }}>{svc.status}</span>
                    </div>
                  </div>
                );
              })}
            </>
          )
        ) : tab === 'api' ? (
          endpoints.length === 0 ? (
            <div className="vc-stk-card">
              <span className="vc-stk-muted">{t('studioPanels.stack.noEndpoints')}</span>
            </div>
          ) : (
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
                        <span>{isOpen ? t('studioPanels.stack.hide') : t('studioPanels.stack.test')}</span>
                      </button>
                    </div>
                    <span className="vc-stk-muted">{ep.file}</span>
                    {isOpen && <pre className="vc-stk-log">{ep.sampleResponse}</pre>}
                  </div>
                );
              })}
            </>
          )
        ) : (
          <>
            <div className="vc-stk-row">
              <span className="vc-stk-muted">
                {t('studioPanels.stack.worktreeSchema', { count: tables.length })}
              </span>
              {copiedEnvCount > 0 && (
                <span className="vc-stk-muted">
                  {t('studioPanels.stack.copiedEnvCount', { count: copiedEnvCount })}
                </span>
              )}
            </div>

            {tables.length === 0 ? (
              <div className="vc-stk-card">
                <span className="vc-stk-muted">{t('studioPanels.stack.noTables')}</span>
              </div>
            ) : (
              tables.map((tbl) => (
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
              ))
            )}

            <span className="vc-stk-muted">{t('studioPanels.stack.envRefs')}</span>
            <div className="vc-stk-card">
              {envContract.length === 0 ? (
                <span className="vc-stk-muted">{t('studioPanels.stack.noEnvRefs')}</span>
              ) : (
                envContract.map((envItem) => (
                  <div key={envItem.key} className="vc-stk-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <CheckCircle2 size={12} color="#22c55e" />
                      <span className="vc-stk-mono" style={{ fontSize: 10.5 }}>{envItem.key}</span>
                    </div>
                    <span className="vc-stk-muted">{envItem.scope}</span>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

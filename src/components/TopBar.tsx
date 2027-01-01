import { useEffect, useState, type FormEvent } from 'react';
import { API_PRESETS, type ApiPresetKind } from '../api';
import { useI18n } from '../i18n';
import type { StatusResponse } from '../types';

export function TopBar({
  apiHost,
  onChangeApiHost,
  status,
  rttMs,
  connError,
  autoRefresh,
  onToggleAutoRefresh,
  currentRoute,
  onNavigate,
}: {
  apiHost: string;
  onChangeApiHost: (next: string) => void;
  status: StatusResponse | null;
  rttMs: number | null;
  connError: string | null;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  currentRoute: string;
  onNavigate: (hashPath: string) => void;
}) {
  const { lang, toggleLang, t } = useI18n();
  const [hostInput, setHostInput] = useState(apiHost);
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    setHostInput(apiHost);
  }, [apiHost]);

  const handleHostSubmit = (e: FormEvent) => {
    e.preventDefault();
    onChangeApiHost(hostInput);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    onNavigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const presetLabel = (kind: ApiPresetKind): string => {
    switch (kind) {
      case 'default':
        return t('presetDefault');
      case 'devnet':
        return t('presetDevnet');
      case 'local':
        return t('presetLocal');
    }
  };

  const net = (status?.network ?? 'offline').toUpperCase();
  const netTone =
    status && status.upstream_reachable && !status.chain_halted
      ? net === 'MAINNET'
        ? 'ok'
        : 'info'
      : 'err';

  const navItems = [
    { path: '/', label: t('navOverview') },
    { path: '/blocks', label: t('navBlocks') },
    { path: '/goals', label: t('navGoals') },
    { path: '/stubs', label: t('navStubs') },
    { path: '/txs', label: t('navTxs') },
    { path: '/roster', label: t('navRoster') },
    ...(status?.faucet_enabled ? [{ path: '/faucet', label: t('navFaucet') }] : []),
  ];

  return (
    <header className="topbar">
      <div className="topbar-row topbar-api">
        <div className="brand" onClick={() => onNavigate('/')} role="button" tabIndex={0}>
          <span className="brand-glyph">⊢</span>
          <span className="brand-name">LemmaScan</span>
          <span className={`pill pill-${netTone}`}>{net}</span>
        </div>

        <form className="host-form" onSubmit={handleHostSubmit}>
          <label className="host-label" htmlFor="api-host-input">
            {t('apiLabel')}
          </label>
          <input
            id="api-host-input"
            className="input input-mono host-input"
            value={hostInput}
            onChange={(e) => setHostInput(e.target.value)}
            placeholder={t('apiPlaceholder')}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            {t('connect')}
          </button>
          {API_PRESETS.map((p) => (
            <button
              key={p.url}
              type="button"
              className={`btn btn-sm ${apiHost === p.url ? 'btn-active' : 'btn-ghost'}`}
              onClick={() => {
                setHostInput(p.url);
                onChangeApiHost(p.url);
              }}
            >
              {presetLabel(p.kind)}
            </button>
          ))}
        </form>

        <div className="conn-meta">
          {status ? (
            <>
              <span className="mono">#{status.synced_height}</span>
              {Number(status.lag_blocks) > 0 && (
                <span className="pill pill-warn">
                  {t('lag')} {status.lag_blocks}
                </span>
              )}
              {rttMs !== null && <span className="muted mono">{rttMs}ms</span>}
            </>
          ) : (
            <span className="pill pill-err">
              {connError ? t('disconnected') : t('connecting')}
            </span>
          )}
          <button
            type="button"
            className={`btn btn-sm ${autoRefresh ? 'btn-active' : 'btn-ghost'}`}
            onClick={onToggleAutoRefresh}
            title={t('autoRefreshTitle')}
          >
            {autoRefresh ? t('live') : t('paused')}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={toggleLang}
            title={t('switchLangTitle')}
          >
            {lang === 'zh' ? 'EN' : '中文'}
          </button>
        </div>
      </div>

      <div className="topbar-row topbar-nav">
        <nav className="nav-tabs">
          {navItems.map((item) => {
            const active =
              item.path === '/'
                ? currentRoute === '/'
                : currentRoute.startsWith(item.path);
            return (
              <button
                key={item.path}
                type="button"
                className={`nav-tab ${active ? 'active' : ''}`}
                onClick={() => onNavigate(item.path)}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <form className="search-form" onSubmit={handleSearch}>
          <input
            className="input search-input"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t('searchPlaceholder')}
          />
          <button type="submit" className="btn btn-sm">
            {t('searchBtn')}
          </button>
        </form>
      </div>
    </header>
  );
}

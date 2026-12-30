import { useState, type FormEvent } from 'react';
import { API_PRESETS } from '../api';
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
  const [hostInput, setHostInput] = useState(apiHost);
  const [searchInput, setSearchInput] = useState('');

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

  const net = (status?.network ?? 'offline').toUpperCase();
  const netTone =
    status && status.upstream_reachable && !status.chain_halted
      ? net === 'MAINNET'
        ? 'ok'
        : 'info'
      : 'err';

  const navItems = [
    { path: '/', label: 'Overview' },
    { path: '/blocks', label: 'Blocks' },
    { path: '/goals', label: 'Goals' },
    { path: '/stubs', label: 'Proofs & Stubs' },
    { path: '/txs', label: 'Txs' },
    { path: '/roster', label: 'Validators / DA' },
    ...(status?.faucet_enabled ? [{ path: '/faucet', label: 'Devnet Faucet' }] : []),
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
            Explorer API
          </label>
          <input
            id="api-host-input"
            className="input input-mono host-input"
            value={hostInput}
            onChange={(e) => setHostInput(e.target.value)}
            placeholder="https://api.devnet.lemmascan.org or http://127.0.0.1:8080"
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Connect
          </button>
          {API_PRESETS.map((p) => (
            <button
              key={p.url}
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                setHostInput(p.url);
                onChangeApiHost(p.url);
              }}
            >
              {p.label}
            </button>
          ))}
        </form>

        <div className="conn-meta">
          {status ? (
            <>
              <span className="mono">#{status.synced_height}</span>
              {Number(status.lag_blocks) > 0 && (
                <span className="pill pill-warn">lag {status.lag_blocks}</span>
              )}
              {rttMs !== null && <span className="muted mono">{rttMs}ms</span>}
            </>
          ) : (
            <span className="pill pill-err">{connError ? 'Disconnected' : 'Connecting…'}</span>
          )}
          <button
            type="button"
            className={`btn btn-sm ${autoRefresh ? 'btn-active' : 'btn-ghost'}`}
            onClick={onToggleAutoRefresh}
            title="Auto-refresh every 5 seconds"
          >
            {autoRefresh ? 'Live ●' : 'Paused'}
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
            placeholder="Search height, tx CID, goal ID, Lean module, wallet…"
          />
          <button type="submit" className="btn btn-sm">
            Search
          </button>
        </form>
      </div>
    </header>
  );
}

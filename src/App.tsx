import { useCallback, useEffect, useState } from 'react';
import { explorerApi, loadInitialApiHost, saveApiHost } from './api';
import { TopBar } from './components/TopBar';
import { BlockDetailPage, BlocksListPage } from './pages/BlocksPage';
import { GoalDetailPage, GoalsListPage } from './pages/GoalsPage';
import { OverviewPage } from './pages/OverviewPage';
import { StubDetailPage, StubsListPage } from './pages/StubsPage';
import {
  AccountPage,
  FaucetPage,
  RosterPage,
  SearchPage,
  TxDetailPage,
  TxsListPage,
} from './pages/TxsRosterAccountPages';
import type { StatusResponse } from './types';

function readHashRoute(): string {
  const raw = window.location.hash.replace(/^#/, '');
  return raw.startsWith('/') ? raw : '/';
}

export function App() {
  const [apiHost, setApiHost] = useState<string>(() => loadInitialApiHost());
  const [route, setRoute] = useState<string>(() => readHashRoute());
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [rttMs, setRttMs] = useState<number | null>(null);
  const [connError, setConnError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [refreshTick, setRefreshTick] = useState<number>(0);

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    window.location.hash = `#${normalized}`;
    setRoute(normalized);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(readHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const handleChangeApiHost = useCallback((next: string) => {
    const saved = saveApiHost(next);
    setApiHost(saved);
    setStatus(null);
    setConnError(null);
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const poll = () => {
      explorerApi
        .getStatus(apiHost)
        .then(({ data, rttMs: ms }) => {
          if (cancelled) return;
          setStatus(data);
          setRttMs(ms);
          setConnError(null);
        })
        .catch((e: unknown) => {
          if (cancelled) return;
          setStatus(null);
          setConnError(e instanceof Error ? e.message : String(e));
        });
    };
    poll();
    if (!autoRefresh) return () => { cancelled = true; };
    const id = window.setInterval(() => {
      poll();
      setRefreshTick((t) => t + 1);
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [apiHost, autoRefresh]);

  const [pathname, queryStr = ''] = route.split('?');
  const searchParams = new URLSearchParams(queryStr);

  const renderPage = () => {
    if (pathname === '/' || pathname === '') {
      return (
        <OverviewPage
          apiHost={apiHost}
          status={status}
          refreshTick={refreshTick}
          onNavigate={navigate}
        />
      );
    }
    if (pathname === '/blocks') {
      return <BlocksListPage apiHost={apiHost} refreshTick={refreshTick} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/blocks/')) {
      const h = decodeURIComponent(pathname.slice('/blocks/'.length));
      return <BlockDetailPage apiHost={apiHost} height={h} onNavigate={navigate} />;
    }
    if (pathname === '/goals') {
      return <GoalsListPage apiHost={apiHost} refreshTick={refreshTick} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/goals/')) {
      const gid = decodeURIComponent(pathname.slice('/goals/'.length));
      return <GoalDetailPage apiHost={apiHost} goalId={gid} onNavigate={navigate} />;
    }
    if (pathname === '/stubs') {
      return <StubsListPage apiHost={apiHost} refreshTick={refreshTick} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/stubs/')) {
      const key = decodeURIComponent(pathname.slice('/stubs/'.length));
      return <StubDetailPage apiHost={apiHost} stubKey={key} onNavigate={navigate} />;
    }
    if (pathname === '/txs') {
      return <TxsListPage apiHost={apiHost} refreshTick={refreshTick} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/tx/')) {
      const cid = decodeURIComponent(pathname.slice('/tx/'.length));
      return <TxDetailPage apiHost={apiHost} txCid={cid} onNavigate={navigate} />;
    }
    if (pathname === '/roster') {
      return <RosterPage apiHost={apiHost} refreshTick={refreshTick} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/account/')) {
      const w = decodeURIComponent(pathname.slice('/account/'.length));
      return <AccountPage apiHost={apiHost} wallet={w} onNavigate={navigate} />;
    }
    if (pathname === '/faucet') {
      return <FaucetPage apiHost={apiHost} onNavigate={navigate} />;
    }
    if (pathname === '/search') {
      const q = searchParams.get('q') ?? '';
      return <SearchPage apiHost={apiHost} query={q} onNavigate={navigate} />;
    }
    return (
      <div className="page">
        <div className="panel">
          <h2>Not Found</h2>
          <p className="muted">Unknown route: <code className="mono">{pathname}</code></p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>
            Back to Overview
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="app-shell">
      <TopBar
        apiHost={apiHost}
        onChangeApiHost={handleChangeApiHost}
        status={status}
        rttMs={rttMs}
        connError={connError}
        autoRefresh={autoRefresh}
        onToggleAutoRefresh={() => setAutoRefresh((v) => !v)}
        currentRoute={pathname}
        onNavigate={navigate}
      />

      <main className="main-container">
        {connError && (
          <div className="alert alert-err">
            Cannot reach Explorer API at <code className="mono">{apiHost}</code>: {connError}. Enter a
            running <code className="mono">lemmascan-sidecar</code> host above (or pass{' '}
            <code className="mono">?api=https://...</code>).
          </div>
        )}
        {renderPage()}
      </main>

      <footer className="footer">
        <span>LemmaScan · Decoupled Static Explorer for Lemmarium (Lean 4 Formal Proof Network)</span>
        <span className="mono muted">
          API: {apiHost} {status?.genesis_hash ? `· genesis ${status.genesis_hash.slice(0, 12)}…` : ''}
        </span>
      </footer>
    </div>
  );
}

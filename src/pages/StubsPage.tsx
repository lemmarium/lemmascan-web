import { useEffect, useState } from 'react';
import { explorerApi, shortHash, STANDARD_LEAN_AXIOMS } from '../api';
import { LeanCode } from '../components/LeanCode';
import type { SourceResponse, StubDetailResponse, StubRow } from '../types';

export function StubsListPage({
  apiHost,
  refreshTick,
  onNavigate,
}: {
  apiHost: string;
  refreshTick: number;
  onNavigate: (path: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState('active');
  const [q, setQ] = useState('');
  const [stubs, setStubs] = useState<StubRow[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .listStubs(apiHost, { status: statusFilter, q, limit: 50 })
      .then((res) => {
        if (!cancelled) {
          setStubs(res.data.stubs);
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, statusFilter, q, refreshTick]);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>Verified Proof Library (Active Stubs)</h2>
          <div className="row-actions">
            <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="active">Active (Confirmed / Healed)</option>
              <option value="tainted">Tainted</option>
              <option value="revoked">Revoked</option>
              <option value="all">All</option>
            </select>
            <input
              className="input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search module, theorem, tx CID…"
            />
          </div>
        </div>
        {err && <div className="alert alert-err">{err}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Module / Orig CID</th>
                <th>Status</th>
                <th>Foundation</th>
                <th>CU</th>
                <th>Sender</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {stubs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted">No stubs indexed yet.</td>
                </tr>
              ) : (
                stubs.map((s) => (
                  <tr
                    key={s.orig_tx_cid}
                    className="row-click"
                    onClick={() => onNavigate(`/stubs/${encodeURIComponent(s.orig_tx_cid)}`)}
                  >
                    <td>
                      <div className="mono accent">{s.module_name || shortHash(s.orig_tx_cid, 12, 8)}</div>
                      {s.module_name && <div className="mono muted small">{shortHash(s.orig_tx_cid, 12, 8)}</div>}
                    </td>
                    <td>
                      <span className={`pill pill-${s.status === 1 || s.status === 4 ? 'ok' : s.status === 2 ? 'warn' : 'err'}`}>
                        {s.status_name}
                      </span>
                    </td>
                    <td className="mono muted">{s.foundation}</td>
                    <td className="mono">{s.cu_declared}</td>
                    <td className="mono">{shortHash(s.sender, 8, 6)}</td>
                    <td className="mono muted">#{s.updated_height}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function StubDetailPage({
  apiHost,
  stubKey,
  onNavigate,
}: {
  apiHost: string;
  stubKey: string;
  onNavigate: (path: string) => void;
}) {
  const [data, setData] = useState<StubDetailResponse | null>(null);
  const [source, setSource] = useState<SourceResponse | null>(null);
  const [loadingSrc, setLoadingSrc] = useState(false);
  const [srcErr, setSrcErr] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSource(null);
    setSrcErr(null);
    explorerApi
      .getStub(apiHost, stubKey)
      .then((res) => {
        if (!cancelled) {
          setData(res.data);
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, stubKey]);

  const handleLoadSource = async (txCid: string) => {
    setLoadingSrc(true);
    setSrcErr(null);
    try {
      const res = await explorerApi.getSource(apiHost, txCid, 0);
      setSource(res.data);
    } catch (e: unknown) {
      setSrcErr(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingSrc(false);
    }
  };

  if (err) return <div className="page"><div className="alert alert-err">{err}</div></div>;
  if (!data) return <div className="page"><div className="muted">Loading stub {stubKey}…</div></div>;

  const s = data.indexed;
  const liveLean =
    typeof data.live?.stub_lean_utf8_opt === 'string' ? data.live.stub_lean_utf8_opt : null;
  const stubLean = s?.stub_lean_utf8 || liveLean;
  const activeCid =
    s?.active_tx_cid ||
    (typeof data.live?.tx_cid_opt === 'string' ? data.live.tx_cid_opt : stubKey);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>Stub: <span className="mono">{s?.module_name || shortHash(data.key, 12, 8)}</span></h2>
          {s && (
            <span className={`pill pill-${s.status === 1 || s.status === 4 ? 'ok' : 'warn'}`}>
              {s.status_name}
            </span>
          )}
        </div>

        {s && (
          <dl className="kv-grid">
            <dt>Original Tx CID</dt>
            <dd>
              <button type="button" className="link-btn mono break-all" onClick={() => onNavigate(`/tx/${s.orig_tx_cid}`)}>
                {s.orig_tx_cid}
              </button>
            </dd>
            <dt>Active Proof CID</dt>
            <dd>
              <button type="button" className="link-btn mono break-all" onClick={() => onNavigate(`/tx/${s.active_tx_cid}`)}>
                {s.active_tx_cid}
              </button>
            </dd>
            <dt>Author Wallet</dt>
            <dd>
              <button type="button" className="link-btn mono break-all" onClick={() => onNavigate(`/account/${s.sender}`)}>
                {s.sender}
              </button>
            </dd>
            <dt>Foundation / CU</dt>
            <dd className="mono">{s.foundation} · {s.cu_declared} CU declared</dd>
            <dt>Transitive Axioms</dt>
            <dd className="pill-row">
              {s.transitive_axioms.length === 0 ? (
                <span className="pill pill-ok">No extra axioms recorded</span>
              ) : (
                s.transitive_axioms.map((ax) => (
                  <span
                    key={ax}
                    className={`pill ${STANDARD_LEAN_AXIOMS.has(ax) ? 'pill-ok' : 'pill-warn'} mono`}
                  >
                    {ax}
                  </span>
                ))
              )}
            </dd>
          </dl>
        )}

        {stubLean && (
          <LeanCode code={stubLean} title="On-Chain Verified Interface (Stub.lean)" meta={s?.foundation} />
        )}

        <div className="source-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={loadingSrc}
            onClick={() => handleLoadSource(activeCid)}
          >
            {loadingSrc ? 'Fetching from Archive DA…' : 'Load Full Lean Proof Source (Archive DA)'}
          </button>
          <span className="muted small">
            Served via Sidecar immutable LRU cache (verified against chunk_root)
          </span>
        </div>

        {srcErr && <div className="alert alert-err">{srcErr}</div>}

        {source && (
          source.evicted ? (
            <div className="alert alert-warn">
              Source blob is marked evicted on this upstream node (raw_bytes={source.raw_bytes}, chunk_root={source.chunk_root}).
            </div>
          ) : source.source_utf8 ? (
            <LeanCode
              code={source.source_utf8}
              title={`Full Proof Source (blob #${source.blob_index})`}
              meta={`${source.raw_bytes.toLocaleString()} B · ${source.cache_hit ? 'LRU CACHE HIT' : 'ARCHIVE DA FETCH'} · sha256=${shortHash(source.sha256, 12, 8)}`}
            />
          ) : null
        )}
      </div>
    </div>
  );
}

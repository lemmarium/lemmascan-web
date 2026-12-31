import { useEffect, useState, type FormEvent } from 'react';
import { explorerApi, formatQed, shortHash, verdictInfo } from '../api';
import { LeanCode } from '../components/LeanCode';
import type {
  AccountResponse,
  FaucetResponse,
  NetworkPeer,
  RosterNode,
  SearchResponse,
  SourceResponse,
  TxDetailResponse,
  TxRow,
} from '../types';

function formatUnixMs(msStr?: string | null): string {
  if (!msStr) return '—';
  const n = Number(msStr);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return new Date(n).toLocaleString();
}

function roleBadge(role: string): { label: string; tone: string } {
  switch (role) {
    case 'archive':
      return { label: 'ARCHIVE DA', tone: 'ok' };
    case 'validator':
      return { label: 'HOT VALIDATOR', tone: 'info' };
    default:
      return { label: 'OBSERVER', tone: 'neutral' };
  }
}

export function TxsListPage({
  apiHost,
  refreshTick,
  onNavigate,
}: {
  apiHost: string;
  refreshTick: number;
  onNavigate: (path: string) => void;
}) {
  const [txs, setTxs] = useState<TxRow[]>([]);
  const [kind, setKind] = useState<string>('');
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .listTxs(apiHost, { limit: 40, kind: kind ? Number(kind) : undefined })
      .then((res) => {
        if (!cancelled) {
          setTxs(res.data.txs);
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, kind, refreshTick]);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>Transactions</h2>
          <select className="select" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">All Kinds</option>
            <option value="1">0x01 ProofSubmit</option>
            <option value="2">0x02 ProofChallenge</option>
            <option value="3">0x03 ProofPatch</option>
            <option value="16">0x10 QedTransfer</option>
            <option value="32">0x20 GoalCreate</option>
            <option value="33">0x21 GoalSponsor</option>
            <option value="34">0x22 GoalDecompose</option>
            <option value="35">0x23 GoalCommit</option>
            <option value="48">0x30 NodeBond</option>
            <option value="240">0xF0 DevnetAirdrop</option>
          </select>
        </div>
        {err && <div className="alert alert-err">{err}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tx CID</th>
                <th>Block</th>
                <th>Kind</th>
                <th>Sender</th>
                <th>Verdict</th>
                <th>CU</th>
                <th>Module / Goal</th>
              </tr>
            </thead>
            <tbody>
              {txs.map((t) => {
                const v = verdictInfo(t.verdict_kind);
                return (
                  <tr key={t.tx_cid} className="row-click" onClick={() => onNavigate(`/tx/${t.tx_cid}`)}>
                    <td className="mono accent">{shortHash(t.tx_cid, 10, 6)}</td>
                    <td className="mono">#{t.block_height}</td>
                    <td className="mono">{t.tx_kind_name}</td>
                    <td className="mono">{shortHash(t.sender, 8, 6)}</td>
                    <td><span className={`pill pill-${v.tone}`}>{v.label}</span></td>
                    <td className="mono">{t.billed_cu ?? '—'}</td>
                    <td className="mono">{t.module_name || t.goal_id || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TxDetailPage({
  apiHost,
  txCid,
  onNavigate,
}: {
  apiHost: string;
  txCid: string;
  onNavigate: (path: string) => void;
}) {
  const [data, setData] = useState<TxDetailResponse | null>(null);
  const [source, setSource] = useState<SourceResponse | null>(null);
  const [srcErr, setSrcErr] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSource(null);
    setSrcErr(null);
    explorerApi
      .getTx(apiHost, txCid)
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
  }, [apiHost, txCid]);

  if (err) return <div className="page"><div className="alert alert-err">{err}</div></div>;
  if (!data) return <div className="page"><div className="muted">Loading tx {txCid}…</div></div>;

  const idx = data.indexed;
  const v = verdictInfo(idx?.verdict_kind ?? null);
  const stderr = typeof data.live?.stderr_preview === 'string' ? data.live.stderr_preview : null;

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>Transaction</h2>
          <span className={`pill pill-${v.tone}`}>{v.label}</span>
        </div>
        <dl className="kv-grid">
          <dt>Tx CID</dt>
          <dd className="mono break-all">{data.tx_cid}</dd>
          {idx && (
            <>
              <dt>Block</dt>
              <dd>
                <button type="button" className="link-btn mono" onClick={() => onNavigate(`/blocks/${idx.block_height}`)}>
                  #{idx.block_height} (index {idx.tx_index})
                </button>
              </dd>
              <dt>Kind</dt>
              <dd className="mono">{idx.tx_kind_name} (0x{idx.tx_kind.toString(16).padStart(2, '0')})</dd>
              <dt>Sender</dt>
              <dd>
                <button type="button" className="link-btn mono break-all" onClick={() => onNavigate(`/account/${idx.sender}`)}>
                  {idx.sender}
                </button>
              </dd>
              {idx.billed_cu !== null && (
                <>
                  <dt>Billed Compute</dt>
                  <dd className="mono">{idx.billed_cu} CU</dd>
                </>
              )}
              {idx.module_name && (
                <>
                  <dt>Module / Stub</dt>
                  <dd>
                    <button type="button" className="link-btn mono" onClick={() => onNavigate(`/stubs/${data.tx_cid}`)}>
                      {idx.module_name} →
                    </button>
                  </dd>
                </>
              )}
              {idx.goal_id && (
                <>
                  <dt>Goal</dt>
                  <dd>
                    <button
                      type="button"
                      className="link-btn mono"
                      onClick={() => onNavigate(`/goals/${encodeURIComponent(idx.goal_id!)}`)}
                    >
                      {idx.goal_id} →
                    </button>
                  </dd>
                </>
              )}
            </>
          )}
        </dl>

        {stderr && (
          <div className="alert alert-warn">
            <strong>Lean Diagnostic Preview:</strong>
            <pre className="mono small">{stderr}</pre>
          </div>
        )}

        <div className="source-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setSrcErr(null);
              explorerApi
                .getSource(apiHost, data.tx_cid, 0)
                .then((r) => setSource(r.data))
                .catch((e: unknown) => setSrcErr(e instanceof Error ? e.message : String(e)));
            }}
          >
            Fetch Attached Lean Source (blob #0)
          </button>
        </div>

        {srcErr && <div className="alert alert-warn">{srcErr}</div>}
        {source?.source_utf8 && (
          <LeanCode
            code={source.source_utf8}
            title="Attached Source Blob #0"
            meta={`${source.raw_bytes} B · ${source.cache_hit ? 'LRU HIT' : 'ARCHIVE FETCH'}`}
          />
        )}

        <details className="raw-json">
          <summary>Raw Indexed & Live Payload JSON</summary>
          <pre className="mono small">{JSON.stringify(data, null, 2)}</pre>
        </details>
      </div>
    </div>
  );
}

export function RosterPage({
  apiHost,
  refreshTick,
  onNavigate,
}: {
  apiHost: string;
  refreshTick: number;
  onNavigate: (path: string) => void;
}) {
  const [archiveOnly, setArchiveOnly] = useState(false);
  const [nodes, setNodes] = useState<RosterNode[]>([]);
  const [peers, setPeers] = useState<NetworkPeer[]>([]);
  const [versionCounts, setVersionCounts] = useState<Record<string, number>>({});
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      explorerApi.listRoster(apiHost, archiveOnly),
      explorerApi.listPeers(apiHost, false).catch(() => null),
    ])
      .then(([rosterRes, peersRes]) => {
        if (!cancelled) {
          setNodes(rosterRes.data.roster);
          if (peersRes) {
            setPeers(peersRes.data.peers);
            setVersionCounts(peersRes.data.version_counts ?? {});
          }
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, archiveOnly, refreshTick]);

  const versionEntries = Object.entries(versionCounts).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>On-Chain Validators & Archive DA Nodes ({nodes.length})</h2>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={archiveOnly}
              onChange={(e) => setArchiveOnly(e.target.checked)}
            />
            Archive DA nodes only
          </label>
        </div>
        {err && <div className="alert alert-err">{err}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Node ID</th>
                <th>Role</th>
                <th>Status</th>
                <th>Version</th>
                <th>Last Seen</th>
                <th>Sealed Sectors (32 MiB)</th>
                <th>Lease Until</th>
                <th>Kernel Stack</th>
                <th>Reward Wallet</th>
              </tr>
            </thead>
            <tbody>
              {nodes.map((n) => (
                <tr key={n.node_id}>
                  <td className="mono" title={n.node_id}>
                    {shortHash(n.node_id, 10, 6)}
                  </td>
                  <td>
                    <span className={`pill pill-${n.is_archive ? 'ok' : 'info'}`}>
                      {n.is_archive ? 'ARCHIVE DA' : 'HOT VALIDATOR'}
                    </span>
                    {n.leave_deferred && <span className="pill pill-warn ml-xs">LEAVE DEFERRED</span>}
                  </td>
                  <td>
                    {n.connected ? (
                      <span className="pill pill-ok">ONLINE</span>
                    ) : n.last_seen_unix_ms && n.last_seen_unix_ms !== '0' ? (
                      <span className="pill pill-neutral">DIR SEEN</span>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td className="mono">
                    {n.software_version ? (
                      <span className="pill pill-info">v{n.software_version}</span>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td className="mono muted">{formatUnixMs(n.last_seen_unix_ms)}</td>
                  <td className="mono">{n.sealed_sectors}</td>
                  <td className="mono">#{n.lease_until_block}</td>
                  <td className="mono muted">{n.kernel_stack}</td>
                  <td>
                    <button
                      type="button"
                      className="link-btn mono"
                      onClick={() => onNavigate(`/account/${n.reward_wallet}`)}
                    >
                      {shortHash(n.reward_wallet, 8, 6)}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Observed Network Peers ({peers.length})</h2>
          {versionEntries.length > 0 && (
            <div>
              {versionEntries.map(([ver, cnt]) => (
                <span key={ver} className="pill pill-info ml-xs mono">
                  v{ver}: {cnt}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Node ID</th>
                <th>Role</th>
                <th>Status</th>
                <th>Signed Version</th>
                <th>Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {peers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted">
                    No peer directory telemetry reported by upstream node yet.
                  </td>
                </tr>
              ) : (
                peers.map((p) => {
                  const badge = roleBadge(p.role);
                  return (
                    <tr key={p.node_id}>
                      <td className="mono" title={p.node_id}>
                        {shortHash(p.node_id, 10, 6)}
                      </td>
                      <td>
                        <span className={`pill pill-${badge.tone}`}>{badge.label}</span>
                      </td>
                      <td>
                        <span className={`pill pill-${p.connected ? 'ok' : 'neutral'}`}>
                          {p.connected ? 'CONNECTED' : 'SEEN'}
                        </span>
                      </td>
                      <td className="mono">
                        {p.software_version ? `v${p.software_version}` : '—'}
                      </td>
                      <td className="mono muted">{formatUnixMs(p.last_seen_unix_ms)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AccountPage({
  apiHost,
  wallet,
  onNavigate,
}: {
  apiHost: string;
  wallet: string;
  onNavigate: (path: string) => void;
}) {
  const [data, setData] = useState<AccountResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .getAccount(apiHost, wallet)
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
  }, [apiHost, wallet]);

  if (err) return <div className="page"><div className="alert alert-err">{err}</div></div>;
  if (!data) return <div className="page"><div className="muted">Loading account {wallet}…</div></div>;

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>Account</h2>
          <span className="pill pill-ok mono">{formatQed(data.account.balance_lemma)}</span>
        </div>
        <dl className="kv-grid">
          <dt>Wallet ID</dt>
          <dd className="mono break-all">{data.wallet}</dd>
          <dt>Balance</dt>
          <dd className="mono strong">{formatQed(data.account.balance_lemma)} ({data.account.balance_lemma ?? '0'} lemma)</dd>
          <dt>Base Seq / Window W</dt>
          <dd className="mono">seq {data.account.base_seq ?? '0'} · concurrency W={data.account.recommended_window_w ?? 1}</dd>
          <dt>On-Chain PubKey Cached</dt>
          <dd className="mono">{data.account.pubkey_cached ? 'yes (omits ML-DSA pubkey in headers)' : 'no (first tx includes pubkey)'}</dd>
        </dl>
      </div>

      <div className="panel">
        <div className="panel-head"><h2>Recent Transactions ({data.recent_txs.length})</h2></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Tx CID</th><th>Block</th><th>Kind</th><th>Verdict</th></tr>
            </thead>
            <tbody>
              {data.recent_txs.map((t) => {
                const v = verdictInfo(t.verdict_kind);
                return (
                  <tr key={t.tx_cid} className="row-click" onClick={() => onNavigate(`/tx/${t.tx_cid}`)}>
                    <td className="mono accent">{shortHash(t.tx_cid, 12, 8)}</td>
                    <td className="mono">#{t.block_height}</td>
                    <td className="mono">{t.tx_kind_name}</td>
                    <td><span className={`pill pill-${v.tone}`}>{v.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function FaucetPage({
  apiHost,
  onNavigate,
}: {
  apiHost: string;
  onNavigate: (path: string) => void;
}) {
  const [walletId, setWalletId] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<FaucetResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setResult(null);
    try {
      const res = await explorerApi.requestFaucet(apiHost, walletId.trim());
      setResult(res.data);
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : String(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="panel narrow-panel">
        <div className="panel-head">
          <h2>Devnet Faucet (0xF0 Airdrop)</h2>
          <span className="pill pill-info">DEVNET ONLY</span>
        </div>
        <p className="muted">
          Paste any 64-character hex Lemmarium wallet ID (ML-DSA-44 or Ed25519) to request Devnet test QED.
          Rate-limited per IP and per wallet.
        </p>
        <form onSubmit={handleSubmit} className="faucet-form">
          <input
            className="input input-mono"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            placeholder="64-hex wallet_id (e.g. from lemmarium-cli wallet show)"
            required
          />
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Submitting 0xF0 Airdrop…' : 'Request Devnet QED'}
          </button>
        </form>
        {err && <div className="alert alert-err">{err}</div>}
        {result && (
          <div className="alert alert-ok">
            <div><strong>Airdrop Submitted!</strong></div>
            <div className="mono small break-all">
              Tx:{' '}
              <button type="button" className="link-btn mono" onClick={() => onNavigate(`/tx/${result.tx_cid}`)}>
                {result.tx_cid}
              </button>
            </div>
            <div className="mono small break-all">
              Recipient:{' '}
              <button type="button" className="link-btn mono" onClick={() => onNavigate(`/account/${result.recipient}`)}>
                {result.recipient}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function SearchPage({
  apiHost,
  query,
  onNavigate,
}: {
  apiHost: string;
  query: string;
  onNavigate: (path: string) => void;
}) {
  const [res, setRes] = useState<SearchResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .search(apiHost, query)
      .then((r) => {
        if (!cancelled) {
          setRes(r.data);
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, query]);

  if (err) return <div className="page"><div className="alert alert-err">{err}</div></div>;
  if (!res) return <div className="page"><div className="muted">Searching “{query}”…</div></div>;

  const isHex64 = /^[0-9a-fA-F]{64}$/.test(query.trim());

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>Search Results for “{res.query}”</h2>
          {isHex64 && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onNavigate(`/account/${query.trim().toLowerCase()}`)}
            >
              Inspect as Wallet Account →
            </button>
          )}
        </div>

        <h3>Goals ({res.goals.length})</h3>
        {res.goals.length === 0 ? (
          <p className="muted">No matching goals.</p>
        ) : (
          <ul className="hit-list">
            {res.goals.map((g) => (
              <li key={g.goal_id}>
                <button type="button" className="link-btn mono" onClick={() => onNavigate(`/goals/${encodeURIComponent(g.goal_id)}`)}>
                  {g.goal_id}
                </button>{' '}
                <span className="pill pill-info">{g.status_name}</span>{' '}
                <span className="mono muted">{formatQed(g.escrow_lemma)}</span>
              </li>
            ))}
          </ul>
        )}

        <h3>Stubs & Proofs ({res.stubs.length})</h3>
        {res.stubs.length === 0 ? (
          <p className="muted">No matching stubs.</p>
        ) : (
          <ul className="hit-list">
            {res.stubs.map((s) => (
              <li key={s.orig_tx_cid}>
                <button type="button" className="link-btn mono" onClick={() => onNavigate(`/stubs/${s.orig_tx_cid}`)}>
                  {s.module_name || s.orig_tx_cid}
                </button>{' '}
                <span className="pill pill-ok">{s.status_name}</span>
              </li>
            ))}
          </ul>
        )}

        <h3>Transactions ({res.txs.length})</h3>
        {res.txs.length === 0 ? (
          <p className="muted">No matching transactions.</p>
        ) : (
          <ul className="hit-list">
            {res.txs.map((t) => (
              <li key={t.tx_cid}>
                <button type="button" className="link-btn mono" onClick={() => onNavigate(`/tx/${t.tx_cid}`)}>
                  {t.tx_cid}
                </button>{' '}
                <span className="mono muted">#{t.block_height} · {t.tx_kind_name}</span>
              </li>
            ))}
          </ul>
        )}

        <h3>Blocks ({res.blocks.length})</h3>
        {res.blocks.length === 0 ? (
          <p className="muted">No matching blocks.</p>
        ) : (
          <ul className="hit-list">
            {res.blocks.map((b) => (
              <li key={b.height}>
                <button type="button" className="link-btn mono" onClick={() => onNavigate(`/blocks/${b.height}`)}>
                  Block #{b.height}
                </button>{' '}
                <span className="mono muted">{shortHash(b.header_hash, 12, 8)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

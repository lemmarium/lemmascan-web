import { useEffect, useState, type FormEvent } from 'react';
import { explorerApi, formatQed, shortHash, verdictInfo } from '../api';
import { LeanCode } from '../components/LeanCode';
import { PagerBar } from '../components/PagerBar';
import { useI18n } from '../i18n';
import type {
  AccountResponse,
  FaucetResponse,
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

const TXS_PAGE_SIZE = 25;

export function TxsListPage({
  apiHost,
  refreshTick,
  onNavigate,
}: {
  apiHost: string;
  refreshTick: number;
  onNavigate: (path: string) => void;
}) {
  const { t } = useI18n();
  const [txs, setTxs] = useState<TxRow[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [kind, setKind] = useState<string>('');
  const [page, setPage] = useState(0);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setPage(0);
  }, [apiHost, kind]);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .listTxs(apiHost, {
        limit: TXS_PAGE_SIZE + 1,
        offset: page * TXS_PAGE_SIZE,
        kind: kind ? Number(kind) : undefined,
      })
      .then((res) => {
        if (!cancelled) {
          const rows = res.data.txs;
          setHasNext(rows.length > TXS_PAGE_SIZE);
          setTxs(rows.slice(0, TXS_PAGE_SIZE));
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, kind, page, refreshTick]);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>{t('txsHeading')}</h2>
          <select className="select" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">{t('allKinds')}</option>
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
                <th>{t('colTxCid')}</th>
                <th>{t('colBlock')}</th>
                <th>{t('colKind')}</th>
                <th>{t('colSender')}</th>
                <th>{t('colVerdict')}</th>
                <th>{t('colCu')}</th>
                <th>{t('colModuleGoal')}</th>
              </tr>
            </thead>
            <tbody>
              {txs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted">{t('noTxsYet')}</td>
                </tr>
              ) : (
                txs.map((tx) => {
                  const v = verdictInfo(tx.verdict_kind);
                  return (
                    <tr key={tx.tx_cid} className="row-click" onClick={() => onNavigate(`/tx/${tx.tx_cid}`)}>
                      <td className="mono accent">{shortHash(tx.tx_cid, 10, 6)}</td>
                      <td className="mono">#{tx.block_height}</td>
                      <td className="mono">{tx.tx_kind_name}</td>
                      <td className="mono">{shortHash(tx.sender, 8, 6)}</td>
                      <td><span className={`pill pill-${v.tone}`}>{v.label}</span></td>
                      <td className="mono">{tx.billed_cu ?? '—'}</td>
                      <td className="mono">{tx.module_name || tx.goal_id || '—'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <PagerBar
          page={page}
          pageSize={TXS_PAGE_SIZE}
          itemCount={txs.length}
          hasNext={hasNext}
          onFirst={() => setPage(0)}
          onPrev={() => setPage((p) => Math.max(0, p - 1))}
          onNext={() => setPage((p) => p + 1)}
        />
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
  const { t } = useI18n();
  const [data, setData] = useState<TxDetailResponse | null>(null);
  const [source, setSource] = useState<SourceResponse | null>(null);
  const [srcErr, setSrcErr] = useState<string | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setSource(null);
    setSrcErr(null);
    setShowRawJson(false);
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
  if (!data) return <div className="page"><div className="muted">{t('loadingTx')} {txCid}…</div></div>;

  const idx = data.indexed;
  const v = verdictInfo(idx?.verdict_kind ?? null);
  const stderr = typeof data.live?.stderr_preview === 'string' ? data.live.stderr_preview : null;

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>{t('transactionTitle')}</h2>
          <span className={`pill pill-${v.tone}`}>{v.label}</span>
        </div>
        <dl className="kv-grid">
          <dt>{t('colTxCid')}</dt>
          <dd className="mono break-all">{data.tx_cid}</dd>
          {idx && (
            <>
              <dt>{t('colBlock')}</dt>
              <dd>
                <button type="button" className="link-btn mono" onClick={() => onNavigate(`/blocks/${idx.block_height}`)}>
                  #{idx.block_height} ({t('indexLabel')} {idx.tx_index})
                </button>
              </dd>
              <dt>{t('colKind')}</dt>
              <dd className="mono">{idx.tx_kind_name} (0x{idx.tx_kind.toString(16).padStart(2, '0')})</dd>
              <dt>{t('colSender')}</dt>
              <dd>
                <button type="button" className="link-btn mono break-all" onClick={() => onNavigate(`/account/${idx.sender}`)}>
                  {idx.sender}
                </button>
              </dd>
              {idx.billed_cu !== null && (
                <>
                  <dt>{t('billedCompute')}</dt>
                  <dd className="mono">{idx.billed_cu} CU</dd>
                </>
              )}
              {idx.module_name && (
                <>
                  <dt>{t('moduleStub')}</dt>
                  <dd>
                    <button type="button" className="link-btn mono" onClick={() => onNavigate(`/stubs/${data.tx_cid}`)}>
                      {idx.module_name} →
                    </button>
                  </dd>
                </>
              )}
              {idx.goal_id && (
                <>
                  <dt>{t('goalLabel')}</dt>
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
            <strong>{t('leanDiagPreview')}</strong>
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
            {t('fetchAttachedSource')}
          </button>
        </div>

        {srcErr && <div className="alert alert-warn">{srcErr}</div>}
        {source?.source_utf8 && (
          <LeanCode
            code={source.source_utf8}
            title={t('attachedSourceTitle')}
            meta={`${source.raw_bytes} B · ${source.cache_hit ? t('lruHitShort') : t('archiveFetchShort')}`}
          />
        )}

        <details
          className="raw-json"
          open={showRawJson}
          onToggle={(e) => setShowRawJson(e.currentTarget.open)}
        >
          <summary>{t('rawJsonSummary')}</summary>
          {showRawJson && <pre className="mono small">{JSON.stringify(data, null, 2)}</pre>}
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
  const { t } = useI18n();
  const [archiveOnly, setArchiveOnly] = useState(false);
  const [nodes, setNodes] = useState<RosterNode[]>([]);
  const [versionCounts, setVersionCounts] = useState<Record<string, number>>({});
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .listRoster(apiHost, archiveOnly)
      .then((rosterRes) => {
        if (!cancelled) {
          const list = rosterRes.data.roster;
          setNodes(list);
          if (rosterRes.data.version_counts) {
            setVersionCounts(rosterRes.data.version_counts);
          } else {
            const counts: Record<string, number> = {};
            for (const n of list) {
              if (n.software_version) {
                counts[n.software_version] = (counts[n.software_version] ?? 0) + 1;
              }
            }
            setVersionCounts(counts);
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
          <h2>{t('rosterTitle')} ({nodes.length})</h2>
          <div className="panel-head-actions">
            {versionEntries.map(([ver, cnt]) => (
              <span key={ver} className="pill pill-info ml-xs mono">
                v{ver}: {cnt}
              </span>
            ))}
            <label className="checkbox-row ml-xs">
              <input
                type="checkbox"
                checked={archiveOnly}
                onChange={(e) => setArchiveOnly(e.target.checked)}
              />
              {t('archiveOnlyCheckbox')}
            </label>
          </div>
        </div>
        {err && <div className="alert alert-err">{err}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('colNodeId')}</th>
                <th>{t('colRole')}</th>
                <th>{t('colStatus')}</th>
                <th>{t('colVersion')}</th>
                <th>{t('colLastSeen')}</th>
                <th>{t('colSealedSectors')}</th>
                <th>{t('colLeaseUntil')}</th>
                <th>{t('colKernelStack')}</th>
                <th>{t('colRewardWallet')}</th>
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
                      {n.is_archive ? t('roleArchive') : t('roleValidator')}
                    </span>
                    {n.leave_deferred && (
                      <span className="pill pill-warn ml-xs">{t('leaveDeferred')}</span>
                    )}
                  </td>
                  <td>
                    {n.connected ? (
                      <span className="pill pill-ok">{t('statusOnline')}</span>
                    ) : n.last_seen_unix_ms && n.last_seen_unix_ms !== '0' ? (
                      <span className="pill pill-neutral">{t('statusDirSeen')}</span>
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
  const { t } = useI18n();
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
  if (!data) return <div className="page"><div className="muted">{t('loadingAccount')} {wallet}…</div></div>;

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>{t('accountTitle')}</h2>
          <span className="pill pill-ok mono">{formatQed(data.account.balance_lemma)}</span>
        </div>
        <dl className="kv-grid">
          <dt>{t('walletIdLabel')}</dt>
          <dd className="mono break-all">{data.wallet}</dd>
          <dt>{t('balanceLabel')}</dt>
          <dd className="mono strong">{formatQed(data.account.balance_lemma)} ({data.account.balance_lemma ?? '0'} lemma)</dd>
          <dt>{t('baseSeqWindow')}</dt>
          <dd className="mono">
            seq {data.account.base_seq ?? '0'} · {t('concurrencyLabel')} W={data.account.recommended_window_w ?? 1}
          </dd>
          <dt>{t('pubkeyCachedLabel')}</dt>
          <dd className="mono">
            {data.account.pubkey_cached ? t('pubkeyCachedYes') : t('pubkeyCachedNo')}
          </dd>
        </dl>
      </div>

      <div className="panel">
        <div className="panel-head"><h2>{t('recentTxsTitle')} ({data.recent_txs.length})</h2></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('colTxCid')}</th>
                <th>{t('colBlock')}</th>
                <th>{t('colKind')}</th>
                <th>{t('colVerdict')}</th>
              </tr>
            </thead>
            <tbody>
              {data.recent_txs.map((tx) => {
                const v = verdictInfo(tx.verdict_kind);
                return (
                  <tr key={tx.tx_cid} className="row-click" onClick={() => onNavigate(`/tx/${tx.tx_cid}`)}>
                    <td className="mono accent">{shortHash(tx.tx_cid, 12, 8)}</td>
                    <td className="mono">#{tx.block_height}</td>
                    <td className="mono">{tx.tx_kind_name}</td>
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
  const { t } = useI18n();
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
          <h2>{t('faucetTitle')}</h2>
          <span className="pill pill-info">{t('devnetOnly')}</span>
        </div>
        <p className="muted">{t('faucetDesc')}</p>
        <form onSubmit={handleSubmit} className="faucet-form">
          <input
            className="input input-mono"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            placeholder={t('faucetPlaceholder')}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? t('faucetSubmitting') : t('faucetSubmit')}
          </button>
        </form>
        {err && <div className="alert alert-err">{err}</div>}
        {result && (
          <div className="alert alert-ok">
            <div><strong>{t('faucetSuccess')}</strong></div>
            <div className="mono small break-all">
              {t('faucetTxLabel')}{' '}
              <button type="button" className="link-btn mono" onClick={() => onNavigate(`/tx/${result.tx_cid}`)}>
                {result.tx_cid}
              </button>
            </div>
            <div className="mono small break-all">
              {t('faucetRecipientLabel')}{' '}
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
  const { t } = useI18n();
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
  if (!res) return <div className="page"><div className="muted">{t('searching')} “{query}”…</div></div>;

  const isHex64 = /^[0-9a-fA-F]{64}$/.test(query.trim());

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>{t('searchResultsFor')} “{res.query}”</h2>
          {isHex64 && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onNavigate(`/account/${query.trim().toLowerCase()}`)}
            >
              {t('inspectWalletBtn')}
            </button>
          )}
        </div>

        <h3>{t('searchGoals')} ({res.goals.length})</h3>
        {res.goals.length === 0 ? (
          <p className="muted">{t('noMatchingGoals')}</p>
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

        <h3>{t('searchStubs')} ({res.stubs.length})</h3>
        {res.stubs.length === 0 ? (
          <p className="muted">{t('noMatchingStubs')}</p>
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

        <h3>{t('searchTxs')} ({res.txs.length})</h3>
        {res.txs.length === 0 ? (
          <p className="muted">{t('noMatchingTxs')}</p>
        ) : (
          <ul className="hit-list">
            {res.txs.map((tx) => (
              <li key={tx.tx_cid}>
                <button type="button" className="link-btn mono" onClick={() => onNavigate(`/tx/${tx.tx_cid}`)}>
                  {tx.tx_cid}
                </button>{' '}
                <span className="mono muted">#{tx.block_height} · {tx.tx_kind_name}</span>
              </li>
            ))}
          </ul>
        )}

        <h3>{t('searchBlocks')} ({res.blocks.length})</h3>
        {res.blocks.length === 0 ? (
          <p className="muted">{t('noMatchingBlocks')}</p>
        ) : (
          <ul className="hit-list">
            {res.blocks.map((b) => (
              <li key={b.height}>
                <button type="button" className="link-btn mono" onClick={() => onNavigate(`/blocks/${b.height}`)}>
                  {t('blockTitle')} #{b.height}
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

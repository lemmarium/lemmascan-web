import { useEffect, useState } from 'react';
import { explorerApi, formatQed, shortHash, verdictInfo } from '../api';
import { Sparkline } from '../components/Sparkline';
import type { BlockRow, FeePoint, StatusResponse, TxRow } from '../types';

export function OverviewPage({
  apiHost,
  status,
  refreshTick,
  onNavigate,
}: {
  apiHost: string;
  status: StatusResponse | null;
  refreshTick: number;
  onNavigate: (path: string) => void;
}) {
  const [blocks, setBlocks] = useState<BlockRow[]>([]);
  const [txs, setTxs] = useState<TxRow[]>([]);
  const [fees, setFees] = useState<FeePoint[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      explorerApi.listBlocks(apiHost, 10),
      explorerApi.listTxs(apiHost, { limit: 10 }),
      explorerApi.getFeeSeries(apiHost, 48),
    ])
      .then(([b, t, f]) => {
        if (cancelled) return;
        setBlocks(b.data.blocks);
        setTxs(t.data.txs);
        setFees(f.data.series);
        setErr(null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, refreshTick]);

  const counts = status?.counts;

  return (
    <div className="page">
      {err && <div className="alert alert-err">Explorer API error: {err}</div>}

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Synced Height</div>
          <div className="kpi-val mono">#{status?.synced_height ?? '—'}</div>
          <div className="kpi-sub">
            Upstream #{status?.upstream_height ?? '—'} · {status?.connected_peers ?? 0} P2P peers
          </div>
        </div>
        <div className="kpi-card" onClick={() => onNavigate('/goals')} role="button" tabIndex={0}>
          <div className="kpi-label">Open Bounties</div>
          <div className="kpi-val">{counts?.open_goals ?? '—'}</div>
          <div className="kpi-sub">{formatQed(counts?.open_bounty_lemma)} locked</div>
        </div>
        <div className="kpi-card" onClick={() => onNavigate('/stubs')} role="button" tabIndex={0}>
          <div className="kpi-label">Verified Active Stubs</div>
          <div className="kpi-val">{counts?.active_stubs ?? '—'}</div>
          <div className="kpi-sub">{counts?.total_stubs ?? 0} total indexed proofs</div>
        </div>
        <div className="kpi-card" onClick={() => onNavigate('/roster')} role="button" tabIndex={0}>
          <div className="kpi-label">Validators / Archives</div>
          <div className="kpi-val">
            {status?.active_roster_count ?? '—'} / {status?.active_archive_count ?? '—'}
          </div>
          <div className="kpi-sub">{counts?.total_sealed_sectors ?? 0} sealed 32 MiB sectors</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Compile Base Rate</div>
          <div className="kpi-val mono">
            {status ? Number(status.base_rate_lemma).toLocaleString() : '—'}
          </div>
          <div className="kpi-sub">
            lemma/CU · transfer {formatQed(status?.transfer_fee_lemma, 6)}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Fee & Block Throughput History</h2>
          <span className="muted mono">
            Source LRU: {status?.source_cache.entries ?? 0} blobs (
            {status?.source_cache.hits ?? 0} hits / {status?.source_cache.misses ?? 0} misses)
          </span>
        </div>
        <Sparkline series={fees} />
      </section>

      <div className="split-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Latest Blocks</h2>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => onNavigate('/blocks')}>
              View all →
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Height</th>
                  <th>Proposer</th>
                  <th>Txs</th>
                  <th>Signers</th>
                </tr>
              </thead>
              <tbody>
                {blocks.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="muted">
                      No blocks indexed yet.
                    </td>
                  </tr>
                ) : (
                  blocks.map((b) => (
                    <tr key={b.height} className="row-click" onClick={() => onNavigate(`/blocks/${b.height}`)}>
                      <td className="mono accent">#{b.height}</td>
                      <td className="mono">{shortHash(b.proposer_id, 8, 6)}</td>
                      <td>
                        <span className="mono">{b.tx_count}</span>
                        {b.compile_tx_count > 0 && (
                          <span className="pill pill-info ml-xs">{b.compile_tx_count} Lean</span>
                        )}
                      </td>
                      <td className="mono muted">{b.finality_signers}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Latest Transactions</h2>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => onNavigate('/txs')}>
              View all →
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tx CID</th>
                  <th>Kind</th>
                  <th>Verdict</th>
                  <th>Block</th>
                </tr>
              </thead>
              <tbody>
                {txs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="muted">
                      No transactions indexed yet.
                    </td>
                  </tr>
                ) : (
                  txs.map((t) => {
                    const v = verdictInfo(t.verdict_kind);
                    return (
                      <tr key={t.tx_cid} className="row-click" onClick={() => onNavigate(`/tx/${t.tx_cid}`)}>
                        <td className="mono accent">{shortHash(t.tx_cid, 8, 6)}</td>
                        <td className="mono">{t.tx_kind_name}</td>
                        <td>
                          <span className={`pill pill-${v.tone}`}>{v.label}</span>
                        </td>
                        <td className="mono muted">#{t.block_height}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

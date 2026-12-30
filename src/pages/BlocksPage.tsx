import { useEffect, useState } from 'react';
import { explorerApi, formatQed, formatUnixTime, shortHash, verdictInfo } from '../api';
import type { BlockDetail, BlockRow } from '../types';

export function BlocksListPage({
  apiHost,
  refreshTick,
  onNavigate,
}: {
  apiHost: string;
  refreshTick: number;
  onNavigate: (path: string) => void;
}) {
  const [blocks, setBlocks] = useState<BlockRow[]>([]);
  const [beforeHeight, setBeforeHeight] = useState<string | undefined>(undefined);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .listBlocks(apiHost, 25, beforeHeight)
      .then((res) => {
        if (!cancelled) {
          setBlocks(res.data.blocks);
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, beforeHeight, refreshTick]);

  const oldest = blocks.length > 0 ? blocks[blocks.length - 1].height : undefined;

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>Blocks</h2>
          <div className="row-actions">
            {beforeHeight && (
              <button type="button" className="btn btn-sm" onClick={() => setBeforeHeight(undefined)}>
                Latest
              </button>
            )}
            {oldest && Number(oldest) > 1 && (
              <button type="button" className="btn btn-sm" onClick={() => setBeforeHeight(oldest)}>
                Older →
              </button>
            )}
          </div>
        </div>
        {err && <div className="alert alert-err">{err}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Height</th>
                <th>Hash</th>
                <th>Time</th>
                <th>Proposer</th>
                <th>Txs (L/C/D)</th>
                <th>Base Rate</th>
                <th>Signers</th>
              </tr>
            </thead>
            <tbody>
              {blocks.map((b) => (
                <tr key={b.height} className="row-click" onClick={() => onNavigate(`/blocks/${b.height}`)}>
                  <td className="mono accent">#{b.height}</td>
                  <td className="mono">{shortHash(b.header_hash, 10, 8)}</td>
                  <td className="muted">{formatUnixTime(b.timestamp_utc)}</td>
                  <td className="mono">{shortHash(b.proposer_id, 8, 6)}</td>
                  <td className="mono">
                    {b.tx_count} <span className="muted">({b.ledger_tx_count}/{b.compile_tx_count}/{b.dispute_tx_count})</span>
                  </td>
                  <td className="mono">{Number(b.base_rate_lemma).toLocaleString()}</td>
                  <td className="mono">{b.finality_signers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function BlockDetailPage({
  apiHost,
  height,
  onNavigate,
}: {
  apiHost: string;
  height: string;
  onNavigate: (path: string) => void;
}) {
  const [block, setBlock] = useState<BlockDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .getBlock(apiHost, height)
      .then((res) => {
        if (!cancelled) {
          setBlock(res.data);
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, height]);

  if (err) return <div className="page"><div className="alert alert-err">{err}</div></div>;
  if (!block) return <div className="page"><div className="muted">Loading block #{height}…</div></div>;

  const hNum = Number(block.height);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>Block #{block.height}</h2>
          <div className="row-actions">
            {hNum > 1 && (
              <button type="button" className="btn btn-sm" onClick={() => onNavigate(`/blocks/${hNum - 1}`)}>
                ← #{hNum - 1}
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={() => onNavigate(`/blocks/${hNum + 1}`)}>
              #{hNum + 1} →
            </button>
          </div>
        </div>
        <dl className="kv-grid">
          <dt>Header Hash</dt>
          <dd className="mono break-all">{block.header_hash}</dd>
          <dt>Prev Block Hash</dt>
          <dd className="mono break-all">{block.prev_block_hash}</dd>
          <dt>Timestamp</dt>
          <dd>{formatUnixTime(block.timestamp_utc)} ({block.timestamp_utc})</dd>
          <dt>Proposer Node</dt>
          <dd className="mono break-all">{block.proposer_id}</dd>
          <dt>Round / Finality Signers</dt>
          <dd className="mono">round {block.orig_round} · {block.finality_signers} precommits</dd>
          <dt>Fee Rates</dt>
          <dd className="mono">
            base {Number(block.base_rate_lemma).toLocaleString()} lemma/CU · transfer {formatQed(block.transfer_fee_lemma, 6)}
          </dd>
          <dt>Total Supply</dt>
          <dd className="mono">{formatQed(block.total_supply_lemma)}</dd>
        </dl>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Transactions ({block.txs.length})</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Tx CID</th>
                <th>Kind</th>
                <th>Sender</th>
                <th>Verdict</th>
                <th>CU</th>
                <th>Module / Goal</th>
              </tr>
            </thead>
            <tbody>
              {block.txs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted">Empty block (consensus heartbeat / no transactions).</td>
                </tr>
              ) : (
                block.txs.map((t) => {
                  const v = verdictInfo(t.verdict_kind);
                  return (
                    <tr key={t.tx_cid} className="row-click" onClick={() => onNavigate(`/tx/${t.tx_cid}`)}>
                      <td className="mono muted">{t.tx_index}</td>
                      <td className="mono accent">{shortHash(t.tx_cid, 10, 6)}</td>
                      <td className="mono">{t.tx_kind_name}</td>
                      <td className="mono">{shortHash(t.sender, 8, 6)}</td>
                      <td><span className={`pill pill-${v.tone}`}>{v.label}</span></td>
                      <td className="mono">{t.billed_cu ?? '—'}</td>
                      <td className="mono">{t.module_name || t.goal_id || '—'}</td>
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

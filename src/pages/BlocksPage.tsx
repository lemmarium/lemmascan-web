import { useEffect, useState } from 'react';
import { explorerApi, formatQed, formatUnixTime, shortHash, verdictInfo } from '../api';
import { useI18n } from '../i18n';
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
  const { t } = useI18n();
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

  const newest = blocks.length > 0 ? blocks[0].height : undefined;
  const oldest = blocks.length > 0 ? blocks[blocks.length - 1].height : undefined;
  const hasOlder = Boolean(oldest && Number(oldest) > 1);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>{t('blocksTitle')}</h2>
          <div className="row-actions">
            {beforeHeight && (
              <button type="button" className="btn btn-sm" onClick={() => setBeforeHeight(undefined)}>
                {t('latestBtn')}
              </button>
            )}
            {oldest && Number(oldest) > 1 && (
              <button type="button" className="btn btn-sm" onClick={() => setBeforeHeight(oldest)}>
                {t('olderBtn')}
              </button>
            )}
          </div>
        </div>
        {err && <div className="alert alert-err">{err}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('colHeight')}</th>
                <th>{t('colHash')}</th>
                <th>{t('colTime')}</th>
                <th>{t('colProposer')}</th>
                <th>{t('colTxsSplit')}</th>
                <th>{t('colBaseRate')}</th>
                <th>{t('colSigners')}</th>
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
        <div className="pager-bar">
          <div className="muted small mono">
            {newest && oldest
              ? `${t('pagerShowing')} #${newest} – #${oldest} (25/${t('pagerPerPage')})`
              : `${t('pagerShowing')} 0 (25/${t('pagerPerPage')})`}
          </div>
          <div className="row-actions">
            <button
              type="button"
              className="btn btn-sm"
              disabled={!beforeHeight}
              onClick={() => setBeforeHeight(undefined)}
            >
              {t('latestBtn')}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={!hasOlder}
              onClick={() => oldest && setBeforeHeight(oldest)}
            >
              {t('olderBtn')}
            </button>
          </div>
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
  const { t } = useI18n();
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
  if (!block) return <div className="page"><div className="muted">{t('loadingBlock')} #{height}…</div></div>;

  const hNum = Number(block.height);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>{t('blockTitle')} #{block.height}</h2>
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
          <dt>{t('headerHash')}</dt>
          <dd className="mono break-all">{block.header_hash}</dd>
          <dt>{t('prevBlockHash')}</dt>
          <dd className="mono break-all">{block.prev_block_hash}</dd>
          <dt>{t('timestamp')}</dt>
          <dd>{formatUnixTime(block.timestamp_utc)} ({block.timestamp_utc})</dd>
          <dt>{t('proposerNode')}</dt>
          <dd className="mono break-all">{block.proposer_id}</dd>
          <dt>{t('roundSigners')}</dt>
          <dd className="mono">
            {t('roundLabel')} {block.orig_round} · {block.finality_signers} {t('precommitsLabel')}
          </dd>
          <dt>{t('feeRates')}</dt>
          <dd className="mono">
            {t('baseLabel')} {Number(block.base_rate_lemma).toLocaleString()} lemma/CU · {t('kpiTransfer')}{' '}
            {formatQed(block.transfer_fee_lemma, 6)}
          </dd>
          <dt>{t('totalSupply')}</dt>
          <dd className="mono">{formatQed(block.total_supply_lemma)}</dd>
        </dl>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>{t('txsHeading')} ({block.txs.length})</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>{t('colTxCid')}</th>
                <th>{t('colKind')}</th>
                <th>{t('colSender')}</th>
                <th>{t('colVerdict')}</th>
                <th>{t('colCu')}</th>
                <th>{t('colModuleGoal')}</th>
              </tr>
            </thead>
            <tbody>
              {block.txs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted">{t('emptyBlockMsg')}</td>
                </tr>
              ) : (
                block.txs.map((tx) => {
                  const v = verdictInfo(tx.verdict_kind);
                  return (
                    <tr key={tx.tx_cid} className="row-click" onClick={() => onNavigate(`/tx/${tx.tx_cid}`)}>
                      <td className="mono muted">{tx.tx_index}</td>
                      <td className="mono accent">{shortHash(tx.tx_cid, 10, 6)}</td>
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
      </div>
    </div>
  );
}

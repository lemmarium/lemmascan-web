import { useEffect, useState } from 'react';
import { explorerApi, formatQed, shortHash, verdictInfo } from '../api';
import { Sparkline } from '../components/Sparkline';
import { useI18n } from '../i18n';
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
  const { t } = useI18n();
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
      .then(([b, tRes, f]) => {
        if (cancelled) return;
        setBlocks(b.data.blocks);
        setTxs(tRes.data.txs);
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
      {err && <div className="alert alert-err">{t('apiErrorPrefix')} {err}</div>}

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">{t('kpiSyncedHeight')}</div>
          <div className="kpi-val mono">#{status?.synced_height ?? '—'}</div>
          <div className="kpi-sub">
            {t('kpiUpstream')} #{status?.upstream_height ?? '—'} · {status?.connected_peers ?? 0} {t('kpiPeers')}
          </div>
        </div>
        <div className="kpi-card" onClick={() => onNavigate('/goals')} role="button" tabIndex={0}>
          <div className="kpi-label">{t('kpiOpenBounties')}</div>
          <div className="kpi-val">{counts?.open_goals ?? '—'}</div>
          <div className="kpi-sub">{formatQed(counts?.open_bounty_lemma)} {t('kpiLocked')}</div>
        </div>
        <div className="kpi-card" onClick={() => onNavigate('/stubs')} role="button" tabIndex={0}>
          <div className="kpi-label">{t('kpiActiveStubs')}</div>
          <div className="kpi-val">{counts?.active_stubs ?? '—'}</div>
          <div className="kpi-sub">{counts?.total_stubs ?? 0} {t('kpiTotalIndexedProofs')}</div>
        </div>
        <div className="kpi-card" onClick={() => onNavigate('/roster')} role="button" tabIndex={0}>
          <div className="kpi-label">{t('kpiValidatorsArchives')}</div>
          <div className="kpi-val">
            {status?.active_roster_count ?? '—'} / {status?.active_archive_count ?? '—'}
          </div>
          <div className="kpi-sub">{counts?.total_sealed_sectors ?? 0} {t('kpiSealedSectors')}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{t('kpiBaseRate')}</div>
          <div className="kpi-val mono">
            {status ? Number(status.base_rate_lemma).toLocaleString() : '—'}
          </div>
          <div className="kpi-sub">
            lemma/CU · {t('kpiTransfer')} {formatQed(status?.transfer_fee_lemma, 6)}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>{t('feeThroughputTitle')}</h2>
          <span className="muted mono">
            {t('sourceLru')}: {status?.source_cache.entries ?? 0} {t('blobs')} (
            {status?.source_cache.hits ?? 0} {t('hits')} / {status?.source_cache.misses ?? 0} {t('misses')})
          </span>
        </div>
        <Sparkline series={fees} />
      </section>

      <div className="split-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>{t('latestBlocks')}</h2>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => onNavigate('/blocks')}>
              {t('viewAll')}
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('colHeight')}</th>
                  <th>{t('colProposer')}</th>
                  <th>{t('colTxs')}</th>
                  <th>{t('colSigners')}</th>
                </tr>
              </thead>
              <tbody>
                {blocks.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="muted">
                      {t('noBlocksYet')}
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
            <h2>{t('latestTxs')}</h2>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => onNavigate('/txs')}>
              {t('viewAll')}
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('colTxCid')}</th>
                  <th>{t('colKind')}</th>
                  <th>{t('colVerdict')}</th>
                  <th>{t('colBlock')}</th>
                </tr>
              </thead>
              <tbody>
                {txs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="muted">
                      {t('noTxsYet')}
                    </td>
                  </tr>
                ) : (
                  txs.map((tx) => {
                    const v = verdictInfo(tx.verdict_kind);
                    return (
                      <tr key={tx.tx_cid} className="row-click" onClick={() => onNavigate(`/tx/${tx.tx_cid}`)}>
                        <td className="mono accent">{shortHash(tx.tx_cid, 8, 6)}</td>
                        <td className="mono">{tx.tx_kind_name}</td>
                        <td>
                          <span className={`pill pill-${v.tone}`}>{v.label}</span>
                        </td>
                        <td className="mono muted">#{tx.block_height}</td>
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

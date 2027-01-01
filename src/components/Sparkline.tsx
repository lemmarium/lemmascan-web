import { useI18n } from '../i18n';
import type { FeePoint } from '../types';

export function Sparkline({ series }: { series: FeePoint[] }) {
  const { t } = useI18n();

  if (!series.length) {
    return <div className="empty-inline">{t('sparkWaiting')}</div>;
  }

  const width = 560;
  const height = 128;
  const padX = 12;
  const padY = 16;

  const rates = series.map((p) => Number(p.base_rate_lemma) || 0);
  const txs = series.map((p) => p.tx_count || 0);

  const minRate = Math.min(...rates);
  const maxRate = Math.max(...rates, minRate + 1);
  const maxTx = Math.max(...txs, 1);

  const stepX = series.length > 1 ? (width - padX * 2) / (series.length - 1) : 0;

  const ratePath = series
    .map((_, i) => {
      const x = padX + i * stepX;
      const norm = (rates[i] - minRate) / (maxRate - minRate);
      const y = height - padY - norm * (height - padY * 2);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const barW = Math.max(3, Math.min(12, stepX * 0.55 || 8));

  return (
    <div className="spark-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="spark-svg" role="img" aria-label={t('sparkAria')}>
        {txs.map((count, i) => {
          const x = padX + i * stepX - barW / 2;
          const bh = (count / maxTx) * (height - padY * 2) * 0.65;
          const y = height - padY - bh;
          return (
            <rect
              key={series[i].height}
              x={x}
              y={y}
              width={barW}
              height={Math.max(1, bh)}
              rx={2}
              className="spark-bar"
            >
              <title>{`#${series[i].height}: ${count} txs, base_rate=${series[i].base_rate_lemma} lemma`}</title>
            </rect>
          );
        })}
        <path d={ratePath} className="spark-line" fill="none" />
      </svg>
      <div className="spark-legend">
        <span>
          <i className="dot dot-rate" /> {t('sparkBaseRate')} ({minRate.toLocaleString()} – {maxRate.toLocaleString()} lemma/CU)
        </span>
        <span>
          <i className="dot dot-tx" /> {t('sparkBlockTxs')} ({t('sparkPeak')} {maxTx})
        </span>
        <span className="muted">
          #{series[0].height} → #{series[series.length - 1].height}
        </span>
      </div>
    </div>
  );
}

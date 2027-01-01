import { useI18n } from '../i18n';

export function PagerBar({
  page,
  pageSize,
  itemCount,
  hasNext,
  onFirst,
  onPrev,
  onNext,
}: {
  page: number;
  pageSize: number;
  itemCount: number;
  hasNext: boolean;
  onFirst: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { lang, t } = useI18n();
  const start = itemCount === 0 ? 0 : page * pageSize + 1;
  const end = page * pageSize + itemCount;
  const pageLabel = lang === 'zh' ? `第 ${page + 1} 页` : `${t('pagerPage')} ${page + 1}`;

  return (
    <div className="pager-bar">
      <div className="muted small mono">
        {pageLabel} · {t('pagerShowing')}{' '}
        {itemCount === 0 ? '0' : `${start}–${end}`} ({pageSize}/{t('pagerPerPage')})
      </div>
      <div className="row-actions">
        <button
          type="button"
          className="btn btn-sm"
          disabled={page === 0}
          onClick={onFirst}
        >
          {t('pagerFirst')}
        </button>
        <button
          type="button"
          className="btn btn-sm"
          disabled={page === 0}
          onClick={onPrev}
        >
          {t('pagerPrev')}
        </button>
        <button
          type="button"
          className="btn btn-sm"
          disabled={!hasNext}
          onClick={onNext}
        >
          {t('pagerNext')}
        </button>
      </div>
    </div>
  );
}

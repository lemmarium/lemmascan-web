import { useEffect, useState } from 'react';
import { explorerApi, formatQed, shortHash } from '../api';
import { LeanCode } from '../components/LeanCode';
import { PagerBar } from '../components/PagerBar';
import { useI18n } from '../i18n';
import type { GoalDetailResponse, GoalRow } from '../types';

const GOALS_PAGE_SIZE = 25;

export function GoalsListPage({
  apiHost,
  refreshTick,
  onNavigate,
}: {
  apiHost: string;
  refreshTick: number;
  onNavigate: (path: string) => void;
}) {
  const { t } = useI18n();
  const [statusFilter, setStatusFilter] = useState('open');
  const [sort, setSort] = useState('bounty');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [goals, setGoals] = useState<GoalRow[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setPage(0);
  }, [apiHost, statusFilter, sort, q]);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .listGoals(apiHost, {
        status: statusFilter,
        sort,
        q,
        limit: GOALS_PAGE_SIZE + 1,
        offset: page * GOALS_PAGE_SIZE,
      })
      .then((res) => {
        if (!cancelled) {
          const rows = res.data.goals;
          setHasNext(rows.length > GOALS_PAGE_SIZE);
          setGoals(rows.slice(0, GOALS_PAGE_SIZE));
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, statusFilter, sort, q, page, refreshTick]);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>{t('goalsTitle')}</h2>
          <div className="row-actions">
            <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="open">{t('filterOpen')}</option>
              <option value="proved">{t('filterProved')}</option>
              <option value="closed">{t('filterClosed')}</option>
              <option value="all">{t('filterAll')}</option>
            </select>
            <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="bounty">{t('sortBounty')}</option>
              <option value="newest">{t('sortNewest')}</option>
            </select>
            <input
              className="input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('filterGoalPlaceholder')}
            />
          </div>
        </div>
        {err && <div className="alert alert-err">{err}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('colGoalId')}</th>
                <th>{t('colStatus')}</th>
                <th>{t('colBountyEscrow')}</th>
                <th>{t('colFoundation')}</th>
                <th>{t('colParent')}</th>
                <th>{t('colUpdated')}</th>
              </tr>
            </thead>
            <tbody>
              {goals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted">{t('noGoalsMatched')}</td>
                </tr>
              ) : (
                goals.map((g) => (
                  <tr
                    key={g.goal_id}
                    className="row-click"
                    onClick={() => onNavigate(`/goals/${encodeURIComponent(g.goal_id)}`)}
                  >
                    <td className="mono accent">{g.goal_id}</td>
                    <td>
                      <span className={`pill pill-${g.status === 4 ? 'ok' : g.status === 1 || g.status === 6 ? 'info' : 'warn'}`}>
                        {g.status_name}
                      </span>
                    </td>
                    <td className="mono strong">{formatQed(g.escrow_lemma)}</td>
                    <td className="mono muted">{g.foundation}</td>
                    <td className="mono muted">{g.parent_id_opt ?? '—'}</td>
                    <td className="mono muted">#{g.updated_height}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PagerBar
          page={page}
          pageSize={GOALS_PAGE_SIZE}
          itemCount={goals.length}
          hasNext={hasNext}
          onFirst={() => setPage(0)}
          onPrev={() => setPage((p) => Math.max(0, p - 1))}
          onNext={() => setPage((p) => p + 1)}
        />
      </div>
    </div>
  );
}

export function GoalDetailPage({
  apiHost,
  goalId,
  onNavigate,
}: {
  apiHost: string;
  goalId: string;
  onNavigate: (path: string) => void;
}) {
  const { t } = useI18n();
  const [data, setData] = useState<GoalDetailResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .getGoal(apiHost, goalId)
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
  }, [apiHost, goalId]);

  if (err) return <div className="page"><div className="alert alert-err">{err}</div></div>;
  if (!data) return <div className="page"><div className="muted">{t('loadingGoal')} {goalId}…</div></div>;

  const g = data.indexed;
  const liveStmt =
    typeof data.live?.statement_utf8_opt === 'string' ? data.live.statement_utf8_opt : null;
  const stmt = g?.statement_utf8 || liveStmt;

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>{t('goalPrefix')} <span className="mono">{data.goal_id}</span></h2>
          {g && (
            <span className={`pill pill-${g.status === 4 ? 'ok' : 'info'}`}>
              {g.status_name} · {formatQed(g.escrow_lemma)}
            </span>
          )}
        </div>
        {g && (
          <dl className="kv-grid">
            <dt>{t('colBountyEscrow')}</dt>
            <dd className="mono strong">{formatQed(g.escrow_lemma)} ({g.escrow_lemma} lemma)</dd>
            <dt>{t('colFoundation')}</dt>
            <dd className="mono">{g.foundation}</dd>
            <dt>{t('statementCid')}</dt>
            <dd className="mono break-all">{g.statement_cid}</dd>
            {g.parent_id_opt && (
              <>
                <dt>{t('parentGoal')}</dt>
                <dd>
                  <button
                    type="button"
                    className="link-btn mono"
                    onClick={() => onNavigate(`/goals/${encodeURIComponent(g.parent_id_opt!)}`)}
                  >
                    {g.parent_id_opt}
                  </button>
                </dd>
              </>
            )}
            {g.closed_by_tx_opt && (
              <>
                <dt>{t('closedByProof')}</dt>
                <dd>
                  <button
                    type="button"
                    className="link-btn mono"
                    onClick={() => onNavigate(`/tx/${g.closed_by_tx_opt}`)}
                  >
                    {g.closed_by_tx_opt}
                  </button>
                </dd>
              </>
            )}
          </dl>
        )}

        {stmt ? (
          <LeanCode code={stmt} title={t('formalGoalStatement')} meta={g?.foundation} />
        ) : (
          <div className="alert alert-warn">{t('statementNotCached')}</div>
        )}

        <div className="cli-hint">
          <div className="kpi-label">{t('localQuickCheck')}</div>
          <pre className="mono">
{`lemmarium-cli check --local --strict --file ./solution.lean --goal-id "${data.goal_id}" --target-decl <THEOREM_NAME>`}
          </pre>
        </div>
      </div>

      {g?.subgoals && g.subgoals.length > 0 && (
        <div className="panel">
          <div className="panel-head">
            <h2>{t('decomposedSubgoals')} ({g.subgoals.length})</h2>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('colSubgoalId')}</th>
                  <th>{t('colStatus')}</th>
                  <th>{t('colEscrow')}</th>
                </tr>
              </thead>
              <tbody>
                {g.subgoals.map((sg) => (
                  <tr
                    key={sg.goal_id}
                    className="row-click"
                    onClick={() => onNavigate(`/goals/${encodeURIComponent(sg.goal_id)}`)}
                  >
                    <td className="mono accent">{sg.goal_id}</td>
                    <td><span className="pill pill-info">{sg.status_name}</span></td>
                    <td className="mono">{formatQed(sg.escrow_lemma)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {g?.deps_lock && Object.keys(g.deps_lock).length > 0 && (
        <div className="panel">
          <div className="panel-head"><h2>{t('lockedDependencies')}</h2></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>{t('colModule')}</th><th>{t('colPinnedTxCid')}</th></tr>
              </thead>
              <tbody>
                {Object.entries(g.deps_lock).map(([mod, cid]) => (
                  <tr key={mod} className="row-click" onClick={() => onNavigate(`/stubs/${cid}`)}>
                    <td className="mono">{mod}</td>
                    <td className="mono accent">{shortHash(cid, 16, 12)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

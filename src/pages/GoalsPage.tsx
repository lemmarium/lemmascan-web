import { useEffect, useState } from 'react';
import { explorerApi, formatQed, shortHash } from '../api';
import { LeanCode } from '../components/LeanCode';
import type { GoalDetailResponse, GoalRow } from '../types';

export function GoalsListPage({
  apiHost,
  refreshTick,
  onNavigate,
}: {
  apiHost: string;
  refreshTick: number;
  onNavigate: (path: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState('open');
  const [sort, setSort] = useState('bounty');
  const [q, setQ] = useState('');
  const [goals, setGoals] = useState<GoalRow[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    explorerApi
      .listGoals(apiHost, { status: statusFilter, sort, q, limit: 50 })
      .then((res) => {
        if (!cancelled) {
          setGoals(res.data.goals);
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [apiHost, statusFilter, sort, q, refreshTick]);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>Formal Proof Bounties (Goals)</h2>
          <div className="row-actions">
            <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="open">Open</option>
              <option value="proved">Proved</option>
              <option value="closed">All Closed</option>
              <option value="all">All</option>
            </select>
            <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="bounty">Highest Bounty</option>
              <option value="newest">Newest Updated</option>
            </select>
            <input
              className="input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter goal ID or theorem…"
            />
          </div>
        </div>
        {err && <div className="alert alert-err">{err}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Goal ID</th>
                <th>Status</th>
                <th>Bounty Escrow</th>
                <th>Foundation</th>
                <th>Parent</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {goals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted">No goals matched your filter.</td>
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
  if (!data) return <div className="page"><div className="muted">Loading goal {goalId}…</div></div>;

  const g = data.indexed;
  const liveStmt =
    typeof data.live?.statement_utf8_opt === 'string' ? data.live.statement_utf8_opt : null;
  const stmt = g?.statement_utf8 || liveStmt;

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-head">
          <h2>Goal: <span className="mono">{data.goal_id}</span></h2>
          {g && (
            <span className={`pill pill-${g.status === 4 ? 'ok' : 'info'}`}>
              {g.status_name} · {formatQed(g.escrow_lemma)}
            </span>
          )}
        </div>
        {g && (
          <dl className="kv-grid">
            <dt>Bounty Escrow</dt>
            <dd className="mono strong">{formatQed(g.escrow_lemma)} ({g.escrow_lemma} lemma)</dd>
            <dt>Foundation</dt>
            <dd className="mono">{g.foundation}</dd>
            <dt>Statement CID</dt>
            <dd className="mono break-all">{g.statement_cid}</dd>
            {g.parent_id_opt && (
              <>
                <dt>Parent Goal</dt>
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
                <dt>Closed By Proof</dt>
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
          <LeanCode code={stmt} title="Formal Goal Statement (Lean 4)" meta={g?.foundation} />
        ) : (
          <div className="alert alert-warn">Statement UTF-8 not cached for this goal.</div>
        )}

        <div className="cli-hint">
          <div className="kpi-label">Local Researcher Quick Check</div>
          <pre className="mono">
{`lemmarium-cli check --local --strict --file ./solution.lean --goal-id "${data.goal_id}" --target-decl <THEOREM_NAME> --rpc <NODE_RPC_URL>`}
          </pre>
        </div>
      </div>

      {g?.subgoals && g.subgoals.length > 0 && (
        <div className="panel">
          <div className="panel-head">
            <h2>Decomposed Subgoals ({g.subgoals.length})</h2>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subgoal ID</th>
                  <th>Status</th>
                  <th>Escrow</th>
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

      {g && Object.keys(g.deps_lock).length > 0 && (
        <div className="panel">
          <div className="panel-head"><h2>Locked Dependencies</h2></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Module</th><th>Pinned Tx CID</th></tr>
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

export interface SummaryCounts {
  total_blocks: number;
  total_txs: number;
  open_goals: number;
  open_bounty_lemma: string;
  active_stubs: number;
  total_stubs: number;
  active_roster: number;
  active_archives: number;
  total_sealed_sectors: number;
}

export interface SourceCacheStats {
  entries: number;
  used_bytes: number;
  max_bytes: number;
  hits: number;
  misses: number;
}

export interface StatusResponse {
  service: string;
  version: string;
  network: string | null;
  genesis_hash: string | null;
  upstream_reachable: boolean;
  upstream_is_archive: boolean;
  chain_halted: boolean;
  synced_height: string;
  upstream_height: string;
  lag_blocks: string;
  latest_header_hash: string | null;
  connected_peers: number;
  active_roster_count: number;
  active_archive_count: number;
  base_rate_lemma: string;
  ema_base_rate_lemma: string;
  transfer_fee_lemma: string;
  faucet_enabled: boolean;
  counts: SummaryCounts;
  source_cache: SourceCacheStats;
  last_sync_ok_unix: string;
}

export interface BlockRow {
  height: string;
  header_hash: string;
  prev_block_hash: string;
  timestamp_utc: string;
  proposer_id: string;
  orig_round: number;
  tx_count: number;
  ledger_tx_count: number;
  compile_tx_count: number;
  dispute_tx_count: number;
  base_rate_lemma: string;
  ema_base_rate_lemma: string;
  transfer_fee_lemma: string;
  total_supply_lemma: string;
  finality_signers: number;
}

export interface BlockDetail extends BlockRow {
  header: Record<string, unknown>;
  txs: TxRow[];
}

export interface TxRow {
  tx_cid: string;
  block_height: string;
  tx_index: number;
  tx_kind: number;
  tx_kind_name: string;
  sender: string;
  fee_lemma: string;
  verdict_kind: number | null;
  billed_cu: number | null;
  module_name: string | null;
  goal_id: string | null;
  summary: Record<string, unknown>;
}

export interface TxDetailResponse {
  tx_cid: string;
  indexed: TxRow | null;
  live: Record<string, unknown> | null;
}

export interface SubgoalSummary {
  goal_id: string;
  status: number;
  status_name: string;
  escrow_lemma: string;
}

export interface GoalRow {
  goal_id: string;
  parent_id_opt: string | null;
  foundation: string;
  statement_cid: string;
  status: number;
  status_name: string;
  escrow_lemma: string;
  closed_by_tx_opt: string | null;
  winning_route_opt: string | null;
  deps_lock: Record<string, string>;
  statement_utf8: string | null;
  updated_height: string;
  subgoals?: SubgoalSummary[];
}

export interface GoalDetailResponse {
  goal_id: string;
  indexed: GoalRow | null;
  live: Record<string, unknown> | null;
}

export interface StubRow {
  orig_tx_cid: string;
  active_tx_cid: string;
  tx_kind: number;
  status: number;
  status_name: string;
  foundation: string;
  sender: string;
  cu_declared: number;
  module_name: string | null;
  exported_decls: Array<{ name?: string; kind?: string } | string>;
  transitive_axioms: string[];
  stub_lean_utf8: string | null;
  orig_revoked: boolean;
  updated_height: string;
}

export interface StubDetailResponse {
  key: string;
  indexed: StubRow | null;
  live: Record<string, unknown> | null;
}

export interface RosterNode {
  node_id: string;
  reward_wallet: string;
  is_archive: boolean;
  joined_block: string;
  lease_until_block: string;
  kernel_stack: string;
  supported_foundations: string[];
  leave_deferred: boolean;
  sealed_sectors: string;
  replica_super_root: string | null;
  updated_height: string;
  software_version?: string | null;
  connected?: boolean;
  last_seen_unix_ms?: string | null;
}

export interface NetworkPeer {
  node_id: string;
  role: 'archive' | 'validator' | 'observer' | string;
  software_version: string | null;
  connected: boolean;
  last_seen_unix_ms: string;
}

export interface PeersResponse {
  peers: NetworkPeer[];
  version_counts: Record<string, number>;
}

export interface AccountResponse {
  wallet: string;
  account: {
    wallet?: string;
    balance_lemma?: string;
    base_seq?: string;
    seq_bitmap_u64?: string;
    pubkey_cached?: boolean;
    recommended_window_w?: number | string;
    pending_seqs?: string[];
  };
  recent_txs: TxRow[];
}

export interface SourceResponse {
  tx_cid: string;
  blob_index: number;
  content_role: number;
  raw_bytes: number;
  chunk_root: string;
  sha256: string;
  source_utf8: string | null;
  evicted: boolean;
  cache_hit: boolean;
}

export interface FeePoint {
  height: string;
  timestamp_utc: string;
  tx_count: number;
  compile_tx_count: number;
  base_rate_lemma: string;
  ema_base_rate_lemma: string;
  transfer_fee_lemma: string;
}

export interface SearchResponse {
  query: string;
  blocks: BlockDetail[];
  txs: TxRow[];
  goals: GoalRow[];
  stubs: StubRow[];
  roster: Array<{ node_id: string; is_archive: boolean; sealed_sectors: string }>;
}

export interface FaucetResponse {
  ok: boolean;
  tx_cid: string;
  recipient: string;
  cooldown_secs: number;
  upstream?: unknown;
}

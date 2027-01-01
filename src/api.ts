import type {
  AccountResponse,
  BlockDetail,
  BlockRow,
  FaucetResponse,
  FeePoint,
  GoalDetailResponse,
  GoalRow,
  RosterResponse,
  SearchResponse,
  SourceResponse,
  StatusResponse,
  StubDetailResponse,
  StubRow,
  TxDetailResponse,
  TxRow,
} from './types';

const STORAGE_KEY = 'lemmascan_api_host';

/** Built-in official 1-level subdomain LemmaScan API hosts (Cloudflare Free Universal SSL compatible). */
export const OFFICIAL_DEVNET_SCAN_API = 'https://devnet-scan.lemmarium.org';
export const OFFICIAL_TESTNET_SCAN_API = 'https://testnet-scan.lemmarium.org';
export const OFFICIAL_MAINNET_SCAN_API = 'https://mainnet-scan.lemmarium.org';
export const LOCAL_SCAN_API = 'http://127.0.0.1:8080';

const CONFIGURED_DEFAULT_HOST = (
  import.meta.env.VITE_DEFAULT_API_HOST as string | undefined
)?.trim();

const DEFAULT_HOST = CONFIGURED_DEFAULT_HOST || OFFICIAL_DEVNET_SCAN_API;

export type ApiPresetKind = 'default' | 'devnet' | 'local';

export const API_PRESETS: Array<{ kind: ApiPresetKind; url: string }> = [
  ...(CONFIGURED_DEFAULT_HOST &&
  CONFIGURED_DEFAULT_HOST !== OFFICIAL_DEVNET_SCAN_API &&
  CONFIGURED_DEFAULT_HOST !== LOCAL_SCAN_API
    ? [{ kind: 'default' as const, url: CONFIGURED_DEFAULT_HOST }]
    : []),
  { kind: 'devnet', url: OFFICIAL_DEVNET_SCAN_API },
  { kind: 'local', url: LOCAL_SCAN_API },
];

export function normalizeApiHost(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_HOST;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `http://${trimmed}`;
}

export function loadInitialApiHost(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('api');
    if (fromQuery && fromQuery.trim()) {
      const normalized = normalizeApiHost(fromQuery);
      localStorage.setItem(STORAGE_KEY, normalized);
      return normalized;
    }
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved.trim()) return normalizeApiHost(saved);
  } catch {
    // Ignore storage restrictions
  }
  return normalizeApiHost(DEFAULT_HOST);
}

export function saveApiHost(host: string): string {
  const normalized = normalizeApiHost(host);
  try {
    localStorage.setItem(STORAGE_KEY, normalized);
  } catch {
    // Ignore storage restrictions
  }
  return normalized;
}

export class ExplorerApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(
  apiHost: string,
  path: string,
  init?: RequestInit,
): Promise<{ data: T; rttMs: number }> {
  const url = `${normalizeApiHost(apiHost)}${path}`;
  const t0 = performance.now();
  const resp = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const rttMs = Math.round(performance.now() - t0);
  const text = await resp.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    // Non-JSON response
  }
  if (!resp.ok) {
    const errVal =
      parsed && typeof parsed === 'object' && 'error' in parsed
        ? String((parsed as { error: unknown }).error)
        : null;
    const msg = errVal || `HTTP ${resp.status}: ${text.slice(0, 180)}`;
    throw new ExplorerApiError(resp.status, msg);
  }
  return { data: parsed as T, rttMs };
}

export const explorerApi = {
  getStatus: (host: string) => apiFetch<StatusResponse>(host, '/api/v1/status'),

  listBlocks: (host: string, limit = 20, beforeHeight?: string) => {
    const qs = new URLSearchParams({ limit: String(limit) });
    if (beforeHeight) qs.set('before_height', beforeHeight);
    return apiFetch<{ blocks: BlockRow[]; limit: number }>(host, `/api/v1/blocks?${qs}`);
  },

  getBlock: (host: string, height: string) =>
    apiFetch<BlockDetail>(host, `/api/v1/blocks/${encodeURIComponent(height)}`),

  listTxs: (
    host: string,
    opts: { limit?: number; offset?: number; kind?: number; sender?: string; include_summary?: boolean } = {},
  ) => {
    const qs = new URLSearchParams({
      limit: String(opts.limit ?? 25),
      offset: String(opts.offset ?? 0),
    });
    if (opts.kind !== undefined) qs.set('kind', String(opts.kind));
    if (opts.sender) qs.set('sender', opts.sender);
    if (opts.include_summary) qs.set('include_summary', 'true');
    return apiFetch<{ txs: TxRow[]; limit: number; offset: number }>(host, `/api/v1/txs?${qs}`);
  },

  getTx: (host: string, txCid: string) =>
    apiFetch<TxDetailResponse>(host, `/api/v1/tx/${encodeURIComponent(txCid)}`),

  listGoals: (
    host: string,
    opts: {
      status?: string;
      sort?: string;
      q?: string;
      limit?: number;
      offset?: number;
      include_statement?: boolean;
    } = {},
  ) => {
    const qs = new URLSearchParams({
      status: opts.status ?? 'open',
      sort: opts.sort ?? 'bounty',
      limit: String(opts.limit ?? 25),
      offset: String(opts.offset ?? 0),
    });
    if (opts.q) qs.set('q', opts.q);
    if (opts.include_statement) qs.set('include_statement', 'true');
    return apiFetch<{ goals: GoalRow[] }>(host, `/api/v1/goals?${qs}`);
  },

  getGoal: (host: string, goalId: string) => {
    const encodedPath = goalId
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    return apiFetch<GoalDetailResponse>(host, `/api/v1/goals/${encodedPath}`);
  },

  listStubs: (
    host: string,
    opts: { status?: string; q?: string; limit?: number; offset?: number; include_stub?: boolean } = {},
  ) => {
    const qs = new URLSearchParams({
      status: opts.status ?? 'active',
      limit: String(opts.limit ?? 25),
      offset: String(opts.offset ?? 0),
    });
    if (opts.q) qs.set('q', opts.q);
    if (opts.include_stub) qs.set('include_stub', 'true');
    return apiFetch<{ stubs: StubRow[] }>(host, `/api/v1/stubs?${qs}`);
  },

  getStub: (host: string, key: string) =>
    apiFetch<StubDetailResponse>(host, `/api/v1/stubs/${encodeURIComponent(key)}`),

  listRoster: (host: string, archiveOnly = false) =>
    apiFetch<RosterResponse>(
      host,
      `/api/v1/roster?archive_only=${archiveOnly ? 'true' : 'false'}`,
    ),

  getAccount: (host: string, wallet: string) =>
    apiFetch<AccountResponse>(host, `/api/v1/account/${encodeURIComponent(wallet)}`),

  getSource: (host: string, txCid: string, blobIndex = 0) =>
    apiFetch<SourceResponse>(host, `/api/v1/source/${encodeURIComponent(txCid)}/${blobIndex}`),

  search: (host: string, q: string) =>
    apiFetch<SearchResponse>(host, `/api/v1/search?q=${encodeURIComponent(q)}`),

  getFeeSeries: (host: string, limit = 48) =>
    apiFetch<{ series: FeePoint[] }>(host, `/api/v1/metrics/fees?limit=${limit}`),

  requestFaucet: (host: string, walletId: string) =>
    apiFetch<FaucetResponse>(host, '/api/v1/faucet', {
      method: 'POST',
      body: JSON.stringify({ wallet_id: walletId }),
    }),
};

const LEMMA_PER_QED = 1_000_000_000n;

export function formatQed(lemmaStr?: string | number | null, maxDecimals = 4): string {
  if (lemmaStr === undefined || lemmaStr === null || lemmaStr === '') return '0 QED';
  try {
    const raw = BigInt(String(lemmaStr));
    const neg = raw < 0n;
    const abs = neg ? -raw : raw;
    const whole = abs / LEMMA_PER_QED;
    const frac = abs % LEMMA_PER_QED;
    if (frac === 0n) {
      return `${neg ? '-' : ''}${whole.toLocaleString()} QED`;
    }
    const fracStr = frac.toString().padStart(9, '0').slice(0, maxDecimals).replace(/0+$/, '');
    if (!fracStr) {
      return `${neg ? '-' : ''}${whole.toLocaleString()} QED`;
    }
    return `${neg ? '-' : ''}${whole.toLocaleString()}.${fracStr} QED`;
  } catch {
    return `${lemmaStr} lemma`;
  }
}

export function shortHash(hex?: string | null, head = 10, tail = 6): string {
  if (!hex) return '—';
  if (hex.length <= head + tail + 3) return hex;
  return `${hex.slice(0, head)}…${hex.slice(-tail)}`;
}

export function formatUnixTime(unixStr?: string | number | null): string {
  if (!unixStr) return '—';
  const n = Number(unixStr);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return new Date(n * 1000).toLocaleString();
}

export function verdictInfo(vk: number | null): { label: string; tone: string } {
  if (vk === null) return { label: 'LEDGER', tone: 'neutral' };
  switch (vk) {
    case 1:
      return { label: 'PASS', tone: 'ok' };
    case 2:
      return { label: 'REJECT(2) TYPE', tone: 'err' };
    case 3:
      return { label: 'REJECT(3) RESOURCE', tone: 'warn' };
    case 4:
      return { label: 'REJECT(4) POLICY', tone: 'err' };
    case 5:
      return { label: 'REJECT(5) DEPS', tone: 'warn' };
    case 6:
      return { label: 'REJECT(6) INFRA', tone: 'warn' };
    default:
      return { label: `VERDICT(${vk})`, tone: 'neutral' };
  }
}

export const STANDARD_LEAN_AXIOMS = new Set([
  'propext',
  'Classical.choice',
  'Quot.sound',
]);

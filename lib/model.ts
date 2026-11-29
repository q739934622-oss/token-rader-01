// The token radar's model: one snapshot of the protocol universe in, one ranked board out.
//
// The board ranks every pre-token protocol the snapshot can score: the 40 watchlist slugs (the
// floor, never the ceiling) plus every other pre-token protocol below the floor that is not a
// wrapped, staked or bridged product of a token that already trades. Live-token protocols are
// kept apart and shown with the market's own capitalisation, never mixed into the ranking.
//
// Implied value is a regression the snapshot itself fits, not a hand-tuned formula. The fit set
// is the snapshot's live-token protocols that are not wrapped, staked, bridged, exchange or
// versioned products (92 of them): for each one the market has already priced a token, so its
// market cap is ground truth. The model is ridge regression on log10(market cap):
//
//   log10(mcap) = b0 + b1*log10(TVL) + b2*categoryLogMed + b3*growth + b4*log10(age+1) + b5*log1p(chains)
//
//   categoryLogMed  the category's median log10(mcap/TVL) among the fit set's live protocols,
//                   shrunk toward the market-wide median by a prior of 8, so a category with
//                   one live protocol cannot set its own price.
//   growth          the seven-day TVL change, clamped to [-60, +120] per cent, as a fraction.
//   age             days since first listing; a protocol with no listing date uses the fit
//                   set's median age.
//   chains          log1p of the number of chains the protocol runs on: a protocol spread
//                   across many chains prices slightly lower per unit of TVL, once size and
//                   category are in — the fit set says so, and leaving it out costs accuracy.
//
// The ridge penalty (lambda 10, no penalty on the intercept) is the model's one judgement call:
// the live market's capitalisations are noisy, and an unpenalised fit chases the outliers. The
// validation below is computed from the same snapshot every run, never hardcoded: leave-one-out
// (each protocol predicted by a fit that never saw it, its category median recomputed without
// it) and walk-forward (fit on protocols listed before a date, tested on those listed after).
// The previous hand-tuned model is scored on the same ground truth beside it, so the improvement
// is a measured fact, not a claim. No protocol name is ever special-cased.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  ridge_lambda: number;
  shrink_prior: number;
  growth_floor: number;
  growth_cap: number;
  min_comps: number;
  multiple_min: number;
  multiple_max: number;
}

export const MODEL: ModelConstants = {
  ridge_lambda: 10,
  shrink_prior: 8,
  growth_floor: -60,
  growth_cap: 120,
  min_comps: 3,
  multiple_min: 0.05,
  multiple_max: 1.5,
};

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-4';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** The walk-forward cutoffs the validation uses, as listing dates. */
export const WF_CUTOFFS = ['2024-01-01', '2024-07-01', '2025-01-01'];

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: {
    log_pred: number;
    multiple: number;
    cat_log_med: number;
    cat_comps: number;
    growth_pct: number;
    log_age: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** One category's market multiple, for the dashboard's model table. */
export interface CategoryMultiple {
  category: string;
  live_comps: number;
  multiple: number;
  log_med: number;
  from_market: boolean;
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** One validation run's error summary, in multiples of the true value. */
export interface ValidationRun {
  kind: 'loo' | 'walk-forward' | 'baseline-loo' | 'baseline-walk-forward';
  cutoff: string | null;
  n: number;
  mean_factor: number;
  median_factor: number;
  within_2x: number;
  within_3x: number;
  spearman: number | null;
}

/** Everything the dashboard says about how the model was checked. */
export interface Validation {
  fit_n: number;
  loo: ValidationRun;
  walk_forward: ValidationRun[];
  baseline_loo: ValidationRun;
  baseline_walk_forward: ValidationRun[];
  r_squared: number;
}

/** A fitted model: its coefficients and everything a prediction needs. */
export interface FittedModel {
  coefficients: number[];
  global_log_med: number;
  med_age_days: number;
  fit_n: number;
  category_log_med: Map<string, number>;
  category_comps: Map<string, number>;
  validation: Validation;
}

/** The dashboard's compact view of one row, with farm plans generated in the page. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  log_pred: number;
  multiple: number;
  cat_log_med: number;
  cat_comps: number;
  growth_pct: number;
  log_age: number;
  rationale: string;
}

/** Everything the dashboard needs: the board, the live set, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  coefficients: number[];
  global_multiple: number;
  global_log_med: number;
  med_age_days: number;
  fit_n: number;
  multiples: CategoryMultiple[];
  category_log_med: Record<string, number>;
  validation: Validation;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** The median of a sorted array, or null when it holds nothing. */
export function median(sorted: number[]): number | null {
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** Categories that are a wrapped, staked or bridged product of a token that already trades. */
const WRAPPED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
/** A name carrying a whole word wrapped, staked or staking is a product, not a launch of its own. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;
/** A name beginning with an exchange's name is that exchange's product. */
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/;

/** Whether a protocol is a wrapped, staked, bridged, versioned or exchange product. */
export function isWrappedish(p: SnapshotProtocol): boolean {
  return (
    WRAPPED_CATEGORIES.has(p.category ?? '') ||
    p.category === 'CEX' ||
    VERSIONED.test(p.name) ||
    WRAPPED_WORD.test(p.name) ||
    EXCHANGE_PREFIX.test(p.name)
  );
}

/** Whether a protocol is one the board may rank: pre-token, and no wrapped, staked, bridged, versioned or exchange product. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && !isWrappedish(p);
}

/** The fit set: live-token protocols with a market cap and TVL, no wrapped product among them. */
export function fitSet(snapshot: Snapshot): SnapshotProtocol[] {
  return snapshot.protocols.filter((p) => !isPreToken(p) && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && !isWrappedish(p));
}

/**
 * The category log-medians of a set of live protocols: for each category, the median of
 * log10(mcap/TVL), shrunk toward the market-wide median by the prior. The shrinkage is what
 * stops a category with one live protocol from setting its own price. `exclude` drops one
 * protocol before the medians are taken, which is what leave-one-out needs.
 */
export function categoryLogMedians(
  rows: SnapshotProtocol[],
  model: ModelConstants = MODEL,
  exclude: SnapshotProtocol | null = null,
): { global: number; byCategory: Map<string, { log_med: number; n: number }> } {
  const ratios: number[] = [];
  const byCat = new Map<string, number[]>();
  for (const p of rows) {
    if (exclude !== null && p.slug === exclude.slug) continue;
    if (p.mcap_usd === null || p.mcap_usd <= 0 || p.tvl_usd <= 0) continue;
    const lr = Math.log10(p.mcap_usd / p.tvl_usd);
    ratios.push(lr);
    const key = p.category ?? 'Other';
    const list = byCat.get(key);
    if (list === undefined) byCat.set(key, [lr]);
    else list.push(lr);
  }
  ratios.sort((a, b) => a - b);
  const global = median(ratios) ?? Math.log10(0.2);
  const byCategory = new Map<string, { log_med: number; n: number }>();
  for (const [category, values] of byCat) {
    values.sort((a, b) => a - b);
    const med = median(values) ?? global;
    const w = values.length / (values.length + model.shrink_prior);
    byCategory.set(category, { log_med: w * med + (1 - w) * global, n: values.length });
  }
  return { global, byCategory };
}

/**
 * The market multiples, for the dashboard's model table: for each category, the median
 * market-cap-to-TVL ratio of its live protocols, shrunk toward the market-wide median. The
 * table shows ratios; the regression itself runs on the log-medians beside them.
 */
export function marketMultiples(snapshot: Snapshot, model: ModelConstants = MODEL): { global: number; globalLogMed: number; byCategory: Map<string, CategoryMultiple> } {
  const live = snapshot.protocols.filter((p) => !isPreToken(p) && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0);
  const { global, byCategory } = categoryLogMedians(live, model);
  const clamp = (n: number): number => Math.min(model.multiple_max, Math.max(model.multiple_min, n));
  const ratioGlobal = Math.pow(10, global);
  const out = new Map<string, CategoryMultiple>();
  for (const [category, entry] of byCategory) {
    const n = entry.n;
    if (n < model.min_comps) {
      out.set(category, { category, live_comps: n, multiple: clamp(ratioGlobal), log_med: global, from_market: true });
      continue;
    }
    const med = Math.pow(10, entry.log_med);
    out.set(category, { category, live_comps: n, multiple: clamp(med), log_med: entry.log_med, from_market: false });
  }
  return { global: clamp(ratioGlobal), globalLogMed: global, byCategory: out };
}

/** The model's five features for one protocol, in coefficient order. */
export function features(
  p: SnapshotProtocol,
  asOf: string,
  catMed: { global: number; byCategory: Map<string, { log_med: number; n: number }> },
  medAge: number,
  model: ModelConstants = MODEL,
): { x: number[]; growthPct: number; age: number | null; catLogMed: number; catComps: number } {
  const age = ageDays(asOf, p.listed_at);
  const rawGrowth = finite(p.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const entry = catMed.byCategory.get(p.category ?? 'Other');
  const catLogMed = entry === undefined ? catMed.global : entry.log_med;
  const catComps = entry === undefined ? 0 : entry.n;
  const logAge = Math.log10((age ?? medAge) + 1);
  return {
    x: [Math.log10(p.tvl_usd), catLogMed, growthPct / 100, logAge, Math.log1p(p.chains.length)],
    growthPct,
    age,
    catLogMed,
    catComps,
  };
}

/** Solve a small dense linear system by Gaussian elimination with partial pivoting, or null. */
function solveLinear(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r]![col]!) > Math.abs(M[piv]![col]!)) piv = r;
    if (Math.abs(M[piv]![col]!) < 1e-12) return null;
    const tmp = M[col]!;
    M[col] = M[piv]!;
    M[piv] = tmp;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r]![col]! / M[col]![col]!;
      for (let c = col; c <= n; c++) M[r]![c]! -= f * M[col]![c]!;
    }
  }
  return M.map((row, i) => row[n]! / row[i]!);
}

/** Ridge regression on log10(market cap): the intercept is never penalised. */
export function ridgeFit(X: number[][], y: number[], lambda: number): number[] | null {
  const k = X[0]!.length + 1;
  const XtX: number[][] = Array.from({ length: k }, () => Array<number>(k).fill(0));
  const Xty: number[] = Array<number>(k).fill(0);
  for (let i = 0; i < X.length; i++) {
    const row = [1, ...X[i]!];
    for (let a = 0; a < k; a++) {
      Xty[a]! += row[a]! * y[i]!;
      for (let b = 0; b < k; b++) XtX[a]![b]! += row[a]! * row[b]!;
    }
  }
  for (let a = 1; a < k; a++) XtX[a]![a]! += lambda;
  return solveLinear(XtX, Xty);
}

const dot = (a: number[], b: number[]): number => a.reduce((s, v, i) => s + v * b[i]!, 0);

/** Spearman's rank correlation between two equal-length arrays. */
export function spearman(a: number[], b: number[]): number {
  const rank = (arr: number[]): number[] => {
    const idx = arr.map((v, i) => [v, i] as [number, number]).sort((x, y) => x[0] - y[0]);
    const r = Array<number>(arr.length);
    idx.forEach(([v, i], pos) => {
      r[i] = pos;
    });
    return r;
  };
  const ra = rank(a);
  const rb = rank(b);
  const ma = ra.reduce((s, v) => s + v, 0) / ra.length;
  const mb = rb.reduce((s, v) => s + v, 0) / rb.length;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < ra.length; i++) {
    num += (ra[i]! - ma) * (rb[i]! - mb);
    da += (ra[i]! - ma) ** 2;
    db += (rb[i]! - mb) ** 2;
  }
  return da === 0 || db === 0 ? 0 : num / Math.sqrt(da * db);
}

/** One validation run's summary from log10 errors. */
function summarise(kind: ValidationRun['kind'], cutoff: string | null, errs: number[], preds: number[], actual: number[]): ValidationRun {
  const abs = errs.map(Math.abs).sort((a, b) => a - b);
  const mae = abs.reduce((s, v) => s + v, 0) / abs.length;
  const med = abs[Math.floor(abs.length / 2)]!;
  return {
    kind,
    cutoff,
    n: errs.length,
    mean_factor: Math.pow(10, mae),
    median_factor: Math.pow(10, med),
    within_2x: errs.filter((e) => Math.abs(e) <= Math.log10(2)).length / errs.length,
    within_3x: errs.filter((e) => Math.abs(e) <= Math.log10(3)).length / errs.length,
    spearman: preds.length > 2 ? spearman(preds, actual) : null,
  };
}

/** The previous hand-tuned model, scored on the same ground truth for comparison. */
function heuristicValue(
  p: SnapshotProtocol,
  asOf: string,
  multiples: Map<string, number>,
  globalMultiple: number,
  model: ModelConstants = MODEL,
): number {
  const m = multiples.get(p.category ?? 'Other') ?? globalMultiple;
  const g = Math.min(model.growth_cap, Math.max(model.growth_floor, finite(p.change_7d, 0)));
  const growthMult = 1 + (g / 100) * 0.5;
  const age = ageDays(asOf, p.listed_at) ?? 365;
  const maturity = 0.6 + (Math.min(Math.max(age, 0), 1095) / 1095) * 0.4;
  return Math.max(1, Math.round(p.tvl_usd * m * growthMult * maturity));
}

/** The heuristic's category multiples from a set of live protocols, as the old model built them. */
function heuristicMultiples(rows: SnapshotProtocol[], exclude: SnapshotProtocol | null, model: ModelConstants = MODEL): { byCategory: Map<string, number>; global: number } {
  const byCat = new Map<string, number[]>();
  const all: number[] = [];
  for (const p of rows) {
    if (exclude !== null && p.slug === exclude.slug) continue;
    if (p.mcap_usd === null || p.mcap_usd <= 0 || p.tvl_usd <= 0) continue;
    const r = p.mcap_usd / p.tvl_usd;
    all.push(r);
    const key = p.category ?? 'Other';
    const list = byCat.get(key);
    if (list === undefined) byCat.set(key, [r]);
    else list.push(r);
  }
  all.sort((a, b) => a - b);
  const g = median(all) ?? 0.2;
  const clamp = (n: number): number => Math.min(model.multiple_max, Math.max(model.multiple_min, n));
  const out = new Map<string, number>();
  for (const [category, values] of byCat) {
    values.sort((a, b) => a - b);
    const med = median(values) ?? g;
    if (values.length < model.min_comps) {
      out.set(category, clamp(g));
      continue;
    }
    const w = values.length / (values.length + model.shrink_prior);
    out.set(category, clamp(w * med + (1 - w) * g));
  }
  return { byCategory: out, global: clamp(g) };
}

/** Fit the regression on the snapshot and validate it, all from the snapshot's own figures. */
export function fitModel(snapshot: Snapshot, model: ModelConstants = MODEL): FittedModel {
  const fit = fitSet(snapshot);
  const medAge = median(fit.map((p) => ageDays(snapshot.as_of, p.listed_at)).filter((a): a is number => a !== null)) ?? 365;
  const catMed = categoryLogMedians(fit, model);
  const X = fit.map((p) => features(p, snapshot.as_of, catMed, medAge, model).x);
  const y = fit.map((p) => Math.log10(p.mcap_usd!));
  const beta = ridgeFit(X, y, model.ridge_lambda);
  if (beta === null) throw new Error('token radar: the ridge fit is singular on this snapshot');
  const category_log_med = new Map<string, number>();
  const category_comps = new Map<string, number>();
  for (const [category, entry] of catMed.byCategory) {
    category_log_med.set(category, entry.log_med);
    category_comps.set(category, entry.n);
  }

  // In-sample R squared, in log10 market cap.
  const ybar = y.reduce((s, v) => s + v, 0) / y.length;
  const ssTot = y.reduce((s, v) => s + (v - ybar) ** 2, 0);
  const ssRes = y.reduce((s, v, i) => {
    const pred = beta[0]! + dot(X[i]!, beta.slice(1));
    return s + (pred - v) ** 2;
  }, 0);
  const rSquared = ssTot === 0 ? 0 : 1 - ssRes / ssTot;

  // Leave-one-out: each protocol predicted by a fit that never saw it.
  const looErrs: number[] = [];
  const looPreds: number[] = [];
  const looActual: number[] = [];
  const baseErrs: number[] = [];
  for (const p of fit) {
    const train = fit.filter((q) => q.slug !== p.slug);
    const cm = categoryLogMedians(train, model);
    const mAge = median(train.map((q) => ageDays(snapshot.as_of, q.listed_at)).filter((a): a is number => a !== null)) ?? 365;
    const Xt = train.map((q) => features(q, snapshot.as_of, cm, mAge, model).x);
    const yt = train.map((q) => Math.log10(q.mcap_usd!));
    const b = ridgeFit(Xt, yt, model.ridge_lambda);
    if (b === null) continue;
    const f = features(p, snapshot.as_of, cm, mAge, model);
    const pred = b[0]! + dot(f.x, b.slice(1));
    looErrs.push(pred - Math.log10(p.mcap_usd!));
    looPreds.push(pred);
    looActual.push(Math.log10(p.mcap_usd!));
    const hm = heuristicMultiples(train, null, model);
    baseErrs.push(Math.log10(heuristicValue(p, snapshot.as_of, hm.byCategory, hm.global, model)) - Math.log10(p.mcap_usd!));
  }
  const loo = summarise('loo', null, looErrs, looPreds, looActual);
  const baselineLoo = summarise('baseline-loo', null, baseErrs, [], []);

  // Walk-forward: fit on protocols listed before a date, test on those listed after.
  const dated = fit.filter((p) => ageDays(snapshot.as_of, p.listed_at) !== null).sort((a, b) => (a.listed_at! < b.listed_at! ? -1 : a.listed_at! > b.listed_at! ? 1 : 0));
  const walkForward: ValidationRun[] = [];
  const baselineWf: ValidationRun[] = [];
  for (const cutoff of WF_CUTOFFS) {
    const train = dated.filter((p) => p.listed_at! < cutoff);
    const test = dated.filter((p) => p.listed_at! >= cutoff);
    if (train.length < 10 || test.length === 0) continue;
    const cm = categoryLogMedians(train, model);
    const mAge = median(train.map((q) => ageDays(snapshot.as_of, q.listed_at)).filter((a): a is number => a !== null)) ?? 365;
    const Xt = train.map((q) => features(q, snapshot.as_of, cm, mAge, model).x);
    const yt = train.map((q) => Math.log10(q.mcap_usd!));
    const b = ridgeFit(Xt, yt, model.ridge_lambda);
    if (b === null) continue;
    const errs: number[] = [];
    const preds: number[] = [];
    const actual: number[] = [];
    const bErrs: number[] = [];
    const hm = heuristicMultiples(train, null, model);
    for (const p of test) {
      const f = features(p, snapshot.as_of, cm, mAge, model);
      const pred = b[0]! + dot(f.x, b.slice(1));
      errs.push(pred - Math.log10(p.mcap_usd!));
      preds.push(pred);
      actual.push(Math.log10(p.mcap_usd!));
      bErrs.push(Math.log10(heuristicValue(p, snapshot.as_of, hm.byCategory, hm.global, model)) - Math.log10(p.mcap_usd!));
    }
    walkForward.push(summarise('walk-forward', cutoff, errs, preds, actual));
    baselineWf.push(summarise('baseline-walk-forward', cutoff, bErrs, [], []));
  }

  return {
    coefficients: beta,
    global_log_med: catMed.global,
    med_age_days: medAge,
    fit_n: fit.length,
    category_log_med,
    category_comps,
    validation: { fit_n: fit.length, loo, walk_forward: walkForward, baseline_loo: baselineLoo, baseline_walk_forward: baselineWf, r_squared: rSquared },
  };
}

/** The five features and the implied value one protocol gets under the fitted model. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  fit: FittedModel,
  model: ModelConstants = MODEL,
): { implied: number; logPred: number; multiple: number; catLogMed: number; catComps: number; growthPct: number; logAge: number; age: number | null } {
  const catMed = { global: fit.global_log_med, byCategory: new Map([...fit.category_log_med.entries()].map(([k, v]) => [k, { log_med: v, n: fit.category_comps.get(k) ?? 0 }])) };
  const f = features(protocol, asOf, catMed, fit.med_age_days, model);
  const logPred = fit.coefficients[0]! + dot(f.x, fit.coefficients.slice(1));
  const implied = Math.max(1, Math.round(Math.pow(10, logPred)));
  return {
    implied,
    logPred,
    multiple: implied / protocol.tvl_usd,
    catLogMed: f.catLogMed,
    catComps: f.catComps,
    growthPct: f.growthPct,
    logAge: f.x[3]!,
    age: f.age,
  };
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, fit: FittedModel | null = null, model: ModelConstants = MODEL): BoardRow[] {
  const fitted = fit ?? fitModel(snapshot, model);
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug it names, even one the snapshot no longer carries.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every rankable pre-token protocol the watchlist leaves out, strongest
  // TVL first — including the large ones the watchlist's parent rule left off, which are
  // exactly the launches a radar exists to find. Never a replacement for a watchlist row:
  // a chosen protocol stays chosen.
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isRankable(p))
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  for (const p of early) chosen.set(p.slug, p);

  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, fitted, model);
    return { p, ...v };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    age_days: s.age,
    implied_value_usd: s.implied,
    model: {
      // Full precision: the page recomputes this row from the same double, so the two must agree exactly.
      log_pred: s.logPred,
      multiple: s.multiple,
      cat_log_med: s.catLogMed,
      cat_comps: s.catComps,
      growth_pct: round4(s.growthPct),
      log_age: round4(s.logAge),
      age_days: s.age,
    },
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** What one transaction costs on a chain, as a dollars string: mainnet, rollup, cheap L1, other. */
export function gasFor(chain: string): string {
  if (chain === 'Ethereum') return '$8';
  if (L2_CHAINS.has(chain)) return '$0.30';
  if (CHEAP_CHAINS.has(chain)) return '$0.05';
  return '$1';
}

/** Rollups and other low-fee EVM chains: a transaction runs about a dollar. */
const L2_CHAINS = new Set([
  'Arbitrum', 'Arbitrum Nova', 'Optimism', 'Base', 'zkSync Era', 'Linea', 'Scroll', 'Blast', 'Mode',
  'Mantle', 'Manta', 'Starknet', 'Polygon zkEVM', 'Op_Bnb', 'Boba', 'Metis', 'Fraxtal', 'Ink',
  'Soneium', 'Unichain', 'World Chain', 'Zora', 'X Layer', 'Zircuit', 'Kroma', 'Polygon', 'Celo',
  'Gnosis', 'Avalanche', 'BSC', 'BNB Chain', 'Fantom', 'Moonbeam', 'Moonriver',
]);

/** Low-fee non-EVM chains: a transaction runs about a dollar or less. */
const CHEAP_CHAINS = new Set([
  'Solana', 'Sui', 'Aptos', 'Near', 'Sei', 'Injective', 'TON', 'Tron', 'Binance', 'Stellar',
  'Cardano', 'Algorand', 'Hedera', 'Tezos', 'Polkadot', 'Kusama', 'Cosmos', 'Osmosis', 'dYdX',
  'Berachain', 'Sonic', 'Hyperliquid L1', 'Monad', 'MegaETH',
]);

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 200;
  if (p.tvl_usd >= 1_000_000_000) return 120;
  if (p.tvl_usd >= 100_000_000) return 80;
  return 40;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral') || c.includes('uncollateralized')) return `Lend $${capital} of USDC on ${name} (${chain}) and leave the deposit earning.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm') || c.includes('liquidity manager')) return `Add $${capital} of liquidity to ${name}'s largest pool on ${chain} and keep the position open.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('cede')) return `Deposit $${capital} into a ${name} vault on ${chain} and hold the vault shares.`;
  if (c.includes('rwa')) return `Mint $${capital} of ${name}'s yield-bearing asset on ${chain} and hold it.`;
  if (c.includes('derivative') || c.includes('perpetual') || c.includes('basis trading')) return `Post $${capital} of USDC as margin on ${name} and open one small hedged position.`;
  if (c.includes('prediction')) return `Fund $${capital} and take one position in a live market on ${name}.`;
  if (c.includes('stable')) return `Mint or hold $${capital} of ${name}'s stable asset on ${chain}.`;
  if (c.includes('restak') || c.includes('staking')) return `Stake $${capital} through ${name} on ${chain} and keep the receipt token.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and put the bridged funds to work in its app.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active.`;
  if (c.includes('farm')) return `Deposit $${capital} into ${name}'s farm on ${chain} and keep the stake.`;
  if (c.includes('index')) return `Buy $${capital} of ${name}'s index on ${chain} and hold it.`;
  if (c.includes('payment') || c.includes('card')) return `Route $${capital} of spending through ${name} on ${chain} and keep the account active.`;
  if (c.includes('governance')) return `Lock $${capital} in ${name}'s governance on ${chain} and vote once.`;
  if (c.includes('otc')) return `Complete one trade of $${capital} through ${name} on ${chain}.`;
  if (c.includes('btc')) return `Deposit $${capital} of BTC value through ${name} on ${chain} and hold the receipt.`;
  if (c.includes('chain')) return `Use $${capital} on ${chain} through ${name}'s own app and keep the position open.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The category's repeat action, in two words, for the weekly step. */
function actionNoun(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral') || c.includes('uncollateralized')) return 'a deposit or a borrow';
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm') || c.includes('liquidity manager')) return 'a swap or a liquidity add';
  if (c.includes('curator') || c.includes('allocator') || c.includes('cede')) return 'a vault deposit';
  if (c.includes('rwa')) return 'a mint or a hold';
  if (c.includes('derivative') || c.includes('perpetual') || c.includes('basis trading')) return 'a small trade';
  if (c.includes('prediction')) return 'a market position';
  if (c.includes('stable')) return 'a mint or a transfer';
  if (c.includes('restak') || c.includes('staking')) return 'a stake or a restake';
  if (c.includes('bridge')) return 'a bridge';
  if (c.includes('insurance')) return 'a cover renewal';
  if (c.includes('farm')) return 'a stake';
  if (c.includes('index')) return 'a buy';
  if (c.includes('payment') || c.includes('card')) return 'a payment';
  if (c.includes('governance')) return 'a vote';
  if (c.includes('otc')) return 'a trade';
  if (c.includes('btc')) return 'a deposit';
  if (c.includes('chain')) return 'a transaction in the app';
  return 'a deposit';
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time. The plan is derived
 * from the protocol's own record (category, chains, TVL, age), never from a hand-written list of
 * names. Gas is priced by the chain the position sits on: Ethereum mainnet is the expensive
 * one, every other chain in this snapshot runs about a dollar a transaction or less.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const gas = gasFor(chain);
  const action = actionFor(p, capital, chain);
  const noun = actionNoun(p);
  return [
    {
      text: `Open a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: `about ${gas} of gas for the first transaction on ${chain}`,
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital and about ${gas} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: `Do one qualifying action each week, such as ${noun}.`,
      cost: `about ${gas} of gas a week`,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity lands in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/**
 * One row's reason in a line: the fitted multiple, the seven-day move and the age the model
 * actually used. The category's spaces are non-breaking so the line wraps only at the
 * separators. Dashboard data only: board.json carries no rationale, its row shape is the gate's.
 */
export function rationaleFor(row: BoardRow): string {
  const category = (row.category ?? 'Other').replace(/ /g, ' ');
  const multiple = `×${row.model.multiple.toFixed(2)}`;
  const growth = row.change_7d === null ? 'n/a' : `${row.model.growth_pct >= 0 ? '+' : ''}${row.model.growth_pct.toFixed(1)}%`;
  const age = row.age_days === null ? 'unknown' : row.age_days >= 365 ? `${(row.age_days / 365).toFixed(1)}y` : `${Math.max(0, Math.round(row.age_days))}d`;
  return `${category} ${multiple} · TVL ${growth} · ${age}`;
}

/** A board row's compact form for data.js, with the farm plan generated in the page. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    log_pred: row.model.log_pred,
    multiple: row.model.multiple,
    cat_log_med: row.model.cat_log_med,
    cat_comps: row.model.cat_comps,
    growth_pct: row.model.growth_pct,
    log_age: row.model.log_age,
    rationale: rationaleFor(row),
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const fitted = fitModel(snapshot, model);
  const multiples = marketMultiples(snapshot, model);
  const board = buildBoard(snapshot, fitted, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const multiplesTable: CategoryMultiple[] = [...multiples.byCategory.values()]
    .filter((m) => board.some((r) => (r.category ?? 'Other') === m.category))
    .sort((a, b) => b.multiple - a.multiple || (a.category < b.category ? -1 : a.category > b.category ? 1 : 0));
  const category_log_med: Record<string, number> = {};
  for (const [category, value] of fitted.category_log_med) category_log_med[category] = value;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    coefficients: fitted.coefficients,
    global_multiple: multiples.global,
    global_log_med: fitted.global_log_med,
    med_age_days: fitted.med_age_days,
    fit_n: fitted.fit_n,
    multiples: multiplesTable,
    category_log_med,
    validation: fitted.validation,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    rows: board.map(radarRow),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}

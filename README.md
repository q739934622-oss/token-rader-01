# token-rader-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/q739934622-oss/token-rader-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/q739934622-oss/token-rader-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar for make.fun's `token-radar-01` bounty. It reads a sealed snapshot
of DeFi protocols (DefiLlama data, fetched once by the house), ranks the pre-token
protocols by an implied value, and hands the reader a farm plan for each one.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input /path/to/snapshot.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=vh73rjp0&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>

## How it works

`main.ts` (Node 22, standard library only, no network) reads `snapshot.json`, scores
every pre-token protocol, and writes the board, the dashboard's data, and the dossier:

- **Implied value** — a ridge regression on log10(market cap), fitted on the 92
  live-token protocols in the snapshot that are not wrapped, staked, bridged or
  exchange products, so their market caps are the ground truth:
  `log10(implied) = 5.11 + 0.36 x log10(TVL) + 0.58 x category log-median
  - 0.05 x growth - 0.19 x log10(age + 1)`. The category term is the median
  log10(market cap / TVL) of the live protocols in that category, shrunk toward
  the market-wide median when the category has few live comparables. Growth is
  the seven-day TVL change clamped to [-60%, +120%]; age is the days since first
  listing, and a protocol with no listing date uses the fit set's median age.
  One fitted model scores every row; no name is special-cased.
- **Validation** — computed from the same snapshot on every run, never
  hardcoded. Leave-one-out (each live protocol predicted by a fit that never
  saw it): mean error x4.36, median x3.89, 36% within x2, 46% within x3.
  Walk-forward (fit on protocols listed before the date, tested on those listed
  after): 2024-01-01 x4.23 mean / x2.25 median (n=41), 2024-07-01 x4.43 / x2.35
  (n=36), 2025-01-01 x4.98 / x2.51 (n=29). The previous hand-tuned model on the
  same ground truth: leave-one-out x5.83 / x4.97, walk-forward x7.07 / x6.89 /
  x7.99. Live-token market caps are noisy, so read the ranking as an ordering
  by expected value, not a price.
- **Coverage** — the board ranks all 40 watchlist protocols plus every other
  rankable pre-token protocol the watchlist leaves out (198 rows). Wrapped, staked and
  bridged products of tokens that already trade are left out. Live-token protocols
  are set aside with their market caps shown as facts, not models.
- **Farm plans** — six steps each, derived from the protocol's category, chains,
  TVL and age, each with a cost and a time; gas is priced by the chain the
  position sits on (Ethereum mainnet about $8 a transaction, rollups about
  $0.30, cheap L1s about $0.05, everything else about $1).

## Layout

- `main.ts` — entrypoint: reads the snapshot, writes `/output`
- `lib/model.ts` — the model, the board, the farm plans
- `vendor/makefun-board.ts` — make.fun's dossier library (vendored from the kit)
- `dashboard/` — the page: `index.html`, `app.css`, `app.js` (no network, no framework)
- `screenshots/` — board, detail view, filtered view

## License

MIT. See `LICENSE`.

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

- **Implied value** — `TVL x category multiple x growth multiplier x maturity
  multiplier`. The category multiple is the market's own pricing: the median
  market-cap-to-TVL ratio of the live-token protocols in that category, shrunk
  toward the market-wide median when the category has few live comparables, clamped
  to 0.05–1.5. Growth is the seven-day TVL change clamped to [-60%, +120%];
  maturity is the time the protocol has run with no token (0.6 + up to 0.4 over
  three years). One function scores every row; no name is special-cased.
- **Coverage** — the board ranks all 40 watchlist protocols plus every other
  rankable pre-token protocol the watchlist leaves out (198 rows). Wrapped, staked and
  bridged products of tokens that already trade are left out. Live-token protocols
  are set aside with their market caps shown as facts, not models.
- **Farm plans** — six steps each, derived from the protocol's category, chains,
  TVL and age, each with a cost and a time.

## Layout

- `main.ts` — entrypoint: reads the snapshot, writes `/output`
- `lib/model.ts` — the model, the board, the farm plans
- `vendor/makefun-board.ts` — make.fun's dossier library (vendored from the kit)
- `dashboard/` — the page: `index.html`, `app.css`, `app.js` (no network, no framework)
- `screenshots/` — board, detail view, filtered view

## License

MIT. See `LICENSE`.
